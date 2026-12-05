
const fs = require('fs');
const path = require('path');
const db = require('./database');

function execute(sql) {
    return new Promise((resolve, reject) => {
        db.exec(sql, (error) => {
            if (error) reject(error);
            else resolve();
        });
    });
}

async function migrateDatabase() {
    try {
        const schemaPath = path.join(__dirname, '../database/schema.sql');
        const seedPath = path.join(__dirname, '../database/seed.sql');

        const schemaSql = fs.readFileSync(schemaPath, 'utf8');
        const seedSql = fs.readFileSync(seedPath, 'utf8');

        console.log('Creating database tables...');
        await execute(schemaSql);

        console.log('Inserting sample data...');
        await execute(seedSql);

        const tables = await db.sql(`
            SELECT name FROM sqlite_master
            WHERE type = 'table'
            ORDER BY name
        `);

        console.log('Cloud database initialized!');
        console.log('Tables created:', tables);

        const teachers = await db.sql(
            'SELECT * FROM teacher'
        );

        console.log('Sample teachers:', teachers);

    } catch (error) {
        console.error('Migration failed:', error);
    } finally {
        db.close();
    }
}

migrateDatabase();
