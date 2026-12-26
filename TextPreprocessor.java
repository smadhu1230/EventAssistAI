
import java.util.Arrays;
import java.util.Locale;

public class TextPreprocessor {

    public static String[] tokenize(String text) {

        // Convert text to lowercase
        text = text.toLowerCase(Locale.ROOT);

        // Replace punctuation and special characters
        text = text.replaceAll("[^a-z0-9\\s]", " ");

        // Remove extra spaces from beginning and end
        text = text.trim();

        // Handle empty input
        if (text.isEmpty()) {
            return new String[0];
        }

        // Split sentence into individual words
        return text.split("\\s+");
    }

    public static void main(String[] args) {

        String query = "My PAYMENT failed!!! What should I do?";

        String[] words = tokenize(query);

        System.out.println("Original Query: " + query);

        System.out.println(
            "Processed Words: " + Arrays.toString(words)
        );
    }
}
