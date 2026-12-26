# EventAssist AI

**AI-assisted event query management with human review and verified FAQ automation.**

Developed by Madhumitha S.

Event organizers often receive repetitive questions about conference registration, payments, certificates, venues, schedules and technical support. EventAssist AI classifies incoming queries, routes them to the appropriate committee, suggests replies and automatically answers eligible questions from an organizer-approved, event-specific FAQ knowledge base.

This is a learning prototype built in Core Java without Spring Boot or an external AI API. Its React interface was AI-assisted; the Java classifier was implemented using word frequencies, Laplace smoothing and log-probabilities. The model does not generate free-form answers.

## Features

- Participant registration, login and personal query tracking.
- Administrator dashboard and review queue with server-side role checks.
- Multinomial Naive Bayes text classification across six categories.
- Confidence threshold and human review for uncertain predictions.
- Event-specific FAQ management with explicit approval and automation controls.
- Conservative exact-match automatic replies; conflicting approved FAQs are blocked.
- Manual responses, corrections and versioned response history.
- Background email notification queue, delivery status and limited retry.
- Query status and operational analytics.

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | React, TypeScript, Tailwind CSS, Vite |
| Backend | Java 21, JDK HttpServer, REST-style JSON endpoints |
| Database | MySQL, JDBC, prepared statements |
| ML | Multinomial Naive Bayes, basic text preprocessing |
| Mail | Jakarta Mail / Eclipse Angus, Gmail SMTP with STARTTLS |
| Version control | Git, GitHub |

## Architecture

```mermaid
flowchart TD
    P[Participant React portal] --> API[Core Java HTTP API]
    A[Organizer React portal] --> API
    API --> Auth[Session and role checks]
    Auth --> ML[Naive Bayes classifier]
    ML --> Gate{Confidence at least 50 percent?}
    Gate -- No --> Review[Human review]
    Gate -- Yes --> FAQ{Unique approved and enabled FAQ match?}
    FAQ -- No --> Manual[Organizer reply]
    FAQ -- Yes --> Auto[Automatic FAQ reply]
    Review --> Manual
    Auto --> History[MySQL reply and history]
    Manual --> History
    History --> Queue[Email notification queue]
    Queue --> SMTP[Gmail SMTP worker]
    History --> Portal[Participant query tracking]
```

The confidence gate controls classification, not whether an FAQ answer is factually correct. Automatic response requires the accepted category, normalized event name, a unique normalized question match, and explicit automation approval. This deliberate constraint prevents unsupported answers; paraphrased or unmatched queries go to an organizer.

## Model evaluation

The learning dataset contains synthetic examples, with 105 training, 15 validation and 30 held-out test queries. No real participant records were used in the supplied dataset. The 50% confidence threshold was chosen using validation examples.

Historical evaluation from the 30-query synthetic test set:

| Metric | Result |
| --- | ---: |
| Overall accuracy | 86.67% (26/30) |
| Macro F1-score | 86.57% |
| Automatic classification coverage | 53.33% (16/30) |
| Accuracy among automatically classified queries | 93.75% (15/16) |
| Confidence threshold | 50% |

These results describe **classification**, not end-to-end FAQ answer accuracy or real-world performance. The sample is small and synthetic; confidence is a model score, not calibrated real-world reliability. Human corrections are stored separately for future retraining; the running model does not learn online.

## Project layout

```text
EventAssistAI/
  *.java                 # classifier, API, DAOs, services, optional Swing UI
  dataset/               # synthetic training, validation, and test CSV files
  database/schema.sql    # clean schema, no personal data
  web-frontend/          # React interface
  docs/                  # demo and testing guide
  lib/                   # local Java dependencies (not committed)
```

## Local installation

Prerequisites: Java 21 JDK, MySQL Server, MySQL Connector/J, Node.js and npm. The developed environment uses Java 21 and Node.js 22.

1. For a fresh installation only, execute `database/schema.sql` as MySQL administrator. Create a dedicated local MySQL account called `eventassist_app` and grant SELECT, INSERT, UPDATE and DELETE on `eventassist_db.*`. Choose a private password; do not add it to Git.
2. Put MySQL Connector/J in `lib/`. Use the included `install-mail-libraries.ps1` to obtain the pinned Jakarta Mail/Activation JARs from Maven Central, or download the equivalent jars manually. No credentials are required for dependencies. Do not commit JARs.
3. Set the database password in the main project PowerShell terminal:

```powershell
$env:EVENTASSIST_DB_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Database password" -AsSecureString)).Password
javac -cp ".;lib/*" *.java
java -cp ".;lib/*" AdminSetup
```

Create a local administrator once using the console prompt (not the same password as MySQL). Participant accounts can sign up in the web UI.

4. Start the API:

```powershell
java -cp ".;lib/*" WebServer
```

5. Open a second terminal:

```powershell
cd web-frontend
npm install
npm run typecheck
npm run build
npm run dev
```

Open http://127.0.0.1:5173/. Vite proxies `/api` requests to the local Java server at port 8080.

### Optional email configuration

In the **same terminal** before starting Java, set the sender address, dedicated Gmail app password, and your consented test recipient:

```powershell
$env:EVENTASSIST_SMTP_EMAIL = Read-Host "Sender Gmail address"
$env:EVENTASSIST_SMTP_PASSWORD = [System.Net.NetworkCredential]::new("", (Read-Host "Gmail app password" -AsSecureString)).Password
$env:EVENTASSIST_MAIL_ALLOWED_RECIPIENTS = Read-Host "Approved participant test email"
```

The mail worker uses Gmail SMTP with STARTTLS and only sends to explicitly allowlisted addresses for the local demo. The notification contains the query ID and version; authenticated users read the answer in the portal. Status `Sent` means SMTP accepted the message, not guaranteed inbox delivery. No historical responses are automatically emailed.

## Demo

See [demo and testing guide](docs/DEMO-AND-TESTING.md).

## Limitations and next steps

- Local demo, not production-ready: no verified participant email, password reset, production deployment or external security audit.
- Event identity is based on text matching rather than a separate event identifier; organizers must use consistent names.
- Exact FAQ matching is intentionally conservative.
- Synthetic model metrics require external, consented, anonymized evaluation before making real-world accuracy claims.
- A production version would require HTTPS, verified email/consent, stronger abuse prevention, rate limits, monitoring, secure secret management and production mail delivery.
- The desktop Swing interface is a trusted local development tool; the web API enforces role-based access.
