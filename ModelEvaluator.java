
import java.nio.file.*;
import java.util.*;
import java.io.IOException;

public class ModelEvaluator {

    private static final String[] CATEGORIES = {
        "Certificate",
        "Registration",
        "Payment",
        "Venue",
        "Schedule",
        "Technical Support"
    };

    public static int getCategoryIndex(String category) {

        for (int i = 0; i < CATEGORIES.length; i++) {

            if (CATEGORIES[i].equals(category)) {
                return i;
            }
        }

        return -1;
    }

    public static void main(String[] args) {

        NaiveBayesClassifier model =
            new NaiveBayesClassifier();

        try {

            // Train only on the training dataset
            model.train("dataset/train.csv");

            List<String> lines = Files.readAllLines(
                Path.of("dataset/test.csv")
            );

            // Extra column represents Unclassified
            int[][] confusionMatrix =
                new int[CATEGORIES.length][CATEGORIES.length + 1];

            int total = 0;
            int correct = 0;
            int accepted = 0;
            int acceptedCorrect = 0;

            // Evaluate each unseen query
            for (int i = 1; i < lines.size(); i++) {

                if (lines.get(i).isBlank()) {
                    continue;
                }

                String[] parts =
                    lines.get(i).split(",", 2);

                if (parts.length != 2) {
                    throw new IOException(
                        "Invalid test data at line " + (i + 1)
                    );
                }

                String actualCategory = parts[0].trim();
                String query = parts[1].trim();

                NaiveBayesClassifier.Prediction result =
                    model.predict(query);

                String predictedCategory =
                    result.getCategory();

                int actualIndex =
                    getCategoryIndex(actualCategory);

                int predictedIndex =
                    getCategoryIndex(predictedCategory);

                if (actualIndex == -1) {
                    throw new IOException(
                        "Invalid actual category: "
                        + actualCategory
                    );
                }

                if (predictedIndex == -1) {
                    predictedIndex = CATEGORIES.length;
                }

                confusionMatrix[actualIndex][predictedIndex]++;

                total++;

                boolean isCorrect =
                    actualCategory.equals(predictedCategory);

                if (isCorrect) {
                    correct++;
                }

                if (!QueryRouting.needsReview(result)) {

                    accepted++;

                    if (isCorrect) {
                        acceptedCorrect++;
                    }
                }

                System.out.println(
                    "Query: " + query
                );

                System.out.println(
                    "Actual: " + actualCategory
                );

                System.out.println(
                    "Predicted: " + predictedCategory
                );

                System.out.println(
                    "Correct: " + isCorrect
                );

                System.out.println("------------------------");
            }

            if (total == 0) {
                throw new IOException("Test dataset is empty.");
            }

            // Overall results
            System.out.println("\n===== MODEL EVALUATION =====");

            System.out.println(
                "Total test queries: " + total
            );

            System.out.println(
                "Correct predictions: " + correct
            );

            System.out.printf(
                "Overall Accuracy: %.2f%%%n",
                correct * 100.0 / total
            );

            System.out.printf(
                "Confidence Threshold: %.0f%%%n",
                QueryRouting.CONFIDENCE_THRESHOLD * 100
            );

            System.out.println(
                "Automatically classified: " + accepted
            );

            System.out.println(
                "Manual review required: " + (total - accepted)
            );

            System.out.printf(
                "Automation Coverage: %.2f%%%n",
                accepted * 100.0 / total
            );

            if (accepted > 0) {

                System.out.printf(
                    "Automatic Prediction Accuracy: %.2f%%%n",
                    acceptedCorrect * 100.0 / accepted
                );

            } else {

                System.out.println(
                    "Automatic Prediction Accuracy: N/A"
                );
            }

            // Category-wise metrics
            System.out.println("\n===== CATEGORY METRICS =====");

            System.out.printf(
                "%-20s %12s %12s %12s%n",
                "Category", "Precision", "Recall", "F1-Score"
            );

            double macroF1 = 0;

            for (int i = 0; i < CATEGORIES.length; i++) {

                int truePositive =
                    confusionMatrix[i][i];

                int falsePositive = 0;
                int falseNegative = 0;

                // Calculate false positives
                for (int j = 0; j < CATEGORIES.length; j++) {

                    if (j != i) {
                        falsePositive += confusionMatrix[j][i];
                    }
                }

                // Calculate false negatives
                for (int j = 0; j < confusionMatrix[i].length; j++) {

                    if (j != i) {
                        falseNegative += confusionMatrix[i][j];
                    }
                }

                double precision =
                    truePositive + falsePositive == 0
                    ? 0
                    : (double) truePositive
                        / (truePositive + falsePositive);

                double recall =
                    truePositive + falseNegative == 0
                    ? 0
                    : (double) truePositive
                        / (truePositive + falseNegative);

                double f1Score =
                    precision + recall == 0
                    ? 0
                    : 2 * precision * recall
                        / (precision + recall);

                macroF1 += f1Score;

                System.out.printf(
                    "%-20s %11.2f%% %11.2f%% %11.2f%%%n",
                    CATEGORIES[i],
                    precision * 100,
                    recall * 100,
                    f1Score * 100
                );
            }

            System.out.printf(
                "%nMacro F1-Score: %.2f%%%n",
                macroF1 * 100 / CATEGORIES.length
            );

            // Display confusion matrix
            System.out.println("\n===== CONFUSION MATRIX =====");

            System.out.println(
                "Rows = Actual | Columns = Predicted"
            );

            System.out.printf(
                "%-20s %5s %5s %5s %5s %5s %5s %5s%n",
                "Category",
                "CERT", "REG", "PAY",
                "VEN", "SCH", "TECH", "UNCL"
            );

            for (int i = 0; i < CATEGORIES.length; i++) {

                System.out.printf(
                    "%-20s", CATEGORIES[i]
                );

                for (int j = 0; j < confusionMatrix[i].length; j++) {

                    System.out.printf(
                        " %5d", confusionMatrix[i][j]
                    );
                }

                System.out.println();
            }

        } catch (IOException e) {

            System.out.println(
                "Evaluation failed: " + e.getMessage()
            );
        }
    }
}
