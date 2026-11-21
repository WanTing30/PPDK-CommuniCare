USE ppdk_communicare;

-- Sample Teacher (password: teacher123 - replace with bcrypt hash in auth module)
INSERT INTO teacher (name, email, password_hash) VALUES
('Cikgu Aminah', 'aminah@ppdk.usm.my', '$2b$10$examplehashedpasswordplaceholder123456');

-- Sample Student Profiles
INSERT INTO student_profile (teacher_id, name, age, communication_level, avatar_path) VALUES
(1, 'Aiman', 7, 'Beginner', '/uploads/avatars/aiman.png'),
(1, 'Mei Ling', 8, 'Intermediate', '/uploads/avatars/meiling.png');

INSERT INTO communication_preference (student_id, audio_enabled, symbol_size, preferred_language) VALUES
(1, TRUE, 'Large', 'English'),
(2, TRUE, 'Large', 'Bilingual');

-- Starter Categories
INSERT INTO symbol_category (category_name, description) VALUES
('Basic Needs', 'Daily requests such as water, toilet, and help'),
('Emotions', 'Feelings such as happy, sad, angry, and tired'),
('Food & Drink', 'Common snacks and meals');

-- Starter Audio & Picture Symbols
INSERT INTO audio_asset (audio_type, file_path, duration_sec) VALUES
('TTS', '/uploads/audio/water.mp3', 1.20),
('TTS', '/uploads/audio/happy.mp3', 1.10),
('TTS', '/uploads/audio/sad.mp3', 1.10),
('TTS', '/uploads/audio/help.mp3', 1.00);

INSERT INTO picture_symbol (category_id, audio_id, symbol_name, image_path, description) VALUES
(1, 1, 'Water', '/uploads/symbols/water.png', 'I want to drink water'),
(1, 4, 'Help', '/uploads/symbols/help.png', 'I need help'),
(2, 2, 'Happy', '/uploads/symbols/happy.png', 'I feel happy'),
(2, 3, 'Sad', '/uploads/symbols/sad.png', 'I feel sad');

-- Starter Feelings & Choices Activity
INSERT INTO activity (activity_name, activity_type, instructions, difficulty_level, target_emotion, question_text) VALUES
('Identify Happy Face', 'EmotionRecognition', 'Tap the picture that shows Happy', 'Easy', 'Happy', 'Which face looks Happy?');

INSERT INTO activity_option (activity_id, symbol_id, is_correct) VALUES
(1, 3, TRUE),
(1, 4, FALSE);
