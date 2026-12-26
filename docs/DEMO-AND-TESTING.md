# Demo and testing guide

Use fictional event details and participant names. Do not expose real email addresses, account passwords, SQL dumps or personal data in screenshots.

## A 3-minute demonstration

1. Sign in as organizer. Open FAQ Management and create a fictional approved, automation-enabled Certificate FAQ.
2. Sign in as a test participant and submit the exact question for the same event. Open My Queries; the answer should appear automatically if the classifier accepts the category.
3. Submit a different or ambiguous query. Open the organizer's Manual Review page and explain the confidence score, original prediction and accepted category.
4. Publish a manual response, edit it and show version history. Demonstrate participant visibility of the latest reply only.
5. Show email status in Response History and a redacted received notification if using an owned, approved test mailbox.
6. Show Analytics and explain the difference between classification accuracy, thresholded accuracy and automation coverage.

## Verification checklist

- [ ] Fresh schema setup and application startup work.
- [ ] Java compilation and React typecheck/build succeed.
- [ ] Participant cannot list or edit other participants' queries or open organizer pages through direct API requests.
- [ ] Exact approved and enabled FAQ match auto-replies.
- [ ] Unapproved, disabled, duplicate and different-event FAQ cases are handled manually.
- [ ] Low-confidence classification goes for review.
- [ ] Published response and correction create separate versions.
- [ ] Automatic, manual and corrected replies queue one email per version.
- [ ] Unapproved recipient is skipped.
- [ ] Failed notification can be retried after credentials are fixed, within the allowed attempt count.
- [ ] SMTP accepted, failed and uncertain outcomes are tracked separately.
- [ ] Repeat evaluation using the synthetic held-out data and record actual results.
- [ ] Redact demo screenshots and inspect the repository for secrets before making it public.

This checklist is for repeatable verification, not a claim that a fresh installation or production environment has been independently tested.
