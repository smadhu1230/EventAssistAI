import com.sun.net.httpserver.HttpServer;
import com.sun.net.httpserver.HttpExchange;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.sql.*;
import java.util.*;

/** Local REST API. Reuses the existing model and DAO for all writes. */
public class WebServer {
    private static final List<String> CATEGORIES = List.of(
        "Certificate", "Registration", "Payment", "Venue",
        "Schedule", "Technical Support", "Unclassified"
    );
    private static final NaiveBayesClassifier model = new NaiveBayesClassifier();

    public static void main(String[] args) throws Exception {
        DeploymentSupport.configure();
        model.train("dataset/train.csv");
        try (Connection conn = DatabaseConnection.getConnection()) {
            if (conn == null || !conn.isValid(3))
                throw new SQLException("Database unavailable");
            try (PreparedStatement stmt = conn.prepareStatement(
                    "SELECT participant_email, registration_id, owner_user_id, organizer_response, responded_at, response_source, response_faq_id, response_version FROM queries LIMIT 0");
                 ResultSet rs = stmt.executeQuery()) {
                // Verify that the contact fields migration has been applied.
            }
        }
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement("SELECT user_id FROM app_users LIMIT 0");
             ResultSet rs = stmt.executeQuery()) {
            // Ensure accounts table exists.
        }
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement("SELECT faq_id, auto_reply_enabled FROM event_faqs LIMIT 0");
             ResultSet rs = stmt.executeQuery()) {
            // Ensure FAQ migration has been applied.
        }
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement("SELECT history_id FROM response_history LIMIT 0");
             ResultSet rs = stmt.executeQuery()) {
            // Ensure response history migration has been applied.
        }
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement("SELECT notification_id FROM email_notifications LIMIT 0");
             ResultSet rs = stmt.executeQuery()) {
            // Ensure notification migration is applied.
        }
        HttpServer server = HttpServer.create(
            DeploymentSupport.address(), 0);
        DeploymentSupport.protect(server.createContext("/api", WebServer::handle));
        if (DeploymentSupport.hosted()) {
            server.createContext("/healthz", DeploymentSupport::health);
            DeploymentSupport.protect(server.createContext("/", DeploymentSupport::frontend));
        }
        if (!DeploymentSupport.hosted() || EmailService.configured()) EmailWorker.start();
        else System.out.println("Hosted email notifications disabled: Gmail API settings incomplete.");
        server.start();
        System.out.println("AI model trained and MySQL connected.");
        System.out.println(DeploymentSupport.hosted() ? "Hosted EventAssist AI listening on port " + server.getAddress().getPort() : "Java API running at http://127.0.0.1:8080/api/health");
    }

    private static void handle(HttpExchange ex) throws IOException {
        try {
            route(ex);
        } catch (ApiException e) {
            send(ex, e.status, Map.of("message", e.getMessage()));
        } catch (SQLException e) {
            System.err.println(DeploymentSupport.publicDemo() ? "Database operation failed." : "Database error: " + e.getMessage());
            send(ex, 503, Map.of("message", "Database unavailable. Check MySQL and the Java terminal."));
        } catch (IllegalArgumentException e) {
            send(ex, 400, Map.of("message", "Invalid input or query ID."));
        } catch (Exception e) {
            if (DeploymentSupport.publicDemo()) System.err.println("Unexpected API error.");
            else e.printStackTrace();
            send(ex, 500, Map.of("message", "Unexpected server error."));
        } finally {
            ex.close();
        }
    }

    private static void route(HttpExchange ex) throws Exception {
        String path = ex.getRequestURI().getPath();
        String method = ex.getRequestMethod();
        if (DeploymentSupport.publicDemo() && !PublicDemoLimits.allowRequest()) {
            ex.getResponseHeaders().set("Retry-After", "60");
            throw new ApiException(429, "Demo is busy. Please try again in a minute.");
        }
        if ("POST".equals(method)) checkRequestOrigin(ex);

        if (path.equals("/api/health")) {
            requireMethod(method, "GET");
            try (Connection conn = DatabaseConnection.getConnection()) {
                if (conn == null || !conn.isValid(3))
                    throw new SQLException("Database unavailable");
            }
            send(ex, 200, Map.of("status", "ok"));
            return;
        }
        if (path.startsWith("/api/auth/")) {
            authRoute(ex, path, method);
            return;
        }

        // Every data endpoint requires a server-validated session.
        AuthService.User user = requireUser(ex);
        if (path.equals("/api/faqs") || path.matches("/api/faqs/[0-9]+")) {
            requireAdmin(user);
            if (path.equals("/api/faqs") && method.equals("GET")) {
                send(ex, 200, Map.of("faqs", EventFAQDAO.list()));
                return;
            }
            requireMethod(method, "POST");
            Integer id = path.equals("/api/faqs") ? null :
                Integer.parseInt(path.substring("/api/faqs/".length()));
            if (id != null && EventFAQDAO.find(id) == null)
                throw new ApiException(404, "FAQ not found.");
            Map<String, String> payload = body(ex);
            String event = required(payload, "eventName", 150);
            String category = required(payload, "category", 50);
            if (!CATEGORIES.contains(category) || category.equals("Unclassified"))
                throw new ApiException(400, "Select a supported FAQ category.");
            String question = required(payload, "question", 500);
            String answer = required(payload, "answer", 4000);
            String approved = required(payload, "approved", 5);
            if (!List.of("true", "false").contains(approved))
                throw new ApiException(400, "Invalid approval status.");
            String autoEnabled = required(payload, "autoReplyEnabled", 5);
            if (!List.of("true", "false").contains(autoEnabled))
                throw new ApiException(400, "Invalid automatic reply setting.");
            if ("true".equals(autoEnabled) && !"true".equals(approved))
                throw new ApiException(400, "Approve this FAQ before enabling automatic replies.");
            int savedId = EventFAQDAO.save(id, event, category, question, answer,
                Boolean.parseBoolean(approved), Boolean.parseBoolean(autoEnabled));
            Map<String, Object> saved = EventFAQDAO.find(savedId);
            if (saved == null) throw new ApiException(404, "FAQ not found.");
            send(ex, id == null ? 201 : 200, saved);
            return;
        }
        if (path.equals("/api/stats") || path.equals("/api/analytics")) {
            requireAdmin(user);
            requireMethod(method, "GET");
            send(ex, 200, statistics(readQueries(null), path.endsWith("/analytics")));
            return;
        }
        if (path.equals("/api/queries")) {
            requireMethod(method, "GET");
            List<Map<String, Object>> rows = readQueries(null, user.admin() ? null : user.id());
            Map<String, String> filters = filters(ex.getRequestURI().getRawQuery());
            rows.removeIf(row -> !matches(row, filters));
            send(ex, 200, Map.of("queries", user.admin() ? rows :
                rows.stream().map(WebServer::participantView).toList()));
            return;
        }
        if (path.equals("/api/queries/classify")) {
            requireMethod(method, "POST");
            if (user.admin()) throw new ApiException(403, "Use a participant account to submit queries.");
            Map<String, String> body = body(ex);
            String name = user.name();
            String event = required(body, "eventName", 150);
            String description = required(body, "description", 4000);
            String email = user.email();
            String registrationId = optional(body, "registrationId", 100);

            Query saved;
            if (DeploymentSupport.publicDemo()) {
                // Serialize count + write on this single-instance demo.
                synchronized (PublicDemoLimits.WRITE_LOCK) {
                    if (!PublicDemoLimits.allowQuery(user.id()) || !PublicDemoLimits.queryCapacity(user.id()))
                        throw new ApiException(429, "Demo query limit reached. Try again later.");
                    saved = QueryDAO.addQuery(name, event, description, model.predict(description), email, registrationId, user.id());
                }
            } else {
                saved = QueryDAO.addQuery(name, event, description, model.predict(description), email, registrationId, user.id());
            }
            send(ex, 201, participantView(findQuery(saved.getQueryId(), user.id())));
            return;
        }
        if (path.matches("/api/queries/[0-9]+(/(review|resolve|reply|edit-reply|history|retry-email))?")) {
            String[] parts = path.split("/");
            int id = Integer.parseInt(parts[3]);
            if (parts.length == 4) {
                requireMethod(method, "GET");
                Map<String, Object> row = findQuery(id, user.admin() ? null : user.id());
                send(ex, 200, user.admin() ? row : participantView(row));
                return;
            }

            requireAdmin(user);
            if (parts[4].equals("history")) {
                requireMethod(method, "GET");
                findQuery(id);
                send(ex, 200, Map.of("history", ResponseHistoryDAO.list(id)));
                return;
            }
            requireMethod(method, "POST");
            Map<String, String> payload = body(ex);
            if (parts[4].equals("retry-email")) {
                int version = Integer.parseInt(required(payload, "version", 10));
                if (version < 1) throw new ApiException(400, "Invalid response version.");
                if (!EmailNotificationDAO.retry(id, version))
                    throw new ApiException(409, "Retry unavailable. Check email configuration, recipient permission, status and attempt limit.");
                send(ex, 200, Map.of("history", ResponseHistoryDAO.list(id)));
                return;
            }
            Map<String, Object> current = findQuery(id);
            if ("Resolved".equals(current.get("resolutionStatus")) && !parts[4].equals("edit-reply"))
                throw new ApiException(409, "This query is already resolved.");

            if (parts[4].equals("reply")) {
                if ("Needs Review".equals(current.get("reviewStatus")))
                    throw new ApiException(409, "Complete manual review before publishing a reply.");
                if (current.get("organizerResponse") != null)
                    throw new ApiException(409, "A reply has already been published.");
                String response = required(payload, "response", 4000);
                if (!ResponseHistoryDAO.saveManual(id, 0, response, user.id(), false))
                    throw new ApiException(409, "Query is no longer available for replying.");
            } else if (parts[4].equals("edit-reply")) {
                if (current.get("organizerResponse") == null)
                    throw new ApiException(409, "No reply has been published yet.");
                String response = required(payload, "response", 4000);
                int version = Integer.parseInt(required(payload, "expectedVersion", 10));
                if (version < 1) throw new ApiException(400, "Invalid response version.");
                if (response.equals(current.get("organizerResponse")))
                    throw new ApiException(400, "Make a change before publishing a correction.");
                if (!ResponseHistoryDAO.saveManual(id, version, response, user.id(), true))
                    throw new ApiException(409, "Reply changed. Close and reopen the query before editing.");
            } else if (parts[4].equals("review")) {
                if (current.get("organizerResponse") != null)
                    throw new ApiException(409, "Category cannot be changed after a reply is published.");
                String category = required(payload, "correctedCategory", 50);
                if (!CATEGORIES.contains(category) || category.equals("Unclassified"))
                    throw new ApiException(400, "Select one of the six supported categories.");
                if (!QueryDAO.reviewQuery(id, category))
                    throw new ApiException(404, "Query not found.");
            } else {
                if (!"Resolved".equals(payload.get("resolutionStatus")))
                    throw new ApiException(400, "Only the Resolved status is supported.");
                if ("Needs Review".equals(current.get("reviewStatus")))
                    throw new ApiException(409, "Complete manual review before resolving this query.");
                if (Boolean.TRUE.equals(current.get("hasOwner")) && current.get("organizerResponse") == null)
                    throw new ApiException(409, "Publish a reply before resolving this participant query.");
                if (!QueryDAO.resolveQuery(id))
                    throw new ApiException(404, "Query not found.");
            }
            send(ex, 200, findQuery(id));
            return;
        }
        throw new ApiException(404, "API endpoint not found.");
    }

    // The original Query object does not include created_at.
    // Read the database rows here so the React UI gets actual timestamps.
    private static List<Map<String, Object>> readQueries(Integer id) throws SQLException {
        return readQueries(id, null);
    }

    private static List<Map<String, Object>> readQueries(Integer id, Integer ownerId) throws SQLException {
        List<Map<String, Object>> rows = new ArrayList<>();
        String sql = "SELECT * FROM queries WHERE 1=1" +
            (id == null ? "" : " AND query_id=?") +
            (ownerId == null ? "" : " AND owner_user_id=?") + " ORDER BY query_id DESC";
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(sql)) {
            int index = 1;
            if (id != null) stmt.setInt(index++, id);
            if (ownerId != null) stmt.setInt(index, ownerId);
            try (ResultSet rs = stmt.executeQuery()) {
                while (rs.next()) {
                    Map<String, Object> row = new LinkedHashMap<>();
                    row.put("id", String.valueOf(rs.getInt("query_id")));
                    row.put("participantName", rs.getString("participant_name"));
                    row.put("participantEmail", rs.getString("participant_email"));
                    row.put("registrationId", rs.getString("registration_id"));
                    row.put("eventName", rs.getString("event_name"));
                    row.put("description", rs.getString("description"));
                    row.put("predictedCategory", rs.getString("predicted_category"));

                    double score = rs.getDouble("confidence_score");
                    row.put("confidence", rs.wasNull() ? null : score * 100.0);

                    String category = rs.getString("category");
                    row.put("finalCategory", CATEGORIES.contains(category == null ? "" : category)
                        ? category : "Unclassified");
                    String team = rs.getString("assigned_team");
                    row.put("committee", team == null ? "Not Assigned" : team);
                    String review = rs.getString("review_status");
                    row.put("reviewStatus", "Auto Classified".equals(review) ? "Auto-Classified"
                        : "Human Reviewed".equals(review) ? "Reviewed" : "Needs Review");
                    row.put("resolutionStatus", "Resolved".equals(rs.getString("status")) ? "Resolved" : "Pending");
                    row.put("suggestedResponse", rs.getString("suggested_response"));
                    row.put("organizerResponse", rs.getString("organizer_response"));
                    row.put("responseSource", rs.getString("response_source"));
                    row.put("responseFaqId", rs.getObject("response_faq_id"));
                    row.put("responseVersion", rs.getInt("response_version"));
                    Timestamp replied = rs.getTimestamp("responded_at");
                    row.put("respondedAt", replied == null ? null : replied.toInstant().toString());
                    row.put("hasOwner", rs.getObject("owner_user_id") != null);
                    Timestamp created = rs.getTimestamp("created_at");
                    row.put("createdAt", created == null ? null : created.toInstant().toString());
                    rows.add(row);
                }
            }
        }
        return rows;
    }

    private static Map<String, Object> findQuery(int id) throws SQLException {
        return findQuery(id, null);
    }

    private static Map<String, Object> findQuery(int id, Integer ownerId) throws SQLException {
        List<Map<String, Object>> result = readQueries(id, ownerId);
        if (result.isEmpty()) throw new ApiException(404, "Query not found.");
        return result.get(0);
    }

    private static Map<String, Object> participantView(Map<String, Object> row) {
        Map<String, Object> result = new LinkedHashMap<>();
        for (String key : List.of("id", "eventName", "description", "registrationId", "resolutionStatus",
                "organizerResponse", "responseSource", "responseVersion", "respondedAt", "createdAt")) result.put(key, row.get(key));
        return result;
    }

    private static AuthService.User requireUser(HttpExchange ex) {
        AuthService.User user = AuthService.current(ex);
        if (user == null) throw new ApiException(401, "Please sign in.");
        return user;
    }

    private static void requireAdmin(AuthService.User user) {
        if (!user.admin()) throw new ApiException(403, "Administrator access required.");
    }

    private static void checkRequestOrigin(HttpExchange ex) {
        String origin = ex.getRequestHeaders().getFirst("Origin");
        if (origin != null && !DeploymentSupport.allowedOrigin(origin))
            throw new ApiException(403, "Request origin not allowed.");
        if (!"1".equals(ex.getRequestHeaders().getFirst("X-EventAssist-Request")))
            throw new ApiException(403, "Missing application request header.");
    }

    private static void authRoute(HttpExchange ex, String path, String method) throws Exception {
        if (path.equals("/api/auth/me")) {
            requireMethod(method, "GET");
            send(ex, 200, requireUser(ex).json());
            return;
        }
        requireMethod(method, "POST");
        if (path.equals("/api/auth/logout")) {
            AuthService.endSession(ex);
            send(ex, 200, Map.of("status", "ok"));
            return;
        }
        if (!path.equals("/api/auth/login") && !path.equals("/api/auth/register"))
            throw new ApiException(404, "Unknown account endpoint.");
        if (!AuthService.allowAttempt()) throw new ApiException(429, "Too many attempts. Try again in one minute.");
        Map<String, String> data = body(ex);
        AuthService.User user;
        try {
            if (DeploymentSupport.publicDemo() && !PublicDemoLimits.allowAccountAttempt(AuthService.email(data.get("email"))))
                throw new ApiException(429, "Too many account attempts. Try again later.");
            if (path.endsWith("/register")) {
                if (DeploymentSupport.publicDemo()) {
                    // Preserve privately enrolled mail recipients; do not allow a public
                    // visitor to register an address reserved for email notifications.
                    if (EmailService.allowed(AuthService.email(data.get("email"))))
                        throw new ApiException(409, "Unable to create account. Try signing in instead.");
                    synchronized (PublicDemoLimits.WRITE_LOCK) {
                        if (!PublicDemoLimits.allowRegistration() || !PublicDemoLimits.registrationCapacity())
                            throw new ApiException(429, "Demo registration limit reached. Try again later.");
                        user = AuthService.create(data.get("name"), data.get("email"), data.get("password"), "PARTICIPANT");
                    }
                } else {
                    user = AuthService.create(data.get("name"), data.get("email"), data.get("password"), "PARTICIPANT");
                }
            } else {
                user = AuthService.login(data.get("email"), data.get("password"));
                if (user == null) throw new ApiException(401, "Incorrect email or password.");
            }
        } catch (SQLIntegrityConstraintViolationException e) {
            throw new ApiException(409, "Unable to create account. Try signing in instead.");
        } catch (IllegalArgumentException e) {
            throw new ApiException(400, e.getMessage());
        }
        AuthService.startSession(ex, user);
        send(ex, 200, user.json());
    }

    private static Map<String, Object> statistics(List<Map<String, Object>> rows, boolean analytics) {
        int resolved = 0, needsReview = 0, automatic = 0;
        Map<String, Integer> counts = new LinkedHashMap<>();
        for (String category : CATEGORIES) counts.put(category, 0);
        for (Map<String, Object> row : rows) {
            boolean done = "Resolved".equals(row.get("resolutionStatus"));
            if (done) resolved++;
            if (!done && "Needs Review".equals(row.get("reviewStatus"))) needsReview++;
            if ("Auto-Classified".equals(row.get("reviewStatus"))) automatic++;
            counts.merge((String) row.get("finalCategory"), 1, Integer::sum);
        }
        int total = rows.size();
        int pending = total - resolved;
        List<Map<String, Object>> distribution = new ArrayList<>();
        counts.forEach((cat, count) -> distribution.add(Map.of("category", cat, "count", count)));
        Map<String, Object> result = new LinkedHashMap<>();
        result.put("categoryDistribution", distribution);
        if (analytics) {
            result.put("pendingVsResolved", Map.of("pending", pending, "resolved", resolved));
            result.put("autoVsManual", Map.of("automatic", automatic, "manualReview", total - automatic));
        } else {
            result.put("totalQueries", total);
            result.put("pendingQueries", pending);
            result.put("resolvedQueries", resolved);
            result.put("needsReview", needsReview);
            result.put("recentQueries", rows.subList(0, Math.min(5, total)));
            result.put("resolutionRate", total == 0 ? 0.0 : resolved * 100.0 / total);
            result.put("autoClassificationRate", total == 0 ? 0.0 : automatic * 100.0 / total);
        }
        return result;
    }

    private static Map<String, String> filters(String raw) {
        Map<String, String> params = new HashMap<>();
        if (raw != null) {
            for (String part : raw.split("&")) {
                String[] v = part.split("=", 2);
                if (v.length == 2) params.put(URLDecoder.decode(v[0], StandardCharsets.UTF_8),
                    URLDecoder.decode(v[1], StandardCharsets.UTF_8));
            }
        }
        return params;
    }

    private static boolean matches(Map<String, Object> row, Map<String, String> filters) {
        String search = filters.getOrDefault("search", "").toLowerCase(Locale.ROOT);
        String haystack = (row.get("id") + " " + row.get("participantName") + " " +
            row.get("eventName") + " " + row.get("description") + " " +
            Objects.toString(row.get("participantEmail"), "") + " " +
            Objects.toString(row.get("registrationId"), "")).toLowerCase(Locale.ROOT);
        return haystack.contains(search)
            && match(row.get("finalCategory"), filters.get("category"))
            && match(row.get("reviewStatus"), filters.get("reviewStatus"))
            && match(row.get("resolutionStatus"), filters.get("resolutionStatus"));
    }

    private static boolean match(Object value, String filter) {
        return filter == null || filter.isEmpty() || filter.equals("All") || filter.equals(value);
    }

    private static Map<String, String> body(HttpExchange ex) throws IOException {
        String type = ex.getRequestHeaders().getFirst("Content-Type");
        if (type == null || !type.split(";")[0].trim().equalsIgnoreCase("application/json"))
            throw new ApiException(415, "Use application/json.");
        byte[] bytes = ex.getRequestBody().readNBytes(65537);
        if (bytes.length > 65536) throw new ApiException(413, "Request too large.");
        return JsonUtil.parseStrings(new String(bytes, StandardCharsets.UTF_8));
    }

    private static String required(Map<String, String> body, String key, int max) {
        String v = body.get(key);
        if (v == null || v.isBlank() || v.length() > max)
            throw new ApiException(400, key + " is required and must be at most " + max + " characters.");
        return v.trim();
    }

    // Basic email format validation only. No proof of ownership or registration.
    private static String validateEmail(Map<String, String> body) {
        String email = required(body, "participantEmail", 254);
        if (!email.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"))
            throw new ApiException(400, "Enter a valid email address.");
        return email;
    }

    private static String optional(Map<String, String> body, String key, int max) {
        String value = body.get(key);
        if (value == null || value.isBlank()) return null;
        value = value.trim();
        if (value.length() > max)
            throw new ApiException(400, key + " must be at most " + max + " characters.");
        return value;
    }

    private static void requireMethod(String actual, String expected) {
        if (!actual.equals(expected)) throw new ApiException(405, "Use " + expected + ".");
    }

    private static void send(HttpExchange ex, int status, Object value) throws IOException {
        byte[] data = JsonUtil.stringify(value).getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", "application/json; charset=utf-8");
        ex.getResponseHeaders().set("Cache-Control", "no-store");
        ex.sendResponseHeaders(status, data.length);
        try (OutputStream out = ex.getResponseBody()) { out.write(data); }
    }

    private static class ApiException extends RuntimeException {
        final int status;
        ApiException(int status, String message) { super(message); this.status = status; }
    }
}
