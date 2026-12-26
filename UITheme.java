
import javax.swing.*;
import javax.swing.table.DefaultTableCellRenderer;
import java.awt.*;

public class UITheme {

    public static final Color BACKGROUND =
        new Color(241, 245, 249);

    public static final Color NAVY =
        new Color(15, 23, 42);

    public static final Color BLUE =
        new Color(37, 99, 235);

    public static final Color GREEN =
        new Color(22, 163, 74);

    public static final Color AMBER =
        new Color(217, 119, 6);

    public static void apply(JFrame frame,
                             JTable table,
                             JButton... buttons) {

        // Style background and form components
        styleComponents(frame.getContentPane());

        // Style table
        table.setBackground(Color.WHITE);
        table.setForeground(NAVY);

        table.setFont(
            new Font("Segoe UI", Font.PLAIN, 13)
        );

        table.setRowHeight(32);

        table.setGridColor(
            new Color(226, 232, 240)
        );

        table.setSelectionBackground(
            new Color(219, 234, 254)
        );

        table.setSelectionForeground(NAVY);

        table.setShowVerticalLines(false);

        // Style column headings
        DefaultTableCellRenderer headerRenderer =
            new DefaultTableCellRenderer();

        headerRenderer.setBackground(NAVY);
        headerRenderer.setForeground(Color.WHITE);

        headerRenderer.setFont(
            new Font("Segoe UI", Font.BOLD, 13)
        );

        headerRenderer.setHorizontalAlignment(
            SwingConstants.CENTER
        );

        headerRenderer.setOpaque(true);

        table.getTableHeader().setDefaultRenderer(
            headerRenderer
        );

        table.getTableHeader().setPreferredSize(
            new Dimension(0, 36)
        );

        // Style action buttons
        for (JButton button : buttons) {

            Color color = BLUE;

            if (button.getText().equals("Resolve Query")) {
                color = GREEN;
            }

            if (button.getText().equals("Review Category")) {
                color = AMBER;
            }

            if (button.getText().equals("Dashboard")) {
                color = NAVY;
            }

            styleButton(button, color);
        }

        frame.revalidate();
        frame.repaint();
    }

    private static void styleComponents(Container container) {

        for (Component component : container.getComponents()) {

            if (component instanceof JPanel) {

                component.setBackground(BACKGROUND);
            }

            if (component instanceof JLabel) {

                component.setForeground(NAVY);
            }

            if (component instanceof JTextField) {

                JTextField field = (JTextField) component;

                field.setBackground(Color.WHITE);

                field.setFont(
                    new Font("Segoe UI", Font.PLAIN, 14)
                );

                field.setBorder(
                    BorderFactory.createCompoundBorder(
                        BorderFactory.createLineBorder(
                            new Color(203, 213, 225)
                        ),
                        BorderFactory.createEmptyBorder(
                            6, 8, 6, 8
                        )
                    )
                );
            }

            if (component instanceof JTextArea) {

                JTextArea area = (JTextArea) component;

                area.setFont(
                    new Font("Segoe UI", Font.PLAIN, 14)
                );

                area.setMargin(new Insets(8, 8, 8, 8));
                area.setBackground(Color.WHITE);
            }

            if (component instanceof Container) {

                styleComponents((Container) component);
            }
        }
    }

    private static void styleButton(JButton button, Color color) {

    button.setBackground(color);
    button.setForeground(Color.WHITE);

    button.setFont(new Font("Segoe UI", Font.BOLD, 14));

    button.setOpaque(true);
    button.setContentAreaFilled(true);
    button.setBorderPainted(false);
    button.setFocusPainted(false);

    button.setBorder(
        BorderFactory.createEmptyBorder(12, 18, 12, 18)
    );

    button.setCursor(
        new Cursor(Cursor.HAND_CURSOR)
    );
}
}
