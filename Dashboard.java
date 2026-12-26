
import javax.swing.*;
import java.awt.*;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.Map;

public class Dashboard {

    public static void showDashboard(JFrame parent) {

        try {

            ArrayList<Query> queries =
                QueryDAO.getAllQueries();

            int total = queries.size();
            int resolved = 0;
            int pending = 0;
            int needsReview = 0;

            Map<String, Integer> categoryCounts =
                new LinkedHashMap<>();

            categoryCounts.put("Certificate", 0);
            categoryCounts.put("Registration", 0);
            categoryCounts.put("Payment", 0);
            categoryCounts.put("Venue", 0);
            categoryCounts.put("Schedule", 0);
            categoryCounts.put("Technical Support", 0);
            categoryCounts.put("Unclassified", 0);

            // Calculate statistics
            for (Query query : queries) {

                if ("Resolved".equals(query.getStatus())) {

                    resolved++;

                } else {

                    pending++;

                    if ("Needs Review".equals(
                            query.getReviewStatus())) {

                        needsReview++;
                    }
                }

                String category = query.getCategory();

                if (category == null) {
                    category = "Unclassified";
                }

                categoryCounts.put(
                    category,
                    categoryCounts.getOrDefault(category, 0) + 1
                );
            }

            // Dashboard window
            JDialog dashboard = new JDialog(
                parent,
                "EventAssist AI - Analytics Dashboard",
                true
            );

            dashboard.setSize(950, 550);
            dashboard.setLocationRelativeTo(parent);
            dashboard.setDefaultCloseOperation(
                JDialog.DISPOSE_ON_CLOSE
            );

            JPanel mainPanel =
                new JPanel(new BorderLayout(15, 15));

            mainPanel.setBackground(
                new Color(241, 245, 249)
            );

            mainPanel.setBorder(
                BorderFactory.createEmptyBorder(20, 20, 20, 20)
            );

            // Dashboard heading
            JLabel title = new JLabel(
                "EventAssist AI - Analytics",
                SwingConstants.CENTER
            );

            title.setFont(
                new Font("Arial", Font.BOLD, 26)
            );

            title.setForeground(
                new Color(30, 41, 59)
            );

            // Statistics cards
            JPanel statsPanel = new JPanel(
                new GridLayout(1, 4, 12, 12)
            );

            statsPanel.setOpaque(false);

            statsPanel.add(createStatCard(
                "Total Queries",
                total,
                new Color(37, 99, 235)
            ));

            statsPanel.add(createStatCard(
                "Pending",
                pending,
                new Color(217, 119, 6)
            ));

            statsPanel.add(createStatCard(
                "Resolved",
                resolved,
                new Color(22, 163, 74)
            ));

            statsPanel.add(createStatCard(
                "Needs Review",
                needsReview,
                new Color(147, 51, 234)
            ));

            // Category distribution
            JPanel chartPanel = new JPanel();

            chartPanel.setLayout(
                new BoxLayout(chartPanel, BoxLayout.Y_AXIS)
            );

            chartPanel.setBackground(Color.WHITE);

            chartPanel.setBorder(
                BorderFactory.createTitledBorder(
                    "Category-wise Query Distribution"
                )
            );

            for (Map.Entry<String, Integer> entry
                    : categoryCounts.entrySet()) {

                JPanel row = new JPanel(
                    new BorderLayout(10, 10)
                );

                row.setBackground(Color.WHITE);

                row.setBorder(
                    BorderFactory.createEmptyBorder(8, 10, 8, 10)
                );

                JLabel categoryLabel = new JLabel(
                    entry.getKey()
                );

                categoryLabel.setPreferredSize(
                    new Dimension(150, 25)
                );

                JProgressBar progressBar =
                    new JProgressBar(0, Math.max(total, 1));

                progressBar.setValue(entry.getValue());

                progressBar.setStringPainted(true);

                progressBar.setString(
                    String.valueOf(entry.getValue())
                );

                progressBar.setForeground(
                    new Color(37, 99, 235)
                );

                row.add(
                    categoryLabel,
                    BorderLayout.WEST
                );

                row.add(
                    progressBar,
                    BorderLayout.CENTER
                );

                chartPanel.add(row);
            }

            JPanel contentPanel =
                new JPanel(new BorderLayout(15, 15));

            contentPanel.setOpaque(false);

            contentPanel.add(
                statsPanel,
                BorderLayout.NORTH
            );

            contentPanel.add(
                new JScrollPane(chartPanel),
                BorderLayout.CENTER
            );

            JButton closeButton = new JButton("Close");

            closeButton.addActionListener(
                e -> dashboard.dispose()
            );

            mainPanel.add(title, BorderLayout.NORTH);

            mainPanel.add(
                contentPanel,
                BorderLayout.CENTER
            );

            mainPanel.add(
                closeButton,
                BorderLayout.SOUTH
            );

            dashboard.add(mainPanel);

            dashboard.setVisible(true);

        } catch (SQLException e) {

            JOptionPane.showMessageDialog(
                parent,
                "Unable to load dashboard: "
                + e.getMessage()
            );
        }
    }

    // Create reusable statistics card
    private static JPanel createStatCard(
            String name, int value, Color color
    ) {

        JPanel card = new JPanel(
            new GridLayout(2, 1, 5, 5)
        );

        card.setBackground(Color.WHITE);

        card.setBorder(
            BorderFactory.createCompoundBorder(
                BorderFactory.createLineBorder(
                    new Color(203, 213, 225)
                ),
                BorderFactory.createEmptyBorder(
                    15, 10, 15, 10
                )
            )
        );

        JLabel nameLabel = new JLabel(
            name, SwingConstants.CENTER
        );

        nameLabel.setFont(
            new Font("Arial", Font.PLAIN, 14)
        );

        JLabel valueLabel = new JLabel(
            String.valueOf(value),
            SwingConstants.CENTER
        );

        valueLabel.setFont(
            new Font("Arial", Font.BOLD, 32)
        );

        valueLabel.setForeground(color);

        card.add(nameLabel);
        card.add(valueLabel);

        return card;
    }
}
