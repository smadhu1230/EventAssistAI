import java.sql.SQLException;
import java.util.concurrent.*;

/** Background worker keeps email delivery latency out of the web API. */
public class EmailWorker {
    public static void start() throws SQLException {
        EmailNotificationDAO.recoverInterrupted();
        ScheduledExecutorService executor = Executors.newSingleThreadScheduledExecutor(r -> {
            Thread t = new Thread(r, "eventassist-email-worker");
            t.setDaemon(true);
            return t;
        });
        executor.scheduleWithFixedDelay(() -> {
            try {
                EmailNotificationDAO.Job job = EmailNotificationDAO.next();
                if (job == null || !EmailNotificationDAO.claim(job.id())) return;
                EmailService.Result result = EmailService.send(job.recipient(), job.queryId(), job.version());
                EmailNotificationDAO.finish(job.id(), result);
            } catch (SQLException | RuntimeException e) {
                // Don't expose addresses, query content or credentials in logs.
                System.err.println("Email worker could not complete an operation.");
            }
        }, 2, DeploymentSupport.hosted() ? 10 : 3, TimeUnit.SECONDS);
        Runtime.getRuntime().addShutdownHook(new Thread(executor::shutdownNow));
        System.out.println("Email worker started. " + (DeploymentSupport.hosted() ? "Gmail API" : "SMTP") + " configuration: " +
            (EmailService.configured() ? "enabled for approved recipients" : "disabled"));
    }
}
