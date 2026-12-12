
const db = require('./database');

async function migrateEmoji() {
    try {
        const columns = await db.sql`
            PRAGMA table_info(picture_symbol)
        `;

        const hasEmoji = columns.some(column => column.name === 'emoji');

        if (!hasEmoji) {
            await db.sql`
                ALTER TABLE picture_symbol
                ADD COLUMN emoji TEXT
            `;

            console.log('Emoji column added successfully!');
        } else {
            console.log('Emoji column already exists!');
        }
    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        db.close();
    }
}

migrateEmoji();
