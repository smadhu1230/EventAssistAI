import com.sun.net.httpserver.HttpExchange;
import java.security.*;
import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.sql.*;
import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

/** Local demo authentication and server-side sessions. */
public class AuthService {
    private static final SecureRandom RANDOM = new SecureRandom();
    private static final int ITERATIONS = 600_000;
    private static final int SESSION_SECONDS = 8 * 60 * 60;
    private static final Map<String, Session> sessions = new ConcurrentHashMap<>();
    private static final String DUMMY_HASH = hash("Not a real account password");
    private static long windowStart = System.currentTimeMillis();
    private static int attempts;

    public record User(int id, String name, String email, String role) {
        public boolean admin() { return "ADMIN".equals(role); }
        public Map<String, Object> json() {
            return Map.of("id", id, "name", name, "email", email, "role", role);
        }
    }
    private record Session(User user, long expires) {}

    public static String email(String value) {
        String result = value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
        if (result.length() > 254 || !result.matches("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$"))
            throw new IllegalArgumentException("Enter a valid email address.");
        return result;
    }
    public static void checkPassword(String password) {
        if (password == null || password.length() < 12 || password.length() > 128)
            throw new IllegalArgumentException("Password must be 12–128 characters.");
    }

    public static String hash(String password) {
        byte[] salt = new byte[16];
        RANDOM.nextBytes(salt);
        return Base64.getEncoder().encodeToString(salt) + ":" +
            Base64.getEncoder().encodeToString(derive(password, salt));
    }
    private static byte[] derive(String password, byte[] salt) {
        PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, 256);
        try {
            return SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256")
                .generateSecret(spec).getEncoded();
        } catch (GeneralSecurityException e) { throw new IllegalStateException(e); }
        finally { spec.clearPassword(); }
    }
    public static boolean verify(String password, String encoded) {
        String[] parts = encoded.split(":", -1);
        if (parts.length != 2) return false;
        try {
            return MessageDigest.isEqual(Base64.getDecoder().decode(parts[1]),
                 derive(password, Base64.getDecoder().decode(parts[0])));
        } catch (IllegalArgumentException e) { return false; }
    }

    // The website always passes PARTICIPANT. ADMIN is only provisioned by the local CLI.
    public static User create(String name, String email, String password, String role) throws SQLException {
        email = email(email);
        checkPassword(password);
        if (name == null || name.isBlank() || name.length() > 100)
            throw new IllegalArgumentException("Name is required (maximum 100 characters).");
        if (!Set.of("PARTICIPANT", "ADMIN").contains(role)) throw new IllegalArgumentException("Invalid role.");
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                "INSERT INTO app_users(display_name,email,password_hash,role) VALUES(?,?,?,?)",
                Statement.RETURN_GENERATED_KEYS)) {
            stmt.setString(1, name.trim()); stmt.setString(2, email);
            stmt.setString(3, hash(password)); stmt.setString(4, role);
            stmt.executeUpdate();
            try (ResultSet rs = stmt.getGeneratedKeys()) {
                if (rs.next()) return new User(rs.getInt(1), name.trim(), email, role);
            }
        }
        throw new SQLException("User ID not returned.");
    }

    public static User login(String email, String password) throws SQLException {
        email = email(email);
        if (password == null || password.length() > 128 || password.isEmpty()) return null;
        User user = null;
        String hash = DUMMY_HASH;
        try (Connection conn = DatabaseConnection.getConnection();
             PreparedStatement stmt = conn.prepareStatement(
                 "SELECT user_id,display_name,email,password_hash,role FROM app_users WHERE email=?")) {
            stmt.setString(1,email);
            try (ResultSet rs=stmt.executeQuery()) {
                if (rs.next()) {
                    user = new User(rs.getInt("user_id"), rs.getString("display_name"),
                        rs.getString("email"),rs.getString("role"));
                    hash=rs.getString("password_hash");
                }
            }
        }
        return verify(password, hash) ? user : null;
    }

    // Basic local abuse limit; production requires stronger per-account/IP throttling.
    public static synchronized boolean allowAttempt() {
        long now = System.currentTimeMillis();
        if (now - windowStart >= 60_000) { windowStart = now; attempts = 0; }
        return ++attempts <= 30;
    }
    public static void startSession(HttpExchange ex, User user) {
        endSession(ex);
        long now = System.currentTimeMillis();
        sessions.entrySet().removeIf(entry -> entry.getValue().expires() <= now);
        if (sessions.size() >= 1000) throw new IllegalStateException("Too many local sessions.");
        byte[] bytes = new byte[32]; RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        sessions.put(token, new Session(user, now + SESSION_SECONDS * 1000L));
        ex.getResponseHeaders().set("Set-Cookie", "eventassist_session=" + token +
             "; Path=/api; HttpOnly; SameSite=Strict; Max-Age=" + SESSION_SECONDS + DeploymentSupport.cookieSecurity());
    }
    private static String token(HttpExchange ex) {
        String cookies = ex.getRequestHeaders().getFirst("Cookie");
        if (cookies != null) for (String part : cookies.split(";")) {
            String[] p = part.trim().split("=",2);
            if (p.length == 2 && p[0].equals("eventassist_session")) return p[1];
        }
        return "";
    }
    public static User current(HttpExchange ex) {
        String token=token(ex);
        Session session=sessions.get(token);
        if (session==null) return null;
        if (session.expires() <= System.currentTimeMillis()) {
            sessions.remove(token); return null;
        }
        return session.user();
    }
    public static void endSession(HttpExchange ex) {
        sessions.remove(token(ex));
        ex.getResponseHeaders().set("Set-Cookie",
            "eventassist_session=; Path=/api; HttpOnly; SameSite=Strict; Max-Age=0" + DeploymentSupport.cookieSecurity());
    }
}
