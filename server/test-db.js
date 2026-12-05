const db = require('./database');

async function testConnection() {
    try {
        const result = await db.sql`SELECT 1 AS test`;

        console.log('Database connected successfully!');
        console.log(result);
    } catch (error) {
        console.error('Database connection failed:', error);
    }
}

testConnection();