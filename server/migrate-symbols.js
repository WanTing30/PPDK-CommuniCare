
const db = require('./database');

async function migrateSymbols() {
    try {
        await db.sql`
            ALTER TABLE picture_symbol
            ADD COLUMN level TEXT DEFAULT 'Beginner'
        `;

        console.log('Symbol level column added successfully!');
    } catch (error) {
        console.error('Migration error:', error);
    }
}

migrateSymbols();
