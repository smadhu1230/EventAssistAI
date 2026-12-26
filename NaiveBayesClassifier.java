
import java.util.*;
import java.nio.file.*;
import java.io.IOException;

public class NaiveBayesClassifier {

    // Number of training queries in each category
    private Map<String, Integer> categoryCounts =
        new LinkedHashMap<>();

    // Word frequencies in each category
    private Map<String, Map<String, Integer>> wordCounts =
        new HashMap<>();

    // Total number of words in each category
    private Map<String, Integer> totalWords =
        new HashMap<>();

    // Unique words learned during training
    private Set<String> vocabulary = new HashSet<>();

    private int totalQueries = 0;

    // Train the model
    public void train(String filePath) throws IOException {

        categoryCounts.clear();
        wordCounts.clear();
        totalWords.clear();
        vocabulary.clear();
        totalQueries = 0;

        List<String> lines =
            Files.readAllLines(Path.of(filePath));

        // Start from 1 to skip the CSV header
        for (int i = 1; i < lines.size(); i++) {

            String line = lines.get(i).trim();

            if (line.isEmpty()) {
                continue;
            }

            String[] parts = line.split(",", 2);

            if (parts.length != 2) {
                throw new IOException(
                    "Invalid training data at line " + (i + 1)
                );
            }

            String category = parts[0].trim();
            String text = parts[1].trim();

            String[] words =
                TextPreprocessor.tokenize(text);

            if (category.isEmpty() || words.length == 0) {
                continue;
            }

            categoryCounts.put(
                category,
                categoryCounts.getOrDefault(category, 0) + 1
            );

            totalQueries++;

            wordCounts.putIfAbsent(
                category, new HashMap<>()
            );

            totalWords.putIfAbsent(category, 0);

            Map<String, Integer> frequencies =
                wordCounts.get(category);

            for (String word : words) {

                vocabulary.add(word);

                frequencies.put(
                    word,
                    frequencies.getOrDefault(word, 0) + 1
                );

                totalWords.put(
                    category,
                    totalWords.get(category) + 1
                );
            }
        }

        if (totalQueries == 0) {
            throw new IOException("Training dataset is empty.");
        }
    }

    // Prediction result
    public static class Prediction {

        private final String category;
        private final double confidence;

        public Prediction(
                String category, double confidence
        ) {
            this.category = category;
            this.confidence = confidence;
        }

        public String getCategory() {
            return category;
        }

        public double getConfidence() {
            return confidence;
        }
    }

    // Predict category for a new query
    public Prediction predict(String text) {

        if (totalQueries == 0) {
            throw new IllegalStateException(
                "Train the model first."
            );
        }

        String[] words =
            TextPreprocessor.tokenize(text);

        int knownWords = 0;

        for (String word : words) {
            if (vocabulary.contains(word)) {
                knownWords++;
            }
        }

        // No recognizable training words
        if (knownWords == 0) {
            return new Prediction("Unclassified", 0);
        }

        String bestCategory = "";

        double bestScore = Double.NEGATIVE_INFINITY;

        Map<String, Double> scores =
            new LinkedHashMap<>();

        for (String category : categoryCounts.keySet()) {

            // Calculate category prior probability
            double prior =
                (double) categoryCounts.get(category)
                / totalQueries;

            double score = Math.log(prior);

            Map<String, Integer> frequencies =
                wordCounts.get(category);

            for (String word : words) {

                // Ignore words never seen during training
                if (!vocabulary.contains(word)) {
                    continue;
                }

                int count =
                    frequencies.getOrDefault(word, 0);

                // Apply Laplace smoothing
                double probability =
                    (count + 1.0)
                    / (totalWords.get(category)
                    + vocabulary.size());

                score += Math.log(probability);
            }

            scores.put(category, score);

            if (score > bestScore) {
                bestScore = score;
                bestCategory = category;
            }
        }

        // Normalize scores into a probability estimate
        double sum = 0;

        for (double score : scores.values()) {
            sum += Math.exp(score - bestScore);
        }

        double confidence = 1.0 / sum;

        return new Prediction(
            bestCategory, confidence
        );
    }

    // Test the classifier
    
public static void main(String[] args) {

    NaiveBayesClassifier model =
        new NaiveBayesClassifier();

    try {

        model.train("dataset/train.csv");

        System.out.println("AI model trained successfully!");

        System.out.println(
            "Training queries: " + model.totalQueries
        );

        System.out.println(
            "Categories: " + model.categoryCounts.keySet()
        );

        Scanner sc = new Scanner(System.in);

        while (true) {

            System.out.print(
                "\nEnter a participant query (or exit): "
            );

            String input = sc.nextLine();

            if (input.equalsIgnoreCase("exit")) {
                break;
            }

            Prediction result = model.predict(input);

            System.out.println(
                "Predicted Category: "
                + result.getCategory()
            );

            System.out.printf(
                "Model Confidence: %.2f%%%n",
                result.getConfidence() * 100
            );
        }

        sc.close();

    } catch (IOException e) {

        System.out.println(
            "Training error: " + e.getMessage()
        );
    }
}

}
