import jakarta.mail.*;
import jakarta.mail.internet.*;
import java.util.*;

/** Sends only to explicitly authorized demo recipients. */
public class EmailService {
    public record Result(String status, String message) {}

    private static String env(String name) {
        return Objects.toString(System.getenv(name), "").trim();
    }

    public static boolean configured() {
        if (env("EVENTASSIST_MAIL_ALLOWED_RECIPIENTS").isEmpty()) return false;
        if (DeploymentSupport.hosted()) return GmailApiService.configured();
        return !env("EVENTASSIST_SMTP_EMAIL").isEmpty()
            && !env("EVENTASSIST_SMTP_PASSWORD").isEmpty()
            && !env("EVENTASSIST_MAIL_ALLOWED_RECIPIENTS").isEmpty();
    }

    public static boolean allowed(String recipient) {
        if (recipient == null || recipient.isBlank()) return false;
        return Arrays.stream(env("EVENTASSIST_MAIL_ALLOWED_RECIPIENTS").split(","))
            .map(String::trim).anyMatch(a -> a.equalsIgnoreCase(recipient));
    }

    public static String blockedReason(String recipient) {
        if (recipient == null || recipient.isBlank()) return "No linked participant email.";
        if (!configured()) return "Email is not configured.";
        if (!allowed(recipient)) return "Recipient is not approved for email testing.";
        return null;
    }

    public static Result send(String recipient, int queryId, int version) {
        String blocked = blockedReason(recipient);
        if (blocked != null) return new Result("Skipped", blocked);
        if (DeploymentSupport.hosted()) return GmailApiService.send(recipient, queryId, version);
        Properties props = new Properties();
        props.setProperty("mail.smtp.host", "smtp.gmail.com");
        props.setProperty("mail.smtp.port", "587");
        props.setProperty("mail.smtp.auth", "true");
        props.setProperty("mail.smtp.starttls.enable", "true");
        props.setProperty("mail.smtp.starttls.required", "true");
        props.setProperty("mail.smtp.ssl.checkserveridentity", "true");
        props.setProperty("mail.smtp.connectiontimeout", "10000");
        props.setProperty("mail.smtp.timeout", "10000");
        props.setProperty("mail.smtp.writetimeout", "10000");
        String sender = env("EVENTASSIST_SMTP_EMAIL");
        Transport transport = null;
        boolean submissionStarted = false;
        try {
            Session session = Session.getInstance(props);
            MimeMessage msg = new MimeMessage(session);
            InternetAddress from = new InternetAddress(sender, true);
            InternetAddress to = new InternetAddress(recipient, true);
            from.validate(); to.validate();
            msg.setFrom(from);
            msg.setRecipient(Message.RecipientType.TO, to);
            msg.setSubject("EventAssist AI: response to query #" + queryId, "UTF-8");
            // Do not include private reply text or participant data in mail.
            msg.setText("Hello,\n\nA response (version " + version + ") to your EventAssist AI query #" +
                queryId + " is available. Sign in to EventAssist AI and open My Queries to read it.\n\n" +
                "Regards,\nEventAssist AI", "UTF-8");
            msg.saveChanges();
            transport = session.getTransport("smtp");
            transport.connect("smtp.gmail.com", 587, sender,
                env("EVENTASSIST_SMTP_PASSWORD").replaceAll("\\s+", ""));
            submissionStarted = true;
            transport.sendMessage(msg, msg.getAllRecipients());
            return new Result("Sent", null);
        } catch (AuthenticationFailedException e) {
            return new Result("Failed", "Gmail authentication failed. Check SMTP credentials.");
        } catch (MessagingException | RuntimeException e) {
            return submissionStarted
                ? new Result("Unknown", "SMTP outcome uncertain. Check Gmail Sent before taking action.")
                : new Result("Failed", "SMTP connection or message preparation failed. Check settings.");
        } finally {
            if (transport != null) {
                try { transport.close(); } catch (MessagingException ignored) {}
            }
        }
    }
}
