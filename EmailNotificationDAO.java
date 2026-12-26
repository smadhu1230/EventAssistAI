import java.sql.*;

/** Persistent one-notification-per-response-version queue. */
public class EmailNotificationDAO {
    public record Job(int id, String recipient, int queryId, int version) {}

    public static void enqueue(Connection conn, int queryId) throws SQLException {
        // Called in the same transaction as publishing a response.
        int historyId;
        String recipient;
        try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT h.history_id, u.email FROM response_history h JOIN queries q " +
                "ON h.query_id=q.query_id AND h.version_number=q.response_version " +
                "LEFT JOIN app_users u ON q.owner_user_id=u.user_id WHERE q.query_id=?")) {
            stmt.setInt(1, queryId);
            try (ResultSet rs = stmt.executeQuery()) {
                if (!rs.next()) throw new SQLException("Missing response version.");
                historyId = rs.getInt("history_id");
                recipient = rs.getString("email");
            }
        }
        String blocked = EmailService.blockedReason(recipient);
        try (PreparedStatement stmt = conn.prepareStatement(
                "INSERT INTO email_notifications(history_id,recipient_email,status,last_error) VALUES (?,?,?,?)")) {
            stmt.setInt(1, historyId);
            stmt.setString(2, recipient);
            stmt.setString(3, blocked == null ? "Queued" : "Skipped");
            stmt.setString(4, blocked);
            if (stmt.executeUpdate() != 1) throw new SQLException("Unable to queue notification.");
        }
    }

    public static Job next() throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                 "SELECT n.notification_id, n.recipient_email, h.query_id, h.version_number " +
                 "FROM email_notifications n JOIN response_history h ON n.history_id=h.history_id " +
                 "WHERE n.status='Queued' ORDER BY n.notification_id LIMIT 1");
             ResultSet rs = stmt.executeQuery()) {
            return rs.next() ? new Job(rs.getInt(1), rs.getString(2), rs.getInt(3), rs.getInt(4)) : null;
        }
    }

    public static boolean claim(int id) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                 "UPDATE email_notifications SET status='Sending', attempt_count=attempt_count+1, last_error=NULL " +
                 "WHERE notification_id=? AND status='Queued' AND attempt_count<3")) {
            stmt.setInt(1,id);
            return stmt.executeUpdate() == 1;
        }
    }

    public static void finish(int id, EmailService.Result result) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                 "UPDATE email_notifications SET status=?, last_error=?, " +
                 "sent_at=IF(?='Sent',CURRENT_TIMESTAMP,NULL) WHERE notification_id=? AND status='Sending'")) {
            stmt.setString(1,result.status()); stmt.setString(2,result.message());
            stmt.setString(3,result.status()); stmt.setInt(4,id);
            stmt.executeUpdate();
        }
    }

    // Single server instance. Interrupted transmissions are not automatically retried.
    public static void recoverInterrupted() throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                 "UPDATE email_notifications SET status='Unknown', " +
                 "last_error='Server stopped during send. Check Gmail Sent.' WHERE status='Sending'")) {
            stmt.executeUpdate();
        }
    }

    public static boolean retry(int queryId, int version) throws SQLException {
        try (Connection conn = DatabaseConnection.getConnection()) {
            int id;
            String recipient;
            try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT n.notification_id,n.recipient_email FROM email_notifications n " +
                "JOIN response_history h ON h.history_id=n.history_id " +
                "WHERE h.query_id=? AND h.version_number=? " +
                "AND n.status IN ('Failed','Skipped') AND n.attempt_count<3")) {
                stmt.setInt(1,queryId); stmt.setInt(2,version);
                try(ResultSet rs=stmt.executeQuery()) {
                    if(!rs.next()) return false;
                    id=rs.getInt(1); recipient=rs.getString(2);
                }
            }
            if (EmailService.blockedReason(recipient) != null) return false;
            try (PreparedStatement stmt = conn.prepareStatement(
                 "UPDATE email_notifications SET status='Queued',last_error=NULL " +
                 "WHERE notification_id=? AND status IN ('Failed','Skipped') AND attempt_count<3")) {
                stmt.setInt(1,id);
                return stmt.executeUpdate()==1;
            }
        }
    }
}
