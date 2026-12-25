const db = require('./database');

async function fixSymbols() {
    try {
        await db.sql`
            UPDATE picture_symbol
            SET image_path = '/symbols/dontwant.jpeg',
                emoji = NULL
            WHERE symbol_name = 'Don''t want'
        `;

        console.log('Symbol records corrected!');

    } catch (error) {
        console.error('Update failed:', error);

    } finally {
        db.close();
    }
}

fixSymbols();