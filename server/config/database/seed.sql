-- Sample Teacher (password: teacher123)
INSERT OR IGNORE INTO teacher (teacher_id, name, email, password_hash) VALUES
(1, 'Cikgu Aminah', 'aminah@ppdk.usm.my', '$2b$10$8K1p/a0dL1LXMIgoEDFrwOfMQs13.p/0g0mS2r8z1R/9Z5E5mB7eK');

-- Sample Student Profiles
INSERT OR IGNORE INTO student_profile (student_id, teacher_id, name, age, communication_level, avatar_path) VALUES
(1, 1, 'Aiman', 7, 'Beginner', '/uploads/avatars/aiman.png'),
(2, 1, 'Mei Ling', 8, 'Intermediate', '/uploads/avatars/meiling.png');

INSERT OR IGNORE INTO communication_preference (preference_id, student_id, audio_enabled, symbol_size, preferred_language) VALUES
(1, 1, 1, 'Large', 'English'),
(2, 2, 1, 'Large', 'Bilingual');

-- Starter Categories
INSERT OR IGNORE INTO symbol_category (category_id, category_name, description) VALUES
(1, 'Basic Needs', 'Daily requests such as water, toilet, and help'),
(2, 'Emotions', 'Feelings such as happy, sad, angry, and tired'),
(3, 'Food & Drink', 'Common snacks and meals');

-- Starter Audio & Picture Symbols
INSERT OR IGNORE INTO audio_asset (audio_id, audio_type, file_path, duration_sec) VALUES
(1, 'TTS', '/uploads/audio/water.mp3', 1.20),
(2, 'TTS', '/uploads/audio/happy.mp3', 1.10),
(3, 'TTS', '/uploads/audio/sad.mp3', 1.10),
(4, 'TTS', '/uploads/audio/help.mp3', 1.00);

INSERT OR IGNORE INTO picture_symbol (symbol_id, category_id, audio_id, symbol_name, image_path, description) VALUES
(1, 1, 1, 'Water', '/uploads/symbols/water.png', 'I want to drink water'),
(2, 1, 4, 'Help', '/uploads/symbols/help.png', 'I need help'),
(3, 2, 2, 'Happy', '/uploads/symbols/happy.png', 'I feel happy'),
(4, 2, 3, 'Sad', '/uploads/symbols/sad.png', 'I feel sad');

-- Starter Feelings & Choices Activity
INSERT OR IGNORE INTO activity (activity_id, activity_name, activity_type, instructions, difficulty_level, target_emotion, question_text) VALUES
(1, 'Identify Happy Face', 'EmotionRecognition', 'Tap the picture that shows Happy', 'Easy', 'Happy', 'Which face looks Happy?');

INSERT OR IGNORE INTO activity_option (option_id, activity_id, symbol_id, is_correct) VALUES
(1, 1, 3, 1),
(2, 1, 4, 0);