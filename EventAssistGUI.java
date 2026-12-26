
import javax.swing.*;
import javax.swing.table.DefaultTableModel;
import java.awt.*;
import java.util.ArrayList;
import java.sql.SQLException;
import java.io.IOException;

public class EventAssistGUI {

    public static void main(String[] args) {

        SwingUtilities.invokeLater(() -> {

            // Train AI model
            NaiveBayesClassifier model =
                new NaiveBayesClassifier();

            try {

                model.train("dataset/train.csv");

                System.out.println(
                    "AI model trained successfully!"
                );

            } catch (IOException ex) {

                JOptionPane.showMessageDialog(
                    null,
                    "AI training failed: " + ex.getMessage()
                );

                return;
            }

            ArrayList<Query> queries = new ArrayList<>();

            // Main window
            JFrame frame = new JFrame("EventAssist AI");

            frame.setSize(1250, 750);
            frame.setDefaultCloseOperation(JFrame.EXIT_ON_CLOSE);
            frame.setLocationRelativeTo(null);

            JPanel panel = new JPanel(
                new BorderLayout(10, 10)
            );

            panel.setBorder(
                BorderFactory.createEmptyBorder(20, 20, 20, 20)
            );

            // Heading
            JLabel heading = new JLabel(
                "EventAssist AI",
                SwingConstants.CENTER
            );

            heading.setFont(
                new Font("Arial", Font.BOLD, 28)
            );

            // Input form
            JPanel form = new JPanel(
                new GridLayout(2, 2, 10, 10)
            );

            JTextField nameField = new JTextField();
            JTextField eventField = new JTextField();

            form.add(new JLabel("Participant Name:"));
            form.add(nameField);

            form.add(new JLabel("Event Name:"));
            form.add(eventField);

            // Description area
            JTextArea descriptionArea = new JTextArea(5, 20);

            descriptionArea.setLineWrap(true);
            descriptionArea.setWrapStyleWord(true);

            JPanel descriptionPanel =
                new JPanel(new BorderLayout(5, 5));

            descriptionPanel.add(
                new JLabel("Query Description:"),
                BorderLayout.NORTH
            );

            descriptionPanel.add(
                new JScrollPane(descriptionArea),
                BorderLayout.CENTER
            );

            JPanel inputPanel =
                new JPanel(new BorderLayout(10, 10));

            inputPanel.add(form, BorderLayout.NORTH);

            inputPanel.add(
                descriptionPanel,
                BorderLayout.CENTER
            );

            // Table columns
            String[] columns = {
                "Query ID",
                "Participant",
                "Event",
                "Description",
                "AI Prediction",
                "Confidence",
                "Final Category",
                "Assigned Team",
                "Review Status",
                "Status"
            };

            DefaultTableModel tableModel =
                new DefaultTableModel(columns, 0);

            JTable queryTable = new JTable(tableModel);

            queryTable.setRowHeight(28);

            queryTable.setDefaultEditor(Object.class, null);

            queryTable.setSelectionMode(
                ListSelectionModel.SINGLE_SELECTION
            );

            queryTable.setAutoResizeMode(
                JTable.AUTO_RESIZE_OFF
            );

            int[] widths = {
                75, 110, 130, 280, 130,
                90, 130, 180, 140, 90
            };

            for (int i = 0; i < widths.length; i++) {

                queryTable.getColumnModel()
                    .getColumn(i)
                    .setPreferredWidth(widths[i]);
            }

            JScrollPane tableScrollPane =
                new JScrollPane(queryTable);

            // Buttons
            JButton submitButton =
                new JButton("Submit & Classify");

            JButton searchButton =
                new JButton("Search Query");

            JButton reviewButton =
                new JButton("Review Category");

            JButton responseButton =
                new JButton("Suggested Response");

            JButton resolveButton =
                new JButton("Resolve Query");

            JButton refreshButton =
                new JButton("Refresh");

            JButton dashboardButton = 
                new JButton("Dashboard");

            // SUBMIT AND CLASSIFY
            submitButton.addActionListener(e -> {

                String name = nameField.getText().trim();

                String event = eventField.getText().trim();

                String description =
                    descriptionArea.getText().trim();

                if (name.isEmpty() || event.isEmpty()
                        || description.isEmpty()) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Please fill all fields."
                    );

                    return;
                }

                if (name.length() > 100
                        || event.length() > 150) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Participant or event name is too long."
                    );

                    return;
                }

                try {

                    // Predict query category
                    NaiveBayesClassifier.Prediction prediction =
                        model.predict(description);

                    // Store in MySQL
                    Query query = QueryDAO.addQuery(
                        name,
                        event,
                        description,
                        prediction
                    );

                    queries.add(query);

                    addTableRow(tableModel, query);

                    String confidence = String.format(
                        "%.2f%%",
                        prediction.getConfidence() * 100
                    );

                    String message =
                        "Query saved successfully!\n\n"
                        + "Query ID: " + query.getQueryId()
                        + "\nAI Prediction: "
                        + query.getPredictedCategory()
                        + "\nConfidence: " + confidence
                        + "\nFinal Category: "
                        + query.getCategory()
                        + "\nAssigned Team: "
                        + query.getAssignedTeam()
                        + "\nReview Status: "
                        + query.getReviewStatus();

                    JOptionPane.showMessageDialog(
                        frame,
                        message,
                        "AI Classification Result",
                        JOptionPane.INFORMATION_MESSAGE
                    );

                    nameField.setText("");
                    eventField.setText("");
                    descriptionArea.setText("");

                } catch (SQLException ex) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Database error: " + ex.getMessage()
                    );
                }
            });

            // SEARCH QUERY
            searchButton.addActionListener(e -> {

                String input = JOptionPane.showInputDialog(
                    frame,
                    "Enter Query ID:"
                );

                if (input == null) {
                    return;
                }

                boolean found = false;

                for (int i = 0; i < queries.size(); i++) {

                    if (String.valueOf(
                            queries.get(i).getQueryId()
                        ).equals(input.trim())) {

                        int row =
                            queryTable.convertRowIndexToView(i);

                        queryTable.setRowSelectionInterval(
                            row, row
                        );

                        queryTable.scrollRectToVisible(
                            queryTable.getCellRect(row, 0, true)
                        );

                        found = true;
                        break;
                    }
                }

                if (!found) {

                    queryTable.clearSelection();

                    JOptionPane.showMessageDialog(
                        frame,
                        "Query not found."
                    );
                }
            });

            // HUMAN REVIEW
            reviewButton.addActionListener(e -> {

                Query selectedQuery =
                    getSelectedQuery(queryTable, queries);

                if (selectedQuery == null) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Please select a query first."
                    );

                    return;
                }

                String[] categories = {
                    "Certificate",
                    "Registration",
                    "Payment",
                    "Venue",
                    "Schedule",
                    "Technical Support"
                };

                String selectedCategory =
                    (String) JOptionPane.showInputDialog(
                        frame,
                        "Query ID: "
                        + selectedQuery.getQueryId()
                        + "\nDescription: "
                        + selectedQuery.getDescription()
                        + "\nAI Prediction: "
                        + selectedQuery.getPredictedCategory()
                        + "\n\nSelect the correct category:",
                        "Human Review",
                        JOptionPane.QUESTION_MESSAGE,
                        null,
                        categories,
                        selectedQuery.getPredictedCategory()
                    );

                if (selectedCategory == null) {
                    return;
                }

                try {

                    boolean updated = QueryDAO.reviewQuery(
                        selectedQuery.getQueryId(),
                        selectedCategory
                    );

                    if (updated) {

                        loadQueries(
                            frame, queries, tableModel
                        );

                        JOptionPane.showMessageDialog(
                            frame,
                            "Category reviewed successfully!\n"
                            + "Final Category: "
                            + selectedCategory
                            + "\nAssigned Team: "
                            + QueryRouting.getTeam(
                                selectedCategory
                            )
                            + "\nFeedback saved for future training."
                        );

                    } else {

                        JOptionPane.showMessageDialog(
                            frame,
                            "Unable to review the query."
                        );
                    }

                } catch (SQLException ex) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Review failed: " + ex.getMessage()
                    );
                }
            });

            // VIEW SUGGESTED RESPONSE
            responseButton.addActionListener(e -> {

                Query selectedQuery =
                    getSelectedQuery(queryTable, queries);

                if (selectedQuery == null) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Please select a query first."
                    );

                    return;
                }

                if ("Needs Review".equals(
                        selectedQuery.getReviewStatus())) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Please review the category first."
                    );

                    return;
                }

                String response =
                    selectedQuery.getSuggestedResponse();

                // Support previously saved queries
                if (response == null || response.isBlank()) {

                    response = FAQService.getResponse(
                        selectedQuery.getCategory()
                    );
                }

                JTextArea responseArea = new JTextArea(
                    response, 6, 40
                );

                responseArea.setLineWrap(true);
                responseArea.setWrapStyleWord(true);
                responseArea.setEditable(false);

                JOptionPane.showMessageDialog(
                    frame,
                    new JScrollPane(responseArea),
                    "Suggested Response - Query "
                        + selectedQuery.getQueryId(),
                    JOptionPane.INFORMATION_MESSAGE
                );
            });

            // RESOLVE QUERY
            resolveButton.addActionListener(e -> {

                Query selectedQuery =
                    getSelectedQuery(queryTable, queries);

                if (selectedQuery == null) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Please select a query first."
                    );

                    return;
                }

                if ("Resolved".equals(
                        selectedQuery.getStatus())) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "This query is already resolved."
                    );

                    return;
                }

                // Review uncertain queries before resolution
                if ("Needs Review".equals(
                        selectedQuery.getReviewStatus())) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Please review the category before resolving."
                    );

                    return;
                }

                try {

                    boolean updated = QueryDAO.resolveQuery(
                        selectedQuery.getQueryId()
                    );

                    if (updated) {

                        loadQueries(
                            frame, queries, tableModel
                        );

                        JOptionPane.showMessageDialog(
                            frame,
                            "Query resolved successfully!"
                        );

                    } else {

                        JOptionPane.showMessageDialog(
                            frame,
                            "Unable to update query."
                        );
                    }

                } catch (SQLException ex) {

                    JOptionPane.showMessageDialog(
                        frame,
                        "Database error: " + ex.getMessage()
                    );
                }
            });

            // REFRESH TABLE
            refreshButton.addActionListener(e -> {

                loadQueries(frame, queries, tableModel);
            });

            dashboardButton.addActionListener(e -> {
    Dashboard.showDashboard(frame);
});

            // Split input form and table
            JSplitPane splitPane = new JSplitPane(
                JSplitPane.VERTICAL_SPLIT,
                inputPanel,
                tableScrollPane
            );

            splitPane.setDividerLocation(230);
            splitPane.setResizeWeight(0.4);

            // Button panel
            JPanel buttonPanel = new JPanel(
                new GridLayout(0, 4, 10, 10)
            );

            buttonPanel.add(submitButton);
            buttonPanel.add(searchButton);
            buttonPanel.add(reviewButton);
            buttonPanel.add(responseButton);
            buttonPanel.add(resolveButton);
            buttonPanel.add(refreshButton);
            buttonPanel.add(dashboardButton);

            // Assemble the GUI
            panel.add(heading, BorderLayout.NORTH);
            panel.add(splitPane, BorderLayout.CENTER);
            panel.add(buttonPanel, BorderLayout.SOUTH);

            frame.add(panel);
            UITheme.apply(
    frame,
    queryTable,
    submitButton,
    searchButton,
    reviewButton,
    responseButton,
    resolveButton,
    refreshButton,
    dashboardButton
);
            frame.setVisible(true);

            loadQueries(frame, queries, tableModel);
        });
    }

    // Return selected query object
    public static Query getSelectedQuery(
            JTable queryTable,
            ArrayList<Query> queries
    ) {

        int selectedRow = queryTable.getSelectedRow();

        if (selectedRow == -1) {
            return null;
        }

        int modelRow =
            queryTable.convertRowIndexToModel(selectedRow);

        return queries.get(modelRow);
    }

    // Display query in JTable
    public static void addTableRow(
            DefaultTableModel tableModel,
            Query query
    ) {

        String confidence = "N/A";

        if (query.getConfidenceScore() != null) {

            confidence = String.format(
                "%.2f%%",
                query.getConfidenceScore() * 100
            );
        }

        tableModel.addRow(new Object[]{
            query.getQueryId(),
            query.getParticipantName(),
            query.getEventName(),
            query.getDescription(),
            query.getPredictedCategory() == null
                ? "N/A" : query.getPredictedCategory(),
            confidence,
            query.getCategory(),
            query.getAssignedTeam() == null
                ? "Not Assigned" : query.getAssignedTeam(),
            query.getReviewStatus(),
            query.getStatus()
        });
    }

    // Retrieve database records
    public static void loadQueries(
            JFrame frame,
            ArrayList<Query> queries,
            DefaultTableModel tableModel
    ) {

        try {

            ArrayList<Query> savedQueries =
                QueryDAO.getAllQueries();

            queries.clear();
            queries.addAll(savedQueries);

            tableModel.setRowCount(0);

            for (Query query : queries) {

                addTableRow(tableModel, query);
            }

        } catch (SQLException ex) {

            JOptionPane.showMessageDialog(
                frame,
                "Unable to load queries: " + ex.getMessage()
            );
        }
    }
}
