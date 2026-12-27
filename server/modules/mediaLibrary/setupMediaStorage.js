// Creates the table for uploaded files and copies this laptop's uploads into it.
// safe to run more than once: files that are already saved are skipped.
const fs = require('fs');
const path = require('path');
const db = require('../../database');
const { UPLOADS_DIR } = require('./mediaStorage');

async function setup() {
    await db.execute(`
        CREATE TABLE IF NOT EXISTS media_file (
            file_path TEXT PRIMARY KEY,
            data BLOB NOT NULL
        )
    `);

    for (const folder of ['symbols', 'audio']) {
        for (const name of fs.readdirSync(path.join(UPLOADS_DIR, folder))) {
            const result = await db.execute({
                sql: 'INSERT OR IGNORE INTO media_file (file_path, data) VALUES (?, ?)',
                args: [`/uploads/${folder}/${name}`, fs.readFileSync(path.join(UPLOADS_DIR, folder, name))]
            });
            console.log(result.rowsAffected ? 'Copied:' : 'Already saved:', name);
        }
    }

    console.log ('Media storage is ready.');
}

setup().catch((err) => {
    console.error('Setup failed:', err.message);
    process.exitCode = 1;
});