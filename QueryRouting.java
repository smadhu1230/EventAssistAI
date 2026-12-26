
public class QueryRouting {

    // Provisional threshold: 70%
    public static final double CONFIDENCE_THRESHOLD = 0.50;

    // Check whether human review is needed
    public static boolean needsReview(
            NaiveBayesClassifier.Prediction prediction
    ) {

        return prediction.getConfidence()
                    < CONFIDENCE_THRESHOLD
            || prediction.getCategory()
                    .equals("Unclassified");
    }

    // Assign organizing committee
    public static String getTeam(String category) {

        switch (category) {

            case "Certificate":
                return "Certificate Committee";

            case "Payment":
                return "Finance Committee";

            case "Registration":
                return "Registration Committee";

            case "Venue":
                return "Logistics Committee";

            case "Schedule":
                return "Program Committee";

            case "Technical Support":
                return "Technical Committee";

            default:
                return "Manual Review Team";
        }
    }

    public static void main(String[] args) {

        System.out.println(getTeam("Certificate"));
        System.out.println(getTeam("Payment"));
        System.out.println(getTeam("Venue"));
        System.out.println(getTeam("Unclassified"));
    }
}
