import java.sql.*;
import java.util.*;
import java.util.function.LongSupplier;

/** Small single-instance portfolio demo limits; not a production WAF. */
public final class PublicDemoLimits {
    static final Object WRITE_LOCK = new Object();
    private static final long MINUTE = 60_000L;
    private static final Window API = new Window(300, MINUTE, 1, System::currentTimeMillis);
    private static final Window ACCOUNT = new Window(5, 5 * MINUTE, 4096, System::currentTimeMillis);
    private static final Window REGISTER = new Window(5, MINUTE, 1, System::currentTimeMillis);
    private static final Window QUERIES = new Window(3, MINUTE, 2048, System::currentTimeMillis);
    private PublicDemoLimits() {}

    static boolean allowRequest() { return API.allow("all"); }
    static boolean allowAccountAttempt(String email) { return ACCOUNT.allow(email); }
    static boolean allowRegistration() { return REGISTER.allow("all"); }
    static boolean allowQuery(int userId) { return QUERIES.allow(Integer.toString(userId)); }

    // Counts persist through server restarts. Existing demo data is included.
    static boolean registrationCapacity() throws SQLException {
        try (Connection c = DatabaseConnection.getConnection();
             PreparedStatement s = c.prepareStatement(
                 "SELECT COUNT(*), COALESCE(SUM(created_at >= CURRENT_TIMESTAMP - INTERVAL 1 DAY),0) FROM app_users WHERE role='PARTICIPANT'");
             ResultSet rs = s.executeQuery()) {
            return rs.next() && rs.getLong(1) < 200 && rs.getLong(2) < 25;
        }
    }
    static boolean queryCapacity(int ownerId) throws SQLException {
        try (Connection c = DatabaseConnection.getConnection();
             PreparedStatement s = c.prepareStatement(
                 "SELECT COUNT(*), COALESCE(SUM(created_at >= CURRENT_TIMESTAMP - INTERVAL 1 DAY),0), " +
                 "COALESCE(SUM(owner_user_id=? AND created_at >= CURRENT_TIMESTAMP - INTERVAL 1 DAY),0) FROM queries")) {
            s.setInt(1, ownerId);
            try (ResultSet rs = s.executeQuery()) {
                return rs.next() && rs.getLong(1) < 1500 && rs.getLong(2) < 100 && rs.getLong(3) < 10;
            }
        }
    }

    /** Fixed-window in-memory throttle; capped keys and expired-entry cleanup. */
    static final class Window {
        private record Counter(long expires, int used) {}
        private final Map<String,Counter> counts = new HashMap<>();
        private final int limit, maxKeys;
        private final long duration;
        private final LongSupplier now;
        Window(int limit, long duration, int maxKeys, LongSupplier now) {
            this.limit=limit; this.duration=duration; this.maxKeys=maxKeys; this.now=now;
        }
        synchronized boolean allow(String key) {
            long t=now.getAsLong();
            Counter old=counts.get(key);
            if (old != null && old.expires() <= t) {
                counts.remove(key);
                old=null;
            }
            if (old == null) {
                if (counts.size() >= maxKeys) {
                    counts.entrySet().removeIf(e -> e.getValue().expires() <= t);
                    if (counts.size() >= maxKeys) return false;
                }
                counts.put(key, new Counter(t+duration,1));
                return true;
            }
            if (old.used() >= limit) return false;
            counts.put(key,new Counter(old.expires(),old.used()+1));
            return true;
        }
    }
}
