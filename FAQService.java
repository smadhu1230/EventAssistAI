/** Predefined response suggestions, not generated emails or verified outcomes. */
public class FAQService {
    public static String getResponse(String category) {
        if (category == null) category = "Unclassified";
        return switch (category) {
            case "Certificate" ->
                "Your certificate-related query has been assigned to the Certificate Committee. "
                + "The committee can check your request using the available registration details.";
            case "Registration" ->
                "Your registration-related query has been assigned to the registration team. "
                + "The team can check your registration details and advise on the next steps.";
            case "Payment" ->
                "Your payment-related query has been assigned to the finance team. "
                + "The team can review the payment issue and advise on the next steps. "
                + "Do not share passwords, PINs or full card details.";
            case "Venue" ->
                "Your venue-related query has been assigned to the logistics team. "
                + "The team can confirm the location and provide directions.";
            case "Schedule" ->
                "Your schedule-related query has been assigned to the event program team. "
                + "The team can confirm the official timing.";
            case "Technical Support" ->
                "Your technical query has been assigned to the technical support team. "
                + "The team can investigate the reported issue and suggest next steps.";
            default ->
                "Your query needs manual review. An organizer can confirm the correct category before suggesting a response.";
        };
    }
}
