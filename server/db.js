const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const DB_DIR = path.join(__dirname, '../data');
if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

const DB_PATH = path.join(DB_DIR, 'zynora.db');
const db = new Database(DB_PATH);

// Enable WAL mode for high concurrency & performance
db.pragma('journal_mode = WAL');

function hashPassword(password, salt) {
  if (!salt) {
    salt = crypto.randomBytes(16).toString('hex');
  }
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return { hash, salt };
}

function verifyPassword(password, salt, storedHash) {
  const hash = crypto.pbkdf2Sync(password, salt, 1000, 64, 'sha512').toString('hex');
  return hash === storedHash;
}

// Initialize Database Schemas (Day 11 + Day 12 Upgrades)
function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS knowledge_documents (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      content TEXT NOT NULL,
      source TEXT NOT NULL,
      version TEXT NOT NULL DEFAULT '1.0',
      status TEXT NOT NULL DEFAULT 'APPROVED',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS knowledge_chunks (
      id TEXT PRIMARY KEY,
      document_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      section TEXT NOT NULL,
      version TEXT NOT NULL,
      source TEXT NOT NULL,
      status TEXT NOT NULL,
      content TEXT NOT NULL,
      chunk_index INTEGER NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(document_id) REFERENCES knowledge_documents(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      actor_role TEXT NOT NULL DEFAULT 'USER',
      endpoint TEXT NOT NULL,
      query TEXT NOT NULL,
      grounded INTEGER NOT NULL,
      source_count INTEGER NOT NULL,
      matched_sources TEXT,
      latency_ms REAL NOT NULL,
      ip_address TEXT
    );

    -- Day 12: Multi-Tenant Users Table
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'USER', -- 'USER' or 'ADMIN'
      created_at TEXT NOT NULL
    );

    -- Day 12: Persistent Conversations Table
    CREATE TABLE IF NOT EXISTS conversations (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      title TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Day 12: Persistent Messages Table
    CREATE TABLE IF NOT EXISTS conversation_messages (
      id TEXT PRIMARY KEY,
      conversation_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL, -- 'user' or 'assistant'
      content TEXT NOT NULL,
      sources TEXT,       -- JSON array
      grounded INTEGER NOT NULL DEFAULT 1,
      confidence TEXT NOT NULL DEFAULT 'HIGH', -- 'HIGH', 'MEDIUM', 'LOW'
      relevance_score REAL NOT NULL DEFAULT 1.0,
      latency_ms REAL NOT NULL DEFAULT 0.0,
      trace_id TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
      FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    -- Day 12: Structured Production Logs
    CREATE TABLE IF NOT EXISTS production_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      timestamp TEXT NOT NULL,
      trace_id TEXT NOT NULL,
      user_id TEXT,
      action TEXT NOT NULL,
      module TEXT NOT NULL,
      status TEXT NOT NULL,
      error TEXT,
      metadata TEXT,
      ip_address TEXT
    );

    -- Verification Codes Table for Email Verification & Password Reset
    CREATE TABLE IF NOT EXISTS verification_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      code TEXT NOT NULL,
      purpose TEXT NOT NULL, -- 'REGISTER' or 'RESET_PASSWORD'
      role TEXT NOT NULL DEFAULT 'USER',
      expires_at TEXT NOT NULL,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    -- Indexes
    CREATE INDEX IF NOT EXISTS idx_doc_status ON knowledge_documents(status);
    CREATE INDEX IF NOT EXISTS idx_chunk_doc ON knowledge_chunks(document_id);
    CREATE INDEX IF NOT EXISTS idx_chunk_status ON knowledge_chunks(status);
    CREATE INDEX IF NOT EXISTS idx_conv_user ON conversations(user_id);
    CREATE INDEX IF NOT EXISTS idx_conv_updated ON conversations(updated_at);
    CREATE INDEX IF NOT EXISTS idx_msg_conv ON conversation_messages(conversation_id);
    CREATE INDEX IF NOT EXISTS idx_prod_logs_trace ON production_logs(trace_id);
    CREATE INDEX IF NOT EXISTS idx_prod_logs_action ON production_logs(action);
    CREATE INDEX IF NOT EXISTS idx_verif_email ON verification_codes(email, code);
  `);

  // Migrate users table columns if needed
  try {
    const userCols = db.prepare("PRAGMA table_info(users)").all().map(c => c.name);
    if (!userCols.includes('google_id')) {
      db.exec("ALTER TABLE users ADD COLUMN google_id TEXT;");
    }
    if (!userCols.includes('is_verified')) {
      db.exec("ALTER TABLE users ADD COLUMN is_verified INTEGER NOT NULL DEFAULT 1;");
    }
    if (!userCols.includes('avatar_url')) {
      db.exec("ALTER TABLE users ADD COLUMN avatar_url TEXT;");
    }
  } catch (err) {
    console.warn('[Database] Users table migration notice:', err.message);
  }

  // Seed default demonstration users if not present
  seedDefaultUsers();

  console.log('[Database] SQLite initialized with tables: knowledge_documents, knowledge_chunks, audit_logs, users, conversations, conversation_messages, production_logs, verification_codes');
}

function seedDefaultUsers() {
  const insertUser = db.prepare(`
    INSERT OR IGNORE INTO users (id, username, email, password_hash, salt, role, created_at, is_verified)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1)
  `);

  // Only seed the primary administrator if not present; no preset demo accounts
  const defaultAdmin = {
    id: 'usr_admin',
    username: 'admin',
    email: 'admin@zyngram.com',
    pass: 'admin2026',
    role: 'ADMIN'
  };

  const now = new Date().toISOString();
  const { hash, salt } = hashPassword(defaultAdmin.pass);
  insertUser.run(defaultAdmin.id, defaultAdmin.username, defaultAdmin.email, hash, salt, defaultAdmin.role, now);

  // Clean up any historical preset demo accounts
  try {
    db.prepare("DELETE FROM users WHERE username IN ('srinivas', 'ananya', 'venkat', 'alice', 'bob')").run();
    db.prepare("DELETE FROM users WHERE username LIKE 'kalyan_%'").run();
  } catch (err) {
    // Ignore cleanup error if already removed
  }
}

function createVerificationCode(email, purpose = 'REGISTER', role = 'USER', validityMinutes = 15) {
  const cleanEmail = String(email).trim().toLowerCase();
  // 6-digit numeric OTP code
  const code = Math.floor(100000 + Math.random() * 900000).toString();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + validityMinutes * 60 * 1000).toISOString();

  // Invalidate previous active unused codes for same email and purpose
  db.prepare(`
    UPDATE verification_codes SET used = 1 
    WHERE email = ? AND purpose = ? AND used = 0
  `).run(cleanEmail, purpose);

  db.prepare(`
    INSERT INTO verification_codes (email, code, purpose, role, expires_at, used, created_at)
    VALUES (?, ?, ?, ?, ?, 0, ?)
  `).run(cleanEmail, code, purpose, role, expiresAt, now.toISOString());

  return { code, expiresAt };
}

function checkVerificationCode(email, code, purpose) {
  const cleanEmail = String(email).trim().toLowerCase();
  const cleanCode = String(code).trim();
  const now = new Date().toISOString();

  const record = db.prepare(`
    SELECT * FROM verification_codes
    WHERE email = ? AND code = ? AND purpose = ? AND used = 0 AND expires_at >= ?
    ORDER BY id DESC LIMIT 1
  `).get(cleanEmail, cleanCode, purpose, now);

  return record || null;
}

function markVerificationCodeUsed(id) {
  db.prepare('UPDATE verification_codes SET used = 1 WHERE id = ?').run(id);
}

function updateUserPassword(userId, newPassword) {
  const { hash, salt } = hashPassword(newPassword);
  db.prepare('UPDATE users SET password_hash = ?, salt = ? WHERE id = ?').run(hash, salt, userId);
}

module.exports = {
  db,
  initDatabase,
  hashPassword,
  verifyPassword,
  createVerificationCode,
  checkVerificationCode,
  markVerificationCodeUsed,
  updateUserPassword
};
