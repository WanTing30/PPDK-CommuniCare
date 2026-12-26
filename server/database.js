require('dotenv').config({
    path: require('path').resolve(__dirname, '../.env')
});

const { createClient } = require('@libsql/client');

if (!process.env.TURSO_DATABASE_URL) {
    throw new Error('TURSO_DATABASE_URL is missing from .env');
}

if (!process.env.TURSO_AUTH_TOKEN) {
    throw new Error('TURSO_AUTH_TOKEN is missing from .env');
}

const db = createClient({
    url: process.env.TURSO_DATABASE_URL,
    authToken: process.env.TURSO_AUTH_TOKEN
});

module.exports = db;
