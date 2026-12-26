
const db = require('./database');

async function testConnection() {
    try {
        const result = await db.execute({
            sql: 'SELECT 1 AS test',
            args: []
        });

        console.log('Database connected successfully!');
        console.log(result.rows);

    } catch (error) {
        console.error('Database connection failed:', error);

    } finally {
        await db.close();
    }
}

testConnection();
