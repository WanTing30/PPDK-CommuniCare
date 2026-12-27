PRAGMA foreign_keys = ON;

-- ==========================================
-- MODULE 1: User Authentication & Student Profile
-- ==========================================
CREATE TABLE IF NOT EXISTS teacher (
    teacher_id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS student_profile (
    student_id INTEGER PRIMARY KEY AUTOINCREMENT,
    teacher_id INTEGER NOT NULL,
    name TEXT NOT NULL,
    age INTEGER,
    communication_level TEXT DEFAULT 'Beginner',
    avatar_path TEXT,
    date_created DATE DEFAULT (DATE('now')),
    FOREIGN KEY (teacher_id) REFERENCES teacher(teacher_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS communication_preference (
    preference_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL UNIQUE,
    audio_enabled INTEGER DEFAULT 1,
    symbol_size TEXT DEFAULT 'Large',
    preferred_language TEXT DEFAULT 'English',
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE
);

-- ==========================================
-- MODULE 2: Interactive Communication Board
-- ==========================================
CREATE TABLE IF NOT EXISTS favourite_symbol (
    favourite_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    symbol_id INTEGER NOT NULL,
    added_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (student_id, symbol_id),
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE,
    FOREIGN KEY (symbol_id) REFERENCES picture_symbol(symbol_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS communication_session (
    session_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    start_time DATETIME NOT NULL,
    end_time DATETIME,
    synced_from_offline INTEGER DEFAULT 0,
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS symbol_selection (
    selection_id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id INTEGER NOT NULL,
    symbol_id INTEGER NOT NULL,
    is_sentence_builder INTEGER DEFAULT 0,
    selected_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (session_id) REFERENCES communication_session(session_id) ON DELETE CASCADE,
    FOREIGN KEY (symbol_id) REFERENCES picture_symbol(symbol_id) ON DELETE CASCADE
);

-- ==========================================
-- MODULE 3: Feelings & Choices Activities
-- ==========================================
CREATE TABLE IF NOT EXISTS activity (
    activity_id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_name TEXT NOT NULL,
    activity_type TEXT NOT NULL,
    instructions TEXT,
    difficulty_level TEXT DEFAULT 'Easy',
    target_emotion TEXT,
    question_text TEXT
);

CREATE TABLE IF NOT EXISTS activity_option (
    option_id INTEGER PRIMARY KEY AUTOINCREMENT,
    activity_id INTEGER NOT NULL,
    symbol_id INTEGER NOT NULL,
    is_correct INTEGER DEFAULT 0,
    FOREIGN KEY (activity_id) REFERENCES activity(activity_id) ON DELETE CASCADE,
    FOREIGN KEY (symbol_id) REFERENCES picture_symbol(symbol_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS activity_attempt (
    attempt_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    activity_id INTEGER NOT NULL,
    selected_symbol_id INTEGER,
    is_correct INTEGER,
    score INTEGER DEFAULT 0,
    duration_seconds INTEGER,
    attempted_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE,
    FOREIGN KEY (activity_id) REFERENCES activity(activity_id) ON DELETE CASCADE,
    FOREIGN KEY (selected_symbol_id) REFERENCES picture_symbol(symbol_id) ON DELETE SET NULL
);

-- ==========================================
-- MODULE 4: Picture & Audio Library Management
-- ==========================================
CREATE TABLE IF NOT EXISTS symbol_category (
    category_id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_name TEXT NOT NULL,
    description TEXT
);

CREATE TABLE IF NOT EXISTS audio_asset (
    audio_id INTEGER PRIMARY KEY AUTOINCREMENT,
    audio_type TEXT DEFAULT 'Uploaded',
    file_path TEXT NOT NULL,
    duration_sec REAL
);

CREATE TABLE IF NOT EXISTS picture_symbol (
    symbol_id INTEGER PRIMARY KEY AUTOINCREMENT,
    category_id INTEGER NOT NULL,
    audio_id INTEGER,
    symbol_name TEXT NOT NULL,
    image_path TEXT NOT NULL,
    description TEXT,
    FOREIGN KEY (category_id) REFERENCES symbol_category(category_id) ON DELETE CASCADE,
    FOREIGN KEY (audio_id) REFERENCES audio_asset(audio_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS personalised_symbol (
    personalisation_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    symbol_id INTEGER NOT NULL,
    custom_label TEXT,
    custom_audio_id INTEGER,
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE,
    FOREIGN KEY (symbol_id) REFERENCES picture_symbol(symbol_id) ON DELETE CASCADE,
    FOREIGN KEY (custom_audio_id) REFERENCES audio_asset(audio_id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS media_file (
    file_path TEXT PRIMARY KEY,
    data BLOB NOT NULL
);

-- ==========================================
-- MODULE 5: Teacher Dashboard & Progress Monitoring
-- ==========================================
CREATE TABLE IF NOT EXISTS progress_report (
    report_id INTEGER PRIMARY KEY AUTOINCREMENT,
    student_id INTEGER NOT NULL,
    teacher_id INTEGER NOT NULL,
    report_date DATE DEFAULT (DATE('now')),
    total_sessions INTEGER DEFAULT 0,
    total_activities INTEGER DEFAULT 0,
    summary TEXT,
    FOREIGN KEY (student_id) REFERENCES student_profile(student_id) ON DELETE CASCADE,
    FOREIGN KEY (teacher_id) REFERENCES teacher(teacher_id) ON DELETE CASCADE
);
