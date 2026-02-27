CREATE TABLE IF NOT EXISTS predictions (
    id SERIAL PRIMARY KEY,
    attendance NUMERIC(5,2) NOT NULL,
    study_hours NUMERIC(5,2) NOT NULL,
    internal_score NUMERIC(5,2) NOT NULL,
    success_probability NUMERIC(5,2) NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Optional metadata for teacher monitoring
ALTER TABLE predictions
    ADD COLUMN IF NOT EXISTS student_name TEXT,
    ADD COLUMN IF NOT EXISTS teacher_name TEXT,
    ADD COLUMN IF NOT EXISTS feedback TEXT;

-- Events table for lectures, workshops, assignments, etc.
CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    event_type TEXT NOT NULL, -- Lecture, Workshop, Assignment
    description TEXT,
    event_date TIMESTAMP WITHOUT TIME ZONE,
    audience_role TEXT, -- Student, Teacher, All
    created_by TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Announcements table, primarily authored by teachers
CREATE TABLE IF NOT EXISTS announcements (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    category TEXT NOT NULL, -- Lecture, Workshop, Assignment, General
    content TEXT,
    audience_role TEXT,
    created_by TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

-- Simple quizzes metadata table
CREATE TABLE IF NOT EXISTS quizzes (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    total_questions INTEGER,
    created_at TIMESTAMP WITHOUT TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_predictions_created_at ON predictions (created_at DESC);
