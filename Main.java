
import java.util.ArrayList;
import java.util.Scanner;

public class Main {

    public static void main(String[] args) {

        Scanner sc = new Scanner(System.in);
        ArrayList<Query> queries = new ArrayList<>();

        int queryId = 101;

        System.out.println("Welcome to EventAssist AI");

        while (true) {

            System.out.println("\n===== MAIN MENU =====");
            System.out.println("1. Submit Query");
            System.out.println("2. View All Queries");
            System.out.println("3. Search Query by ID");
            System.out.println("4. Resolve Query");
            System.out.println("5. Exit");

            System.out.print("Enter your choice: ");
            String choice = sc.nextLine();

            switch (choice) {

                case "1":
                    System.out.print("Enter participant name: ");
                    String name = sc.nextLine();

                    System.out.print("Enter event name: ");
                    String event = sc.nextLine();

                    System.out.print("Enter query description: ");
                    String description = sc.nextLine();

                    Query newQuery = new Query(
                        queryId, name, event, description
                    );

                    queries.add(newQuery);
                    queryId++;

                    System.out.println("Query submitted successfully!");
                    break;

                case "2":
                    if (queries.isEmpty()) {
                        System.out.println("No queries available.");
                    } else {
                        for (Query query : queries) {
                            query.displayQuery();
                        }
                    }
                    break;

                case "3":
                    System.out.print("Enter Query ID: ");
                    Query searchResult = findQuery(
                        queries, sc.nextLine()
                    );

                    if (searchResult != null) {
                        searchResult.displayQuery();
                    } else {
                        System.out.println("Query not found.");
                    }
                    break;

                case "4":
                    System.out.print("Enter Query ID to resolve: ");
                    Query queryToResolve = findQuery(
                        queries, sc.nextLine()
                    );

                    if (queryToResolve != null) {
                        queryToResolve.resolveQuery();
                        System.out.println("Query resolved successfully!");
                    } else {
                        System.out.println("Query not found.");
                    }
                    break;

                case "5":
                    System.out.println("Thank you for using EventAssist AI!");
                    sc.close();
                    return;

                default:
                    System.out.println("Invalid choice. Please try again.");
            }
        }
    }

    public static Query findQuery(
        ArrayList<Query> queries, String input
    ) {
        for (Query query : queries) {
            if (String.valueOf(query.getQueryId()).equals(input.trim())) {
                return query;
            }
        }

        return null;
    }
}
