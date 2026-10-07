# Zynora 2.0 Production Release & Rollback Plan

## 1. Release Overview
- **System Name:** Zynora — Zyngram Internal Knowledge Intelligence Platform
- **Current Production Version:** `v1.0.0` (Air-Gapped Single-Turn RAG Baseline)
- **New Production Version:** `v2.0.0` (Context-Aware Multi-Turn RAG, User Authentication, AI Quality System, Monitoring & Observability)
- **Release Target Date:** October 2026
- **Architecture Environment:** Node.js (v20+), Express 5, Better-SQLite3 (WAL Mode), Air-gapped BM25 Retrieval Engine

---

## 2. Key Upgrades & New Features
1. **User Authentication & RBAC:**
   - Registration and Secure Sign-in with hashed credentials (`pbkdf2Sync` + salt).
   - Session Bearer tokens with Role-Based Access Control (`USER` vs `ADMIN`).
   - Pre-seeded users: `alice` (User), `bob` (User), `admin` (Admin).
2. **Persistent Conversation Management:**
   - Dedicated conversation storage: New chat, conversation IDs, rename, delete, clear history.
   - Strict multi-tenant isolation: A user cannot access, read, or modify another user's conversations.
3. **Context-Aware Follow-Up Resolution:**
   - Resolves multi-turn conversational references (e.g. Turn 1: *"What is the physical franchise hierarchy?"* $\rightarrow$ Turn 2: *"What comes after Hub?"* $\rightarrow$ Answer: *"Command"*).
4. **Dual-Layer Auto-Spelling System:**
   - Frontend spellcheck (`spellcheck="true"`, `autocorrect="on"`).
   - Backend domain-aware typo normalizer for BM25 retrieval (corrects misspelled franchise & services terms).
5. **AI Response Quality & Confidence Scoring:**
   - Tracks response latency, retrieved chunks, normalized similarity scores.
   - Evaluates confidence rating: `HIGH` ($\ge 0.75$), `MEDIUM` ($0.45 - 0.74$), `LOW` ($< 0.45$).
   - Enforces strict canonical refusal for unsupported/out-of-domain queries.
6. **AI Monitoring Dashboard:**
   - Real-time KPI metrics: Total Conversations, Total Questions, Success vs. Refusal Rates, Average Latency, Daily Query Distribution, Top FAQs, Knowledge Categories, Error Counts, and AI Service Health.
   - Interactive date filtering (Today, 7 Days, 30 Days, All Time).
7. **Structured Production Logging & Error Tracking:**
   - Unique `trace_id` generated per request.
   - JSON logs capturing: `LOGIN`, `CONVERSATION_CREATE`, `USER_QUESTION`, `RETRIEVAL`, `AI_RESPONSE`, `API_ERROR`, `AUTH_FAILURE`, `KB_CHANGE`, `ADMIN_ACTION`.
8. **Brand Identity Refresh:**
   - New high-contrast vector logo (squircle gradient container, white speech bubble, royal blue "Z").
   - "Azure Dusk & Sunset Ember" color theme.

---

## 3. Database Schema Changes & Migration

The SQLite database (`data/zynora.db`) is migrated from v1.0 schema with backward compatibility:

```sql
-- 1. Users Table
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  salt TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'USER',
  created_at TEXT NOT NULL
);

-- 2. Persistent Conversations Table
CREATE TABLE IF NOT EXISTS conversations (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  title TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 3. Conversation Messages Table
CREATE TABLE IF NOT EXISTS conversation_messages (
  id TEXT PRIMARY KEY,
  conversation_id TEXT NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL, -- 'user' | 'assistant'
  content TEXT NOT NULL,
  sources TEXT,       -- JSON array of cited chunks
  grounded INTEGER NOT NULL DEFAULT 1,
  confidence TEXT NOT NULL DEFAULT 'HIGH', -- 'HIGH' | 'MEDIUM' | 'LOW'
  relevance_score REAL NOT NULL DEFAULT 1.0,
  latency_ms REAL NOT NULL DEFAULT 0.0,
  trace_id TEXT,
  created_at TEXT NOT NULL,
  FOREIGN KEY(conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,
  FOREIGN KEY(user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. Structured Production Logs Table
CREATE TABLE IF NOT EXISTS production_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp TEXT NOT NULL,
  trace_id TEXT NOT NULL,
  user_id TEXT,
  action TEXT NOT NULL,
  module TEXT NOT NULL,
  status TEXT NOT NULL, -- 'SUCCESS' | 'WARNING' | 'ERROR' | 'FORBIDDEN'
  error TEXT,
  metadata TEXT,
  ip_address TEXT
);
```

---

## 4. API Endpoints Specification (v2.0)

| Endpoint | Method | Role | Description |
| :--- | :---: | :---: | :--- |
| `/api/auth/register` | `POST` | Public | Create new user account |
| `/api/auth/login` | `POST` | Public | Authenticate user & return Bearer token |
| `/api/auth/me` | `GET` | User | Get current user profile & role |
| `/api/conversations` | `GET` | User | List user's conversations (sorted by `updated_at DESC`) |
| `/api/conversations` | `POST` | User | Create a new conversation session |
| `/api/conversations/:id` | `GET` | User | Get conversation messages (enforces user ownership) |
| `/api/conversations/:id` | `PATCH` | User | Rename conversation title |
| `/api/conversations/:id` | `DELETE` | User | Delete conversation and messages |
| `/api/conversations/:id/clear` | `POST` | User | Clear message history in conversation |
| `/api/zynora/chat` | `POST` | User/Public | Query Zynora with optional `conversationId` for context |
| `/api/admin/monitoring` | `GET` | Admin | Get aggregated KPI metrics with date range filters |
| `/api/admin/logs` | `GET` | Admin | Query structured production logs by trace, action, or status |
| `/api/health` | `GET` | Public | Production health check (DB, index, memory, version) |

---

## 5. Rollback Procedure (Emergency Plan)

In the event of critical regressions during production live deployment:

1. **Step 1: Traffic Fallback**
   - Direct tunnel / reverse-proxy back to previous Git tag `v1.0.0` commit.
2. **Step 2: Database Compatibility**
   - The SQLite database additions are additive (`CREATE TABLE IF NOT EXISTS`).
   - The existing tables `knowledge_documents`, `knowledge_chunks`, and `audit_logs` remain 100% intact with unaltered column definitions.
   - Rolling back code to v1.0 will continue running against `data/zynora.db` without schema corruption.
3. **Step 3: Verification**
   - Run `node test_eval.js` and `node verify_all.js` to ensure 100% baseline compliance.
