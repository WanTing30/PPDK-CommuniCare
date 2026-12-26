
const db = require('./database');

async function fixSymbols() {
    try {
        await db.execute({
            sql: `
                UPDATE picture_symbol
                SET image_path = ?,
                    emoji = NULL
                WHERE symbol_name = ?
            `,
            args: ['/symbols/dontwant.jpeg', "Don't want"]
        });

        console.log('Symbol records corrected!');

    } catch (error) {
        console.error('Update failed:', error);

    } finally {
        db.close();
    }
}

fixSymbols();
