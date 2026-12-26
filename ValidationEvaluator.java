
import java.nio.file.*;
import java.util.*;
import java.io.IOException;

public class ValidationEvaluator {

    public static void main(String[] args) {

        NaiveBayesClassifier model =
            new NaiveBayesClassifier();

        try {

            // Train using training data only
            model.train("dataset/train.csv");

            List<String> lines = Files.readAllLines(
                Path.of("dataset/validation.csv")
            );

            double[] thresholds = {
                0.50, 0.60, 0.70, 0.80, 0.90
            };

            System.out.println("VALIDATION RESULTS");
            System.out.println("==================");

            for (double threshold : thresholds) {

                int total = 0;
                int accepted = 0;
                int correct = 0;

                for (int i = 1; i < lines.size(); i++) {

                    if (lines.get(i).isBlank()) {
                        continue;
                    }

                    String[] parts =
                        lines.get(i).split(",", 2);

                    String actualCategory =
                        parts[0].trim();

                    String query = parts[1].trim();

                    NaiveBayesClassifier.Prediction result =
                        model.predict(query);

                    total++;

                    if (result.getConfidence() >= threshold
                            && !result.getCategory()
                                .equals("Unclassified")) {

                        accepted++;

                        if (result.getCategory()
                                .equals(actualCategory)) {

                            correct++;
                        }
                    }
                }

                double coverage = total == 0
                    ? 0 : accepted * 100.0 / total;

                System.out.printf(
                    "%nThreshold: %.0f%%%n",
                    threshold * 100
                );

                System.out.println(
                    "Automatically classified: " + accepted
                );

                System.out.println(
                    "Needs manual review: " + (total - accepted)
                );

                System.out.println(
                    "Correct automatic predictions: " + correct
                );

                System.out.printf(
                    "Coverage: %.2f%%%n", coverage
                );

                if (accepted == 0) {

                    System.out.println(
                        "Automatic prediction accuracy: N/A"
                    );

                } else {

                    System.out.printf(
                        "Automatic prediction accuracy: %.2f%%%n",
                        correct * 100.0 / accepted
                    );
                }
            }

        } catch (IOException e) {

            System.out.println(
                "Evaluation failed: " + e.getMessage()
            );
        }
    }
}
