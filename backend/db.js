const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const dbPath = path.join(__dirname, 'pathfinder.db');
const db = new Database(dbPath);

db.pragma('journal_mode = WAL');

// ---- Schema ----
db.exec(`
CREATE TABLE IF NOT EXISTS learners (
  id TEXT PRIMARY KEY,
  name TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS profiles (
  learner_id TEXT PRIMARY KEY,
  goal TEXT,
  experience_level TEXT,
  interests TEXT,
  completed_courses TEXT,
  raw_input TEXT,
  updated_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (learner_id) REFERENCES learners(id)
);

CREATE TABLE IF NOT EXISTS roadmaps (
  id TEXT PRIMARY KEY,
  learner_id TEXT,
  items_json TEXT,
  created_at TEXT DEFAULT (datetime('now')),
  FOREIGN KEY (learner_id) REFERENCES learners(id)
);

CREATE TABLE IF NOT EXISTS progress (
  learner_id TEXT,
  course_id TEXT,
  status TEXT DEFAULT 'not_started',
  updated_at TEXT DEFAULT (datetime('now')),
  PRIMARY KEY (learner_id, course_id)
);

CREATE TABLE IF NOT EXISTS chat_history (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  learner_id TEXT,
  role TEXT,
  message TEXT,
  created_at TEXT DEFAULT (datetime('now'))
);
`);

// ---- Seed courses into memory (courses are static reference data from JSON) ----
const coursesPath = path.join(__dirname, 'data', 'courses.json');
const courses = JSON.parse(fs.readFileSync(coursesPath, 'utf-8'));

function getCourseById(id) {
  return courses.find(c => c.id === id);
}

module.exports = { db, courses, getCourseById };
