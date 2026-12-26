
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;

public class DatabaseConnection {

    private static final String URL =
        "jdbc:mysql://localhost:3306/eventassist_db";

    private static final String USER =
        "eventassist_app";

    public static Connection getConnection()
            throws SQLException {

        String password =
            System.getenv("EVENTASSIST_DB_PASSWORD");

        if (password == null || password.isEmpty()) {
            throw new SQLException(
                "Database password is not configured."
            );
        }

        return DriverManager.getConnection(
            URL, USER, password
        );
    }

    public static void main(String[] args) {

        try (Connection connection = getConnection()) {

            System.out.println(
                "Database connected successfully!"
            );

        } catch (SQLException e) {

            System.out.println(
                "Database connection failed!"
            );

            System.out.println(e.getMessage());
        }
    }
}
