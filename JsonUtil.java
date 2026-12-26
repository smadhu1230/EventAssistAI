import java.util.*;

/** Small JSON helper for this project's string-only request objects and map/list responses. */
public class JsonUtil {
    public static String stringify(Object value) {
        if (value == null) return "null";
        if (value instanceof String s) return quote(s);
        if (value instanceof Number n) {
            if ((n instanceof Double || n instanceof Float) && !Double.isFinite(n.doubleValue()))
                throw new IllegalArgumentException("Invalid JSON number");
            return n.toString();
        }
        if (value instanceof Boolean) return value.toString();
        StringJoiner join;
        if (value instanceof Map<?, ?> map) {
            join = new StringJoiner(",", "{", "}");
            map.forEach((k, v) -> join.add(quote((String) k) + ":" + stringify(v)));
            return join.toString();
        }
        if (value instanceof Iterable<?> items) {
            join = new StringJoiner(",", "[", "]");
            for (Object item : items) join.add(stringify(item));
            return join.toString();
        }
        throw new IllegalArgumentException("Unsupported JSON value");
    }

    private static String quote(String s) {
        StringBuilder out = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '"' -> out.append("\\\"");
                case '\\' -> out.append("\\\\");
                case '\b' -> out.append("\\b");
                case '\f' -> out.append("\\f");
                case '\n' -> out.append("\\n");
                case '\r' -> out.append("\\r");
                case '\t' -> out.append("\\t");
                default -> {
                    if (c < 32) out.append(String.format("\\u%04x", (int)c));
                    else out.append(c);
                }
            }
        }
        return out.append('"').toString();
    }

    public static Map<String, String> parseStrings(String json) {
        return new Parser(json).object();
    }

    private static class Parser {
        final String s;
        int pos;
        Parser(String s) { this.s = s; }

        Map<String, String> object() {
            Map<String, String> fields = new LinkedHashMap<>();
            expect('{');
            if (!take('}')) {
                do {
                    String key = string();
                    expect(':');
                    String value = string();
                    if (fields.putIfAbsent(key, value) != null)
                        throw new IllegalArgumentException("Duplicate JSON key");
                } while (take(','));
                expect('}');
            }
            ws();
            if (pos != s.length()) fail();
            return fields;
        }

        String string() {
            expect('"');
            StringBuilder out = new StringBuilder();
            while (pos < s.length()) {
                char c = s.charAt(pos++);
                if (c == '"') return out.toString();
                if (c < 32) fail();
                if (c != '\\') { out.append(c); continue; }
                if (pos >= s.length()) fail();
                char esc = s.charAt(pos++);
                switch (esc) {
                    case '"', '\\', '/' -> out.append(esc);
                    case 'b' -> out.append('\b');
                    case 'f' -> out.append('\f');
                    case 'n' -> out.append('\n');
                    case 'r' -> out.append('\r');
                    case 't' -> out.append('\t');
                    case 'u' -> {
                        if (pos + 4 > s.length()) fail();
                        String hex = s.substring(pos, pos + 4);
                        if (!hex.matches("[0-9a-fA-F]{4}")) fail();
                        out.append((char) Integer.parseInt(hex, 16));
                        pos += 4;
                    }
                    default -> fail();
                }
            }
            fail();
            return "";
        }

        void ws() {
            while (pos < s.length() && " \t\r\n".indexOf(s.charAt(pos)) >= 0) pos++;
        }
        boolean take(char c) {
            ws();
            if (pos < s.length() && s.charAt(pos) == c) { pos++; return true; }
            return false;
        }
        void expect(char c) { if (!take(c)) fail(); }
        void fail() { throw new IllegalArgumentException("Invalid JSON at character " + pos); }
    }
}
