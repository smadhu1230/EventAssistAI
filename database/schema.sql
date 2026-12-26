-- Fresh installation schema ONLY. Run as MySQL administrator on an empty
-- eventassist_db. Existing installations should not rerun migrations.
-- Contains no accounts, secrets, participant records or real event data.
CREATE DATABASE IF NOT EXISTS eventassist_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE eventassist_db;

CREATE TABLE IF NOT EXISTS app_users (
    user_id INT PRIMARY KEY AUTO_INCREMENT,
    display_name VARCHAR(100) NOT NULL,
    email VARCHAR(254) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('PARTICIPANT','ADMIN') NOT NULL DEFAULT 'PARTICIPANT',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS queries (
    query_id INT PRIMARY KEY AUTO_INCREMENT,
    participant_name VARCHAR(100) NOT NULL,
    participant_email VARCHAR(254) NULL,
    event_name VARCHAR(150) NOT NULL,
    registration_id VARCHAR(100) NULL,
    description TEXT NOT NULL,
    category VARCHAR(50) DEFAULT 'Unclassified',
    status VARCHAR(30) DEFAULT 'Pending',
    predicted_category VARCHAR(50) NULL,
    confidence_score DOUBLE NULL,
    assigned_team VARCHAR(100) NULL,
    review_status VARCHAR(30) NOT NULL DEFAULT 'Needs Review',
    suggested_response TEXT NULL,
    owner_user_id INT NULL,
    organizer_response TEXT NULL,
    responded_at TIMESTAMP NULL DEFAULT NULL,
    response_source VARCHAR(20) NULL,
    response_faq_id INT NULL,
    response_version INT NOT NULL DEFAULT 0,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_query_owner FOREIGN KEY (owner_user_id) REFERENCES app_users(user_id)
) ENGINE=InnoDB AUTO_INCREMENT=101;

CREATE TABLE IF NOT EXISTS review_feedback (
    feedback_id INT PRIMARY KEY AUTO_INCREMENT,
    query_id INT NOT NULL UNIQUE,
    query_text TEXT NOT NULL,
    category VARCHAR(50) NOT NULL,
    reviewed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (query_id) REFERENCES queries(query_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS event_faqs (
    faq_id INT PRIMARY KEY AUTO_INCREMENT,
    event_name VARCHAR(150) NOT NULL,
    category VARCHAR(50) NOT NULL,
    question VARCHAR(500) NOT NULL,
    answer TEXT NOT NULL,
    approved BOOLEAN NOT NULL DEFAULT FALSE,
    auto_reply_enabled BOOLEAN NOT NULL DEFAULT FALSE,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_event_category (event_name, category)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS response_history (
    history_id INT PRIMARY KEY AUTO_INCREMENT,
    query_id INT NOT NULL,
    version_number INT NOT NULL,
    response_text TEXT NOT NULL,
    response_source VARCHAR(20) NOT NULL,
    response_faq_id INT NULL,
    author_user_id INT NULL,
    action_type VARCHAR(20) NOT NULL,
    published_at TIMESTAMP NULL DEFAULT NULL,
    UNIQUE KEY uq_response_version (query_id, version_number),
    CONSTRAINT fk_history_query FOREIGN KEY (query_id) REFERENCES queries(query_id),
    CONSTRAINT fk_history_author FOREIGN KEY (author_user_id) REFERENCES app_users(user_id)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS email_notifications (
    notification_id INT PRIMARY KEY AUTO_INCREMENT,
    history_id INT NOT NULL UNIQUE,
    recipient_email VARCHAR(254) NULL,
    status VARCHAR(20) NOT NULL,
    attempt_count INT NOT NULL DEFAULT 0,
    last_error VARCHAR(255) NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    sent_at TIMESTAMP NULL DEFAULT NULL,
    INDEX idx_notification_queue (status, notification_id),
    FOREIGN KEY (history_id) REFERENCES response_history(history_id)
) ENGINE=InnoDB;
