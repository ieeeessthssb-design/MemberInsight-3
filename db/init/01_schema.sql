-- db/init/01_schema.sql
-- Runs automatically on first container startup (empty volume only).
-- Must match backend/app/models.py: the backend's create_all() never alters
-- an existing table, so a column missing here breaks every /members query.
-- The backend seeds this table from data/members_scored.csv on startup.

CREATE TABLE IF NOT EXISTS members (
    member_id                  SERIAL PRIMARY KEY,
    name                       VARCHAR(100)    NOT NULL,
    join_date                  DATE            NOT NULL,
    year                       VARCHAR(20),
    specialty                  VARCHAR(50),
    events_attended            INTEGER         DEFAULT 0,
    committee_roles            INTEGER         DEFAULT 0,
    certifications             VARCHAR,
    cert_count                 INTEGER         DEFAULT 0,
    travel_grant_applications  INTEGER         DEFAULT 0,
    last_activity_date         DATE,
    skills                     VARCHAR,
    skills_count               INTEGER         DEFAULT 0,
    is_inactive                BOOLEAN         DEFAULT FALSE,
    days_in_branch             INTEGER,
    semesters_in_branch        INTEGER,
    raw_score                  FLOAT,
    engagement_score           FLOAT,
    is_archived                BOOLEAN         NOT NULL DEFAULT FALSE
);
