-- db/init/01_schema.sql
-- Runs automatically on first container startup.
-- Creates the members table matching the schema defined in Sprint 1.

CREATE TABLE IF NOT EXISTS members (
    member_id                 SERIAL PRIMARY KEY,
    name                       VARCHAR(100)    NOT NULL,
    join_date                  DATE            NOT NULL,
    year                       VARCHAR(20),
    specialty                  VARCHAR(50),
    events_attended            INTEGER         DEFAULT 0,
    committee_roles            INTEGER         DEFAULT 0,
    certifications              TEXT,
    travel_grant_applications   INTEGER         DEFAULT 0,
    last_activity_date         DATE,
    skills                      TEXT
);