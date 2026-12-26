import java.sql.*;
import java.util.*;

/** Append-only response versions. All writers use the same DB transaction. */
public class ResponseHistoryDAO {
    public static void appendCurrent(Connection conn, int id, Integer authorId,
                                     String action) throws SQLException {
        String sql = "INSERT INTO response_history " +
            "(query_id, version_number, response_text, response_source, response_faq_id, " +
            "author_user_id, action_type, published_at) " +
            "SELECT query_id, response_version, organizer_response, response_source, response_faq_id, " +
            "?, ?, responded_at FROM queries WHERE query_id=? AND organizer_response IS NOT NULL";
        try (PreparedStatement stmt = conn.prepareStatement(sql)) {
            if (authorId == null) stmt.setNull(1, Types.INTEGER);
            else stmt.setInt(1, authorId);
            stmt.setString(2, action);
            stmt.setInt(3, id);
            if (stmt.executeUpdate() != 1) throw new SQLException("Could not record reply history.");
        }
        EmailNotificationDAO.enqueue(conn, id);
    }

    // Edit may correct an already resolved query without reopening it.
    // The expected version prevents overwriting a newer admin correction.
    public static boolean saveManual(int id, int expectedVersion, String answer,
                                     int authorId, boolean edit) throws SQLException {
        String sql = "UPDATE queries SET organizer_response=?, responded_at=CURRENT_TIMESTAMP, " +
            "response_source='Manual', response_faq_id=NULL, response_version=response_version+1 " +
            "WHERE query_id=? AND response_version=? " +
            (edit ? "AND organizer_response IS NOT NULL AND BINARY organizer_response <> BINARY ?"
                  : "AND organizer_response IS NULL AND status='Pending' " +
                    "AND review_status IN ('Auto Classified','Human Reviewed')");
        try (Connection conn = DatabaseConnection.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement stmt = conn.prepareStatement(sql)) {
                stmt.setString(1, answer);
                stmt.setInt(2, id);
                stmt.setInt(3, expectedVersion);
                if (edit) stmt.setString(4, answer);
                if (stmt.executeUpdate() != 1) {
                    conn.rollback();
                    return false;
                }
                appendCurrent(conn, id, authorId, edit ? "Edited" : "Published");
                conn.commit();
                return true;
            } catch (SQLException | RuntimeException e) {
                conn.rollback();
                throw e;
            }
        }
    }

    public static List<Map<String, Object>> list(int id) throws SQLException {
        List<Map<String, Object>> rows = new ArrayList<>();
        String sql = "SELECT h.*, u.display_name AS author_name, n.status AS email_status, n.attempt_count, n.last_error, n.sent_at FROM response_history h " +
            "LEFT JOIN app_users u ON h.author_user_id=u.user_id LEFT JOIN email_notifications n ON n.history_id=h.history_id " +
            "WHERE h.query_id=? ORDER BY h.version_number DESC";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, id);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("version", rs.getInt("version_number"));
                    row.put("response", rs.getString("response_text"));
                    row.put("source", rs.getString("response_source"));
                    row.put("faqId", rs.getObject("response_faq_id"));
                    row.put("authorName", rs.getString("author_name"));
                    row.put("action", rs.getString("action_type"));
                    row.put("emailStatus", rs.getString("email_status"));
                    row.put("emailAttempts", rs.getInt("attempt_count"));
                    row.put("emailError", rs.getString("last_error"));
                    Timestamp emailSent = rs.getTimestamp("sent_at");
                    row.put("emailSentAt", emailSent == null ? null : emailSent.toInstant().toString());
                    Timestamp date = rs.getTimestamp("published_at");
                    row.put("publishedAt", date == null ? null : date.toInstant().toString());
                    rows.add(row);
                }
            }
        }
        return rows;
    }
}
