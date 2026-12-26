
public class Query {

    private int queryId;
    private String participantName;
    private String eventName;
    private String description;
    private String category;
    private String status;

    // New AI-related fields
    private String predictedCategory;
    private Double confidenceScore;
    private String assignedTeam;
    private String reviewStatus;
    private String suggestedResponse;

    // Original constructor
    public Query(int queryId, String participantName,
                 String eventName, String description) {

        this(queryId, participantName, eventName,
             description, "Unclassified", "Pending");
    }

    // Constructor for basic queries
    public Query(int queryId, String participantName,
                 String eventName, String description,
                 String category, String status) {

        this(queryId, participantName, eventName,
             description, category, status,
             null, null, null, "Needs Review", null);
    }

    // Constructor with AI information
    public Query(int queryId, String participantName,
                 String eventName, String description,
                 String category, String status,
                 String predictedCategory,
                 Double confidenceScore,
                 String assignedTeam,
                 String reviewStatus,
                 String suggestedResponse) {

        this.queryId = queryId;
        this.participantName = participantName;
        this.eventName = eventName;
        this.description = description;
        this.category = category;
        this.status = status;
        this.predictedCategory = predictedCategory;
        this.confidenceScore = confidenceScore;
        this.assignedTeam = assignedTeam;
        this.reviewStatus = reviewStatus;
        this.suggestedResponse = suggestedResponse;
    }

    public int getQueryId() {
        return queryId;
    }

    public String getParticipantName() {
        return participantName;
    }

    public String getEventName() {
        return eventName;
    }

    public String getDescription() {
        return description;
    }

    public String getCategory() {
        return category;
    }

    public String getStatus() {
        return status;
    }

    public String getPredictedCategory() {
        return predictedCategory;
    }

    public Double getConfidenceScore() {
        return confidenceScore;
    }

    public String getAssignedTeam() {
        return assignedTeam;
    }

    public String getReviewStatus() {
        return reviewStatus;
    }

    public String getSuggestedResponse() {
        return suggestedResponse;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public void resolveQuery() {
        this.status = "Resolved";
    }

    public void displayQuery() {

        System.out.println("Query ID: " + queryId);
        System.out.println("Participant: " + participantName);
        System.out.println("Event: " + eventName);
        System.out.println("Description: " + description);

        System.out.println(
            "Predicted Category: " + predictedCategory
        );

        System.out.println("Final Category: " + category);

        if (confidenceScore != null) {

            System.out.printf(
                "Confidence: %.2f%%%n",
                confidenceScore * 100
            );

        } else {

            System.out.println("Confidence: Not available");
        }

        System.out.println("Assigned Team: " + assignedTeam);
        System.out.println("Review Status: " + reviewStatus);
        System.out.println("Status: " + status);
        System.out.println("-----------------------------");
    }
}
