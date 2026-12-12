
const db = require('./database');

async function fixSymbols() {
    try {

        await db.sql`
            UPDATE picture_symbol
            SET image_path = '/symbols/help.png'
            WHERE symbol_name = 'Help'
        `;

        console.log('Symbol records corrected!');

    } catch (error) {
        console.error('Update failed:', error);
    } finally {
        db.close();
    }
}

fixSymbols();
