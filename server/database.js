require('dotenv').config();

const { Database } = require('@sqlitecloud/drivers');

if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL is missing from .env');
}

const db = new Database(process.env.DATABASE_URL);

module.exports = db;