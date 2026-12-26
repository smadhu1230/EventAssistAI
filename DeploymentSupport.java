import com.sun.net.httpserver.*;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.security.MessageDigest;
import java.util.*;

/** Hosting settings and static frontend delivery. Local Vite workflow is unchanged. */
public final class DeploymentSupport {
    private static final boolean HOSTED = "true".equalsIgnoreCase(System.getenv("EVENTASSIST_HOSTED"));
    private static final boolean PUBLIC_DEMO = HOSTED && "true".equalsIgnoreCase(System.getenv("EVENTASSIST_PUBLIC_DEMO"));
    private static final Path DIST = Path.of("web-frontend", "dist").toAbsolutePath().normalize();
    private static String origin;
    private static byte[] demoCredential;

    private DeploymentSupport() {}
    public static boolean hosted() { return HOSTED; }
    public static boolean publicDemo() { return PUBLIC_DEMO; }
    public static String cookieSecurity() { return HOSTED ? "; Secure" : ""; }

    public static void configure() {
        if (!HOSTED) return;
        origin = required("RENDER_EXTERNAL_URL");
        URI uri = URI.create(origin);
        if (!"https".equals(uri.getScheme()) || uri.getHost() == null
                || uri.getRawUserInfo() != null || !uri.getRawPath().isEmpty()
                || uri.getRawQuery() != null || uri.getRawFragment() != null)
            throw new IllegalStateException("RENDER_EXTERNAL_URL must be an HTTPS origin without a trailing slash.");
        if (!PUBLIC_DEMO) {
            String password = required("EVENTASSIST_DEMO_PASSWORD");
            if (password.length() < 20 || password.length() > 128 || !password.matches("[!-~]+"))
                throw new IllegalStateException("Use a random ASCII demo password of 20–128 characters without spaces.");
            demoCredential = ("demo:" + password).getBytes(StandardCharsets.UTF_8);
        }
        String url = required("EVENTASSIST_DB_URL");
        if (!url.startsWith("jdbc:mysql://") || !url.contains("sslMode=VERIFY_IDENTITY"))
            throw new IllegalStateException("Hosted database requires a verified TLS JDBC URL.");
        required("EVENTASSIST_DB_USER");
        required("EVENTASSIST_DB_PASSWORD");
        if (!Files.isRegularFile(DIST.resolve("index.html")))
            throw new IllegalStateException("Frontend build is missing.");
    }

    private static String required(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank())
            throw new IllegalStateException("Missing environment setting: " + name);
        return value;
    }

    public static InetSocketAddress address() {
        if (!HOSTED) return new InetSocketAddress("127.0.0.1", 8080);
        int port = Integer.parseInt(System.getenv().getOrDefault("PORT", "10000"));
        return new InetSocketAddress("0.0.0.0", port);
    }

    public static boolean allowedOrigin(String value) {
        return HOSTED ? Objects.equals(origin, value)
            : Set.of("http://127.0.0.1:5173", "http://localhost:5173").contains(value);
    }

    public static void protect(HttpContext context) {
        if (!HOSTED) return;
        context.getFilters().add(new Filter() {
            @Override public String description() { return "Hosted security headers and optional demonstration access"; }
            @Override public void doFilter(HttpExchange ex, Chain chain) throws IOException {
                ex.getResponseHeaders().set("Cache-Control", "no-store");
                ex.getResponseHeaders().set("X-Content-Type-Options", "nosniff");
                ex.getResponseHeaders().set("Referrer-Policy", "no-referrer");
                ex.getResponseHeaders().set("X-Frame-Options", "DENY");
                if (!PUBLIC_DEMO && !authorized(ex.getRequestHeaders().getFirst("Authorization"))) {
                    ex.getResponseHeaders().set("WWW-Authenticate", "Basic realm=\"EventAssist AI demo\", charset=\"UTF-8\"");
                    ex.sendResponseHeaders(401, -1);
                    ex.close();
                    return;
                }
                chain.doFilter(ex);
            }
        });
    }

    private static boolean authorized(String header) {
        if (header == null || !header.regionMatches(true, 0, "Basic ", 0, 6)) return false;
        try {
            byte[] candidate = Base64.getDecoder().decode(header.substring(6));
            return MessageDigest.isEqual(demoCredential, candidate);
        } catch (IllegalArgumentException e) { return false; }
    }

    public static void health(HttpExchange ex) throws IOException {
        try {
            if (!"/healthz".equals(ex.getRequestURI().getPath())) {
                ex.sendResponseHeaders(404, -1); return;
            }
            if (!"GET".equals(ex.getRequestMethod())) {
                ex.sendResponseHeaders(405, -1); return;
            }
            ex.sendResponseHeaders(200, -1);
        } finally { ex.close(); }
    }

    public static void frontend(HttpExchange ex) throws IOException {
        try {
            if (!Set.of("GET", "HEAD").contains(ex.getRequestMethod())) {
                ex.sendResponseHeaders(405, -1); return;
            }
            String path = ex.getRequestURI().getPath();
            Path file;
            try {
                file = DIST.resolve(path.equals("/") ? "index.html" : path.substring(1)).normalize();
            } catch (InvalidPathException e) {
                ex.sendResponseHeaders(400, -1); return;
            }
            if (!file.startsWith(DIST) || !Files.isRegularFile(file)) {
                ex.sendResponseHeaders(404, -1); return;
            }
            // The Docker image contains only trusted build output.
            String name = file.getFileName().toString().toLowerCase(Locale.ROOT);
            String type = name.endsWith(".html") ? "text/html; charset=utf-8"
                : name.endsWith(".js") ? "text/javascript; charset=utf-8"
                : name.endsWith(".css") ? "text/css; charset=utf-8"
                : name.endsWith(".svg") ? "image/svg+xml"
                : name.endsWith(".png") ? "image/png"
                : name.endsWith(".ico") ? "image/x-icon" : "application/octet-stream";
            ex.getResponseHeaders().set("Content-Type", type);
            if ("HEAD".equals(ex.getRequestMethod())) {
                ex.getResponseHeaders().set("Content-Length", Long.toString(Files.size(file)));
                ex.sendResponseHeaders(200, -1); return;
            }
            ex.sendResponseHeaders(200, Files.size(file));
            try (OutputStream out = ex.getResponseBody()) { Files.copy(file, out); }
        } finally { ex.close(); }
    }
}
