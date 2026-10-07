const crypto = require('crypto');
const { db } = require('./db');

function generateTraceId() {
  return `trc_${Date.now().toString(36)}_${crypto.randomBytes(4).toString('hex')}`;
}

/**
 * Record a structured production log entry
 * Actions: LOGIN, REGISTER, CONVERSATION_CREATE, CONVERSATION_RENAME, CONVERSATION_DELETE,
 *          CONVERSATION_CLEAR, USER_QUESTION, RETRIEVAL, AI_RESPONSE, API_ERROR,
 *          AUTH_FAILURE, KB_CHANGE, ADMIN_ACTION
 * Status: SUCCESS, WARNING, ERROR, FORBIDDEN
 */
function recordLog({ traceId, userId, action, module, status = 'SUCCESS', error = null, metadata = {}, ipAddress = '127.0.0.1' }) {
  try {
    const timestamp = new Date().toISOString();
    const metaStr = typeof metadata === 'object' ? JSON.stringify(metadata) : String(metadata || '');
    const errStr = error ? (typeof error === 'object' ? error.message || JSON.stringify(error) : String(error)) : null;
    const finalTraceId = traceId || generateTraceId();

    const stmt = db.prepare(`
      INSERT INTO production_logs (timestamp, trace_id, user_id, action, module, status, error, metadata, ip_address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    stmt.run(
      timestamp,
      finalTraceId,
      userId || 'ANONYMOUS',
      action,
      module,
      status,
      errStr,
      metaStr,
      ipAddress
    );

    // Also output structured JSON in production console
    const logObj = {
      timestamp,
      trace_id: finalTraceId,
      user: userId || 'ANONYMOUS',
      action,
      module,
      status,
      error: errStr,
      ip: ipAddress
    };
    if (status === 'ERROR' || status === 'FORBIDDEN') {
      console.error(`[PROD-LOG] ${JSON.stringify(logObj)}`);
    } else {
      console.log(`[PROD-LOG] ${JSON.stringify(logObj)}`);
    }

    return finalTraceId;
  } catch (err) {
    console.error('[Logger] Failed to write log:', err.message);
    return traceId || 'trc_err';
  }
}

/**
 * Express middleware to attach traceId to every incoming request
 */
function traceMiddleware(req, res, next) {
  const incomingTrace = req.headers['x-trace-id'];
  req.traceId = incomingTrace || generateTraceId();
  res.setHeader('X-Trace-Id', req.traceId);
  next();
}

/**
 * Query structured logs
 */
function queryLogs({ traceId, action, status, limit = 50, offset = 0 } = {}) {
  let query = 'SELECT * FROM production_logs WHERE 1=1';
  const params = [];

  if (traceId) {
    query += ' AND trace_id = ?';
    params.push(traceId);
  }
  if (action) {
    query += ' AND action = ?';
    params.push(action);
  }
  if (status) {
    query += ' AND status = ?';
    params.push(status);
  }

  query += ' ORDER BY id DESC LIMIT ? OFFSET ?';
  params.push(Number(limit) || 50, Number(offset) || 0);

  return db.prepare(query).all(...params);
}

module.exports = {
  generateTraceId,
  recordLog,
  traceMiddleware,
  queryLogs
};
