const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');

// Create or open the SQLite database file inside the database/ folder
const dbPath = path.join(__dirname, '../../database/communicare.db');
const db = new Database(dbPath);

// Turn on foreign key support in SQLite
db.pragma('foreign_keys = ON');

// Automatically run schema.sql and seed.sql on startup
const schemaPath = path.join(__dirname, '../../database/schema.sql');
const seedPath = path.join(__dirname, '../../database/seed.sql');

const schemaSql = fs.readFileSync(schemaPath, 'utf8');
const seedSql = fs.readFileSync(seedPath, 'utf8');

db.exec(schemaSql);
db.exec(seedSql);

console.log('SQLite database connected and initialized at:', dbPath);

module.exports = db;