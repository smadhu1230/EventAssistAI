import java.io.Console;
import java.util.Arrays;
import java.sql.SQLIntegrityConstraintViolationException;

/** Run once from your own PowerShell terminal. No public admin signup. */
public class AdminSetup {
    public static void main(String[] args) throws Exception {
        Console console=System.console();
        if (console==null) {
            System.out.println("Run this in a normal PowerShell terminal, not a Java debug console.");
            return;
        }
        String name=console.readLine("Admin name: ");
        String email=console.readLine("Admin email: ");
        char[] password=console.readPassword("Choose admin password (12+ characters): ");
        if (password==null) return;
        try {
            AuthService.create(name,email,new String(password),"ADMIN");
            System.out.println("Admin account created successfully.");
        } catch (SQLIntegrityConstraintViolationException e) {
            System.out.println("Account already exists. No role or password was changed.");
        } catch (IllegalArgumentException e) {
            System.out.println(e.getMessage());
        } finally { Arrays.fill(password,'\0'); }
    }
}
