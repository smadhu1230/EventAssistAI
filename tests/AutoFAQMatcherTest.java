import java.util.*;
public class AutoFAQMatcherTest {
    static AutoFAQMatcher.FAQ faq(int id, String event, String category, boolean approved, boolean enabled) {
        return new AutoFAQMatcher.FAQ(id, event, category, "When can I download my certificate?", "Demo answer", approved, enabled);
    }
    static void expect(boolean wanted, String event, String cat, String query, AutoFAQMatcher.FAQ... faqs) {
        var actual = AutoFAQMatcher.match(event, cat, query, List.of(faqs));
        if ((actual != null) != wanted) throw new AssertionError("Failed: " + event + " / " + query);
        if (wanted && (actual.faqId() != 1 || !actual.answer().equals("Demo answer"))) throw new AssertionError("Wrong FAQ");
    }
    public static void main(String[] args) {
        String event = "IEEE Conference", cat = "Certificate", question = "When can I download my certificate?";
        var good = faq(1, event, cat, true, true);
        expect(true, event, cat, question, good);
        expect(true, " ieee CONFERENCE ", cat, "WHEN  CAN I download my certificate", good);
        expect(false, "Other event", cat, question, good);
        expect(false, event, "Payment", question, good);
        expect(false, event, "Unclassified", question, good);
        expect(false, event, cat, "My certificate has the wrong name", good);
        expect(false, event, cat, question, faq(1, event, cat, false, true));
        expect(false, event, cat, question, faq(1, event, cat, true, false));
        expect(false, event, cat, question, good, faq(2, event, cat, true, false));
        expect(false, event, cat, question, good, faq(2, event, "Payment", true, true));
        expect(true, event, cat, question, good, faq(2, "Other event", cat, true, true));
        expect(false, event, cat, "", good);
        System.out.println("12 automatic FAQ matcher tests passed.");
    }
}
