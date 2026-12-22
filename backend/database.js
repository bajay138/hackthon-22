const Database = require("better-sqlite3");
const path = require("path");

const dbPath = path.join(__dirname, "pulse.db");

const db = new Database(dbPath);

// Enable database performance settings
db.pragma("journal_mode = WAL");

// Create users table
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

console.log("PULSE SQLite database connected!");

module.exports = db;