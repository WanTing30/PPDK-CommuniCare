
const db = require('./database');

const categories = [
    'Word',
    'Food',
    'Daily Needs',
    'Activities',
    'People',
    'Feelings',
    'Questions',
    'Time'
];

const symbols = [
    { name: 'Water', category: 'Food', level: 'Beginner', image: '/symbols/water.png' },
    { name: 'Apple', category: 'Food', level: 'Beginner', image: '/symbols/apple.png' },
    { name: 'Milk', category: 'Food', level: 'Beginner', image: '/symbols/glass of milk.png' },
    { name: 'Bread', category: 'Food', level: 'Beginner', image: '/symbols/bread.png' },
    { name: 'Toilet', category: 'Daily Needs', level: 'Beginner', image: '/symbols/toilet.png' },
    { name: 'Help', category: 'Daily Needs', level: 'Beginner', image: '/symbols/help.png' },
    { name: 'Break', category: 'Daily Needs', level: 'Beginner', image: '/symbols/break room.png' },
    { name: 'Sleep', category: 'Daily Needs', level: 'Beginner', image: '/symbols/sleep.png' },
    { name: 'Yes', category: 'Word', level: 'Beginner', emoji: '👍' },
    { name: 'No', category: 'Word', level: 'Beginner', emoji: '👎' },

    { name: 'Play', category: 'Activities', level: 'Intermediate', image: '/symbols/play.png' },
    { name: 'Music', category: 'Activities', level: 'Intermediate', image: '/symbols/music.png' },
    { name: 'Draw', category: 'Activities', level: 'Intermediate', image: '/symbols/draw.png' },
    { name: 'Teacher', category: 'People', level: 'Intermediate', image: '/symbols/teacher.png' },
    { name: 'Mother', category: 'People', level: 'Intermediate', image: '/symbols/mom.png' },
    { name: 'Friend', category: 'People', level: 'Intermediate', image: '/symbols/boys.png' },
    { name: 'I', category: 'People', level: 'Intermediate', image: '/symbols/I.png' },
    { name: 'Want', category: 'Word', level: 'Intermediate', emoji: '💬' },
    { name: 'Need', category: 'Word', level: 'Intermediate', emoji: '🙏' },
    { name: 'Please', category: 'Word', level: 'Intermediate', emoji: '🥺' },
    { name: 'More', category: 'Word', level: 'Intermediate', emoji: '➕' },
    { name: 'Like', category: 'Word', level: 'Intermediate', image: '/symbols/love.png' },
    { name: "Don't want", category: 'Word', level: 'Intermediate', emoji: '🙅' },
    { name: 'Father', category: 'People', level: 'Intermediate', image: '/symbols/dad.png' },
    { name: 'Eat', category: 'Food', level: 'Intermediate', image: '/symbols/eat.png' },
    { name: 'Juice', category: 'Food', level: 'Intermediate', image: '/symbols/juice.png' },
    { name: 'Read', category: 'Activities', level: 'Intermediate', image: '/symbols/read.png' },
    { name: 'Run', category: 'Activities', level: 'Intermediate', image: '/symbols/run.png' },
    { name: 'Happy', category: 'Feelings', level: 'Intermediate', image: '/symbols/happy.png' },
    { name: 'Sad', category: 'Feelings', level: 'Intermediate', image: '/symbols/sad.png' },
    { name: 'Angry', category: 'Feelings', level: 'Intermediate', image: '/symbols/angry.png' },
    { name: 'Tired', category: 'Feelings', level: 'Intermediate', image: '/symbols/get tired.png' },

    { name: 'Excited', category: 'Feelings', level: 'Advanced', image: '/symbols/excited.png' },
    { name: 'Worried', category: 'Feelings', level: 'Advanced', image: '/symbols/worried.png' },
    { name: 'Scared', category: 'Feelings', level: 'Advanced', image: '/symbols/scared.png' },
    { name: 'Because', category: 'Word', level: 'Advanced', emoji: '💭' },
    { name: 'But', category: 'Word', level: 'Advanced', emoji: '↔️' },
    { name: 'And', category: 'Word', level: 'Advanced', emoji: '➕' },
    { name: 'Today', category: 'Time', level: 'Advanced', image: '/symbols/calendar.png' },
    { name: 'Yesterday', category: 'Time', level: 'Advanced', emoji: '⏪' },
    { name: 'Tomorrow', category: 'Time', level: 'Advanced', emoji: '⏩' },
    { name: 'What', category: 'Questions', level: 'Advanced', image: '/symbols/what.png' },
    { name: 'Where', category: 'Questions', level: 'Advanced', emoji: '📍' },
    { name: 'When', category: 'Questions', level: 'Advanced', emoji: '⏰' },
    { name: 'Why', category: 'Questions', level: 'Advanced', image: '/symbols/think.png' },
    { name: 'Understand', category: 'Word', level: 'Advanced', emoji: '💡' },
    { name: 'Different', category: 'Word', level: 'Advanced', emoji: '🔀' }
];

async function seedSymbols() {
    try {
        // Create categories if they do not exist
        for (const category of categories) {
            await db.execute({
                sql: `
                    INSERT INTO symbol_category (category_name)
                    SELECT ?
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM symbol_category
                        WHERE category_name = ?
                    )
                `,
                args: [category, category]
            });
        }

        // Insert symbols without reusing frontend IDs
        for (const symbol of symbols) {
            const categoryResult = await db.execute({
                sql: `
                    SELECT category_id
                    FROM symbol_category
                    WHERE category_name = ?
                `,
                args: [symbol.category]
            });

            if (categoryResult.rows.length === 0) {
                throw new Error(
                    `Category not found: ${symbol.category}`
                );
            }

            const categoryId = categoryResult.rows[0].category_id;

            await db.execute({
                sql: `
                    INSERT INTO picture_symbol
                        (category_id, symbol_name, image_path, emoji, level)
                    SELECT ?, ?, ?, ?, ?
                    WHERE NOT EXISTS (
                        SELECT 1
                        FROM picture_symbol
                        WHERE symbol_name = ?
                    )
                `,
                args: [
                    categoryId,
                    symbol.name,
                    symbol.image || '',
                    symbol.emoji || null,
                    symbol.level,
                    symbol.name
                ]
            });
        }

        const result = await db.execute({
            sql: `
                SELECT
                    symbol_id,
                    symbol_name,
                    level,
                    image_path,
                    emoji
                FROM picture_symbol
                ORDER BY symbol_id
            `,
            args: []
        });

        console.log('Symbols inserted successfully!');
        console.log('Total symbols in database:', result.rows.length);
        console.log(result.rows);

    } catch (error) {
        console.error('Seeding failed:', error);
        process.exitCode = 1;

    } finally {
        await db.close();
    }
}

seedSymbols();
