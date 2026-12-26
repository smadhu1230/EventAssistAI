import java.sql.*;
import java.util.*;

/** Stores organizer-authored event FAQ entries; never sends replies. */
public class EventFAQDAO {
    public static List<Map<String, Object>> list() throws SQLException {
        return read(null);
    }

    public static Map<String, Object> find(int id) throws SQLException {
        List<Map<String, Object>> rows = read(id);
        return rows.isEmpty() ? null : rows.get(0);
    }

    private static List<Map<String, Object>> read(Integer id) throws SQLException {
        List<Map<String, Object>> rows = new ArrayList<>();
        String sql = "SELECT * FROM event_faqs" +
            (id == null ? " ORDER BY event_name, category, faq_id" : " WHERE faq_id=?");
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            if (id != null) stmt.setInt(1, id);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", rs.getInt("faq_id"));
                    row.put("eventName", rs.getString("event_name"));
                    row.put("category", rs.getString("category"));
                    row.put("question", rs.getString("question"));
                    row.put("answer", rs.getString("answer"));
                    row.put("approved", rs.getBoolean("approved"));
                    row.put("autoReplyEnabled", rs.getBoolean("auto_reply_enabled"));
                    rows.add(row);
                }
            }
        }
        return rows;
    }

    public static AutoFAQMatcher.Match findAutomaticReply(Connection conn,
            String event, String category, String question) throws SQLException {
        List<AutoFAQMatcher.FAQ> candidates = new ArrayList<>();
        try (PreparedStatement stmt = conn.prepareStatement(
                "SELECT faq_id, event_name, category, question, answer, approved, auto_reply_enabled " +
                "FROM event_faqs WHERE approved=TRUE");
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                candidates.add(new AutoFAQMatcher.FAQ(rs.getInt("faq_id"),
                    rs.getString("event_name"), rs.getString("category"),
                    rs.getString("question"), rs.getString("answer"),
                    rs.getBoolean("approved"), rs.getBoolean("auto_reply_enabled")));
            }
        }
        return AutoFAQMatcher.match(event, category, question, candidates);
    }

    public static int save(Integer id, String event, String category,
                           String question, String answer, boolean approved, boolean autoEnabled) throws SQLException {
        String sql = id == null
            ? "INSERT INTO event_faqs (event_name, category, question, answer, approved, auto_reply_enabled) VALUES (?, ?, ?, ?, ?, ?)"
            : "UPDATE event_faqs SET event_name=?, category=?, question=?, answer=?, approved=?, auto_reply_enabled=? WHERE faq_id=?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, event);
            stmt.setString(2, category);
            stmt.setString(3, question);
            stmt.setString(4, answer);
            stmt.setBoolean(5, approved);
            stmt.setBoolean(6, approved && autoEnabled);
            if (id != null) stmt.setInt(7, id);
            stmt.executeUpdate();
            if (id != null) return id;
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (keys.next()) return keys.getInt(1);
            }
            throw new SQLException("Unable to retrieve FAQ ID.");
        }
    }
}
