# Database Schema - gov-jobs-aggregator

-- Schema for gov-jobs-aggregator
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    full_name VARCHAR(100),
    education_level VARCHAR(100),
    major_field VARCHAR(100),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE job_alerts (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    alert_keywords VARCHAR(255),
    region_filter VARCHAR(50),
    ministry_filter VARCHAR(100),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE match_predictions (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    job_title VARCHAR(255),
    score_percentage NUMERIC(5,2),
    matched_qualifications TEXT[],
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
