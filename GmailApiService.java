import java.io.IOException;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Base64;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

/** Hosted Gmail send-only integration. No SMTP, no inbox access, no secret logging. */
public final class GmailApiService {
    private static final URI TOKEN_URL = URI.create("https://oauth2.googleapis.com/token");
    private static final URI SEND_URL = URI.create("https://gmail.googleapis.com/gmail/v1/users/me/messages/send");
    private static final HttpClient CLIENT = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(10)).followRedirects(HttpClient.Redirect.NEVER).build();
    private static final Pattern MAILBOX = Pattern.compile(
        "[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(?:\\.[A-Za-z0-9-]+)+");
    private static final Pattern TOKEN = Pattern.compile(
        "\"access_token\"\\s*:\\s*\"([A-Za-z0-9._~+/=-]+)\"");
    private GmailApiService() {}

    private static String env(String name) {
        return Objects.toString(System.getenv(name), "").trim();
    }
    public static boolean configured() {
        return validMailbox(env("EVENTASSIST_GMAIL_SENDER"))
            && !env("EVENTASSIST_GMAIL_CLIENT_ID").isEmpty()
            && !env("EVENTASSIST_GMAIL_CLIENT_SECRET").isEmpty()
            && !env("EVENTASSIST_GMAIL_REFRESH_TOKEN").isEmpty();
    }
    static boolean validMailbox(String value) {
        return value != null && value.length() <= 254 && MAILBOX.matcher(value).matches();
    }
    private static String encode(String s) {
        return URLEncoder.encode(s, StandardCharsets.UTF_8);
    }

    record Reply(int status, String body) {}
    @FunctionalInterface
    interface Exchange {
        Reply send(HttpRequest request) throws IOException, InterruptedException;
    }

    public static EmailService.Result send(String recipient, int queryId, int version) {
        // Enforce the allowlist even if called directly.
        if (!configured() || !EmailService.allowed(recipient))
            return new EmailService.Result("Skipped", "Gmail API not configured or recipient not approved.");
        return sendUsing(recipient, queryId, version, env("EVENTASSIST_GMAIL_SENDER"),
            env("EVENTASSIST_GMAIL_CLIENT_ID"), env("EVENTASSIST_GMAIL_CLIENT_SECRET"),
            env("EVENTASSIST_GMAIL_REFRESH_TOKEN"), request -> {
                HttpResponse<String> response = CLIENT.send(request,
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
                return new Reply(response.statusCode(), response.body());
            });
    }

    // Test seam; all production calls use the fixed HTTPS URLs above.
    static EmailService.Result sendUsing(String recipient, int queryId, int version,
            String sender, String clientId, String secret, String refresh, Exchange http) {
        if (!validMailbox(recipient) || !validMailbox(sender))
            return new EmailService.Result("Failed", "Invalid sender or recipient address.");
        boolean submissionStarted = false;
        try {
            String form = "grant_type=refresh_token&client_id=" + encode(clientId)
                + "&client_secret=" + encode(secret) + "&refresh_token=" + encode(refresh);
            HttpRequest tokenRequest = HttpRequest.newBuilder(TOKEN_URL)
                .timeout(Duration.ofSeconds(15))
                .header("Content-Type", "application/x-www-form-urlencoded")
                .header("Accept", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(form)).build();
            Reply token = http.send(tokenRequest);
            if (token.status() != 200)
                return new EmailService.Result("Failed", token.status() == 400 || token.status() == 401
                    ? "Gmail OAuth authorization failed. Check credentials or renew the refresh token."
                    : "Gmail OAuth token request failed (HTTP " + token.status() + ").");
            var matcher = TOKEN.matcher(token.body());
            if (!matcher.find())
                return new EmailService.Result("Failed", "Gmail OAuth response did not contain an access token.");
            String accessToken = matcher.group(1);
            String message = "From: " + sender + "\r\nTo: " + recipient
                + "\r\nSubject: EventAssist AI: response to query #" + queryId
                + "\r\nMIME-Version: 1.0\r\nContent-Type: text/plain; charset=UTF-8"
                + "\r\nContent-Transfer-Encoding: 7bit\r\n\r\n"
                + "Hello,\r\n\r\nA response (version " + version
                + ") to your EventAssist AI query #" + queryId
                + " is available. Sign in to EventAssist AI and open My Queries to read it.\r\n\r\n"
                + "Regards,\r\nEventAssist AI\r\n";
            String raw = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(message.getBytes(StandardCharsets.UTF_8));
            HttpRequest sendRequest = HttpRequest.newBuilder(SEND_URL)
                .timeout(Duration.ofSeconds(20))
                .header("Authorization", "Bearer " + accessToken)
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(JsonUtil.stringify(Map.of("raw", raw)))).build();
            submissionStarted = true;
            Reply response = http.send(sendRequest);
            if (response.status() >= 200 && response.status() < 300)
                return new EmailService.Result("Sent", null); // Accepted by Gmail, not proof of inbox delivery.
            if (response.status() == 400 || response.status() == 401 || response.status() == 403
                    || response.status() == 404 || response.status() == 429)
                return new EmailService.Result("Failed", "Gmail API rejected the message (HTTP "
                    + response.status() + "). Check authorization, sender, or sending limits.");
            return uncertain();
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            return submissionStarted ? uncertain() : beforeSendFailure();
        } catch (IOException | RuntimeException e) {
            return submissionStarted ? uncertain() : beforeSendFailure();
        }
    }
    private static EmailService.Result uncertain() {
        return new EmailService.Result("Unknown", "Gmail API outcome uncertain. Check Gmail Sent before taking action.");
    }
    private static EmailService.Result beforeSendFailure() {
        return new EmailService.Result("Failed", "Gmail OAuth connection or message preparation failed.");
    }
}
