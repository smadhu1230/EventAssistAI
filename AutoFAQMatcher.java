import java.util.*;

/** Conservative exact-match FAQ retrieval; not a generative AI model. */
public class AutoFAQMatcher {
    public record FAQ(int id, String event, String category, String question,
                      String answer, boolean approved, boolean autoEnabled) {}
    public record Match(int faqId, String answer) {}

    private static String normalize(String text) {
        return text == null ? "" : text.strip().toLowerCase(Locale.ROOT)
            .replaceAll("\\s+", " ");
    }

    private static String normalizeQuestion(String text) {
        // Ignore optional trailing question marks, not internal punctuation.
        return normalize(text).replaceFirst("[?]+$", "").strip();
    }

    public static Match match(String event, String category, String question,
                              List<FAQ> faqs) {
        String q = normalizeQuestion(question);
        String e = normalize(event);
        if (q.isEmpty() || e.isEmpty() || category == null ||
            category.equals("Unclassified")) return null;
        FAQ candidate = null;
        for (FAQ faq : faqs) {
            if (!faq.approved() || !normalize(faq.event()).equals(e)
                    || !normalizeQuestion(faq.question()).equals(q)) continue;
            // Refuse ambiguity, even if only one of two approved FAQs is
            // enabled for automation or the duplicates have different categories.
            if (candidate != null) return null;
            candidate = faq;
        }
        if (candidate == null || !candidate.autoEnabled()
                || !category.equals(candidate.category())
                || candidate.answer() == null || candidate.answer().isBlank()) return null;
        return new Match(candidate.id(), candidate.answer());
    }
}
