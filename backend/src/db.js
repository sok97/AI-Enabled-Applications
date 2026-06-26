const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'data', 'pbl.db');
let db;

function getDb() {
  if (!db) {
    db = new Database(DB_PATH);
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');
  }
  return db;
}

function initSchema() {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS pbl_responses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reporting_month TEXT NOT NULL,
      timestamp TEXT,
      school_name TEXT NOT NULL,
      school_code TEXT,
      district TEXT NOT NULL,
      block TEXT,
      pbl_conducted TEXT,
      evidence_submitted TEXT,
      classes_conducted TEXT,
      subject TEXT,
      class6_enrolled INTEGER DEFAULT 0,
      class6_science_attendance INTEGER DEFAULT 0,
      class6_math_attendance INTEGER DEFAULT 0,
      class7_enrolled INTEGER DEFAULT 0,
      class7_science_attendance INTEGER DEFAULT 0,
      class7_math_attendance INTEGER DEFAULT 0,
      class8_enrolled INTEGER DEFAULT 0,
      class8_science_attendance INTEGER DEFAULT 0,
      class8_math_attendance INTEGER DEFAULT 0,
      total_enrollment INTEGER DEFAULT 0,
      total_attendance INTEGER DEFAULT 0,
      attendance_rate REAL DEFAULT 0,
      risk_status TEXT
    );

    CREATE TABLE IF NOT EXISTS grant_profile (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      grant_id TEXT NOT NULL,
      donor TEXT,
      grant_name TEXT,
      period_start TEXT,
      period_end TEXT,
      covered_districts TEXT,
      reporting_month TEXT,
      budget_line TEXT,
      approved_budget_units REAL,
      monthly_utilized_units REAL,
      cumulative_utilized_units REAL,
      cumulative_utilization_rate REAL,
      finance_note TEXT
    );

    CREATE TABLE IF NOT EXISTS grant_performance (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      grant_id TEXT NOT NULL,
      reporting_month TEXT,
      kpi_area TEXT,
      kpi_name TEXT,
      target_value REAL,
      actual_value REAL,
      achievement_rate REAL,
      performance_flag TEXT,
      narrative_snippet TEXT
    );

    CREATE TABLE IF NOT EXISTS evidence_media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      grant_id TEXT,
      reporting_month TEXT,
      evidence_type TEXT,
      title TEXT,
      file_ref TEXT,
      description TEXT,
      linked_kpi TEXT,
      district TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_pbl_month ON pbl_responses(reporting_month);
    CREATE INDEX IF NOT EXISTS idx_pbl_district ON pbl_responses(district);
    CREATE INDEX IF NOT EXISTS idx_pbl_risk ON pbl_responses(risk_status);
    CREATE INDEX IF NOT EXISTS idx_grant_profile_id ON grant_profile(grant_id);
    CREATE INDEX IF NOT EXISTS idx_grant_perf_id ON grant_performance(grant_id);
    CREATE INDEX IF NOT EXISTS idx_evidence_grant ON evidence_media(grant_id);
  `);

  console.log('Database schema initialized.');
}

module.exports = { getDb, initSchema };
