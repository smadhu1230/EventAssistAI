import java.sql.*;
import java.util.ArrayList;

public class QueryDAO {
    public static Query addQuery(String name, String event, String description)
            throws SQLException {
        return addQuery(name, event, description, null);
    }

    // Keep the original desktop interface working. Old queries may have no email.
    public static Query addQuery(String name, String event, String description,
            NaiveBayesClassifier.Prediction prediction) throws SQLException {
        return addQuery(name, event, description, prediction, null, null);
    }

    // Web submission: save contact information together with the AI prediction.
    public static Query addQuery(String name, String event, String description,
            NaiveBayesClassifier.Prediction prediction,
            String email, String registrationId) throws SQLException {
        return addQuery(name, event, description, prediction, email, registrationId, null);
    }

    public static Query addQuery(String name, String event, String description,
            NaiveBayesClassifier.Prediction prediction,
            String email, String registrationId, Integer ownerId) throws SQLException {

        String predictedCategory = null;
        Double confidence = null;
        String finalCategory = "Unclassified";
        String assignedTeam = "Manual Review Team";
        String reviewStatus = "Needs Review";

        if (prediction != null) {
            predictedCategory = prediction.getCategory();
            confidence = prediction.getConfidence();
            if (!QueryRouting.needsReview(prediction)) {
                finalCategory = predictedCategory;
                assignedTeam = QueryRouting.getTeam(finalCategory);
                reviewStatus = "Auto Classified";
            }
        }

        String response = FAQService.getResponse(finalCategory);
        String sql = "INSERT INTO queries "
            + "(participant_name, event_name, description, "
            + "category, predicted_category, confidence_score, "
            + "assigned_team, review_status, suggested_response, "
            + "participant_email, registration_id, owner_user_id, "
            + "organizer_response, responded_at, response_source, response_faq_id, response_version) "
            + "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, IF(? IS NULL, NULL, CURRENT_TIMESTAMP), ?, ?, ?)";

        try (Connection conn = DatabaseConnection.getConnection()) {
          conn.setAutoCommit(false);
          try (PreparedStatement stmt = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, name);
            stmt.setString(2, event);
            stmt.setString(3, description);
            stmt.setString(4, finalCategory);
            stmt.setString(5, predictedCategory);
            if (confidence == null) stmt.setNull(6, Types.DOUBLE);
            else stmt.setDouble(6, confidence);
            stmt.setString(7, assignedTeam);
            stmt.setString(8, reviewStatus);
            stmt.setString(9, response);
            stmt.setString(10, email);
            stmt.setString(11, registrationId);
            if (ownerId == null) stmt.setNull(12, Types.INTEGER);
            else stmt.setInt(12, ownerId);
            // Only participant-owned, confidently classified web submissions
            // can get automatic replies. Swing submissions remain manual.
            AutoFAQMatcher.Match match = null;
            if (ownerId != null && "Auto Classified".equals(reviewStatus)) {
                match = EventFAQDAO.findAutomaticReply(conn, event, finalCategory, description);
            }
            String automaticAnswer = match == null ? null : match.answer();
            stmt.setString(13, automaticAnswer);
            stmt.setString(14, automaticAnswer);
            stmt.setString(15, match == null ? null : "Automatic FAQ");
            if (match == null) stmt.setNull(16, Types.INTEGER);
            else stmt.setInt(16, match.faqId());
            stmt.setInt(17, match == null ? 0 : 1);
            // Reply, query and response history are inserted together. The query remains Pending
            // until an organizer explicitly marks it Resolved.
            stmt.executeUpdate();

            int id;
            try (ResultSet keys = stmt.getGeneratedKeys()) {
                if (!keys.next()) throw new SQLException("Unable to retrieve query ID.");
                id = keys.getInt(1);
            }
            if (match != null) ResponseHistoryDAO.appendCurrent(conn, id, null, "Published");
            Query saved = new Query(id, name, event, description, finalCategory, "Pending",
                predictedCategory, confidence, assignedTeam, reviewStatus, response);
            conn.commit();
            return saved;
          } catch (SQLException | RuntimeException e) {
            conn.rollback();
            throw e;
          }
        }
    }

    // Preserve the existing Swing data model and retrieval behavior.
    public static ArrayList<Query> getAllQueries() throws SQLException {
        ArrayList<Query> queries = new ArrayList<>();
        String sql = "SELECT * FROM queries ORDER BY query_id";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql);
             ResultSet rs = stmt.executeQuery()) {
            while (rs.next()) {
                double value = rs.getDouble("confidence_score");
                Double confidence = rs.wasNull() ? null : value;
                queries.add(new Query(
                    rs.getInt("query_id"),
                    rs.getString("participant_name"),
                    rs.getString("event_name"),
                    rs.getString("description"),
                    rs.getString("category"),
                    rs.getString("status"),
                    rs.getString("predicted_category"),
                    confidence,
                    rs.getString("assigned_team"),
                    rs.getString("review_status"),
                    rs.getString("suggested_response")
                ));
            }
        }
        return queries;
    }

    public static boolean reviewQuery(int id, String category) throws SQLException {
        if (category == null ||
                "Manual Review Team".equals(QueryRouting.getTeam(category))) {
            throw new SQLException("Invalid category.");
        }

        String team = QueryRouting.getTeam(category);
        String response = FAQService.getResponse(category);
        String updateSql = "UPDATE queries SET category = ?, "
            + "assigned_team = ?, review_status = 'Human Reviewed', "
            + "suggested_response = ? WHERE query_id = ?";
        String feedbackSql = "INSERT INTO review_feedback "
            + "(query_id, query_text, category) "
            + "SELECT query_id, description, category FROM queries WHERE query_id = ? "
            + "ON DUPLICATE KEY UPDATE category = ?, reviewed_at = CURRENT_TIMESTAMP";

        try (Connection conn = DatabaseConnection.getConnection()) {
            conn.setAutoCommit(false);
            try (PreparedStatement updateStmt = conn.prepareStatement(updateSql);
                 PreparedStatement feedbackStmt = conn.prepareStatement(feedbackSql)) {
                updateStmt.setString(1, category);
                updateStmt.setString(2, team);
                updateStmt.setString(3, response);
                updateStmt.setInt(4, id);
                if (updateStmt.executeUpdate() == 0) {
                    conn.rollback();
                    return false;
                }
                feedbackStmt.setInt(1, id);
                feedbackStmt.setString(2, category);
                feedbackStmt.executeUpdate();
                conn.commit();
                return true;
            } catch (SQLException e) {
                conn.rollback();
                throw e;
            }
        }
    }

    public static boolean resolveQuery(int id) throws SQLException {
        String sql = "UPDATE queries SET status = 'Resolved' WHERE query_id = ?";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            stmt.setInt(1, id);
            return stmt.executeUpdate() > 0;
        }
    }

    public static void main(String[] args) {
        try {
            ArrayList<Query> queries = getAllQueries();
            System.out.println("Queries from MySQL:");
            for (Query query : queries) query.displayQuery();
        } catch (SQLException e) {
            System.out.println("Database error: " + e.getMessage());
        }
    }
}
