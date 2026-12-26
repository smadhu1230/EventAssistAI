import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DatabaseConnection {

    private static final String URL = System.getenv().getOrDefault(
            "EVENTASSIST_DB_URL",
            "jdbc:mysql://localhost:3306/eventassist_db");

    private static final String USER = System.getenv().getOrDefault(
            "EVENTASSIST_DB_USER",
            "eventassist_app");

    private static final String PASSWORD = System.getenv("EVENTASSIST_DB_PASSWORD");

    public static Connection getConnection()
            throws SQLException {

        if (PASSWORD == null || PASSWORD.isBlank()) {
            throw new SQLException(
                    "Database password is not configured.");
        }

        return DriverManager.getConnection(
                URL, USER, PASSWORD);
    }

    public static void main(String[] args) {

        try (Connection conn = getConnection()) {

            System.out.println(
                    "Database connected successfully!");

            System.out.println(
                    "Database: " + conn.getCatalog());

        } catch (SQLException e) {

            System.out.println(
                    "Database connection failed!");

            System.out.println(e.getMessage());
        }
    }
}