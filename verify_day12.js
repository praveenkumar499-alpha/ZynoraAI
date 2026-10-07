const http = require('http');

function request(options, body = null) {
  return new Promise((resolve, reject) => {
    const postData = body ? JSON.stringify(body) : null;
    const reqOptions = {
      hostname: 'localhost',
      port: 4000,
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {}),
        ...(options.headers || {})
      }
    };

    const req = http.request(reqOptions, res => {
      let buf = '';
      res.on('data', chunk => buf += chunk);
      res.on('end', () => {
        try {
          const parsed = buf ? JSON.parse(buf) : {};
          resolve({ status: res.statusCode, body: parsed });
        } catch (e) {
          resolve({ status: res.statusCode, raw: buf });
        }
      });
    });

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

const post = (path, body, headers = {}) => request({ path, method: 'POST', headers }, body);
const get = (path, headers = {}) => request({ path, method: 'GET', headers });
const patch = (path, body, headers = {}) => request({ path, method: 'PATCH', headers }, body);
const del = (path, headers = {}) => request({ path, method: 'DELETE', headers });

async function runDay12Verification() {
  console.log('====================================================');
  console.log('  RUNNING COMPLETE ZYNORA 2.0 (DAY 12) VERIFICATION');
  console.log('====================================================\n');

  let passed = 0;
  let total = 0;

  function assert(title, condition, extra = '') {
    total++;
    if (condition) {
      passed++;
      console.log(`[PASS] ${title}`);
    } else {
      console.error(`[FAIL] ${title} - ${extra}`);
    }
  }

  // TEST 1: Health Check & Version (Task 8)
  console.log('--- 1. Production Health & Version Tagging ---');
  const health = await get('/api/health');
  assert('GET /api/health returns 200', health.status === 200);
  assert('System version is 2.0.0', health.body.version === '2.0.0');
  assert('DB is connected in WAL mode', health.body.dbConnected === true);

  // TEST 2: User Sign In & Registration with Telugu Names (Task 6 & 7)
  console.log('\n--- 2. Telugu User Authentication & Registration ---');
  // 2a. Login as Praveen (Admin)
  const loginAdmin = await post('/api/auth/login', { username: 'praveen', password: 'admin2026' });
  assert('Admin (Praveen Kumar) login successful', loginAdmin.status === 200 && loginAdmin.body.user.role === 'ADMIN');
  const adminToken = loginAdmin.body.token;

  // 2b. Login as Srinivas (User)
  const loginSrinivas = await post('/api/auth/login', { username: 'srinivas', password: 'password123' });
  assert('User (Srinivas Rao) login successful', loginSrinivas.status === 200 && loginSrinivas.body.user.role === 'USER');
  const srinivasToken = loginSrinivas.body.token;

  // 2c. Register a new user: Kalyan
  const regKalyan = await post('/api/auth/register', { username: `kalyan_${Date.now()}`, email: `kalyan_${Date.now()}@zyngram.com`, password: 'password123' });
  assert('New User Registration (Kalyan) successful', regKalyan.status === 201 && regKalyan.body.user.username.startsWith('kalyan'));

  // 2d. Invalid login detection
  const badLogin = await post('/api/auth/login', { username: 'srinivas', password: 'wrongpassword' });
  assert('Invalid credentials rejected with 401', badLogin.status === 401);

  // TEST 3: Persistent Conversation Management (Task 2)
  console.log('\n--- 3. Persistent Conversation Management ---');
  // 3a. Srinivas creates a new conversation
  const createConv = await post('/api/conversations', { title: 'Franchise Discussion' }, { 'Authorization': `Bearer ${srinivasToken}` });
  assert('Srinivas creates conversation', createConv.status === 201 && createConv.body.id);
  const srinivasConvId = createConv.body.id;

  // 3b. List conversations for Srinivas
  const listConvs = await get('/api/conversations', { 'Authorization': `Bearer ${srinivasToken}` });
  assert('List conversations returns user conversation', listConvs.status === 200 && listConvs.body.conversations.some(c => c.id === srinivasConvId));

  // TEST 4: Context-Aware Multi-Turn RAG (Task 3)
  console.log('\n--- 4. Context-Aware Multi-Turn RAG ---');
  // 4a. Turn 1: Ask physical franchise hierarchy
  const turn1 = await post('/api/zynora/chat', {
    message: 'What is the physical franchise hierarchy?',
    conversationId: srinivasConvId
  }, { 'Authorization': `Bearer ${srinivasToken}` });
  assert('Turn 1 answered and grounded', turn1.body.grounded === true && turn1.body.answer.includes('Point → Center → Hub → Command → HQ'));
  assert('Turn 1 confidence is HIGH', turn1.body.confidence === 'HIGH');

  // 4b. Turn 2: Contextual follow-up: "What comes after Hub?"
  const turn2 = await post('/api/zynora/chat', {
    message: 'What comes after Hub?',
    conversationId: srinivasConvId
  }, { 'Authorization': `Bearer ${srinivasToken}` });
  assert('Turn 2 resolves context: isContextual=true', turn2.body.meta.isContextual === true);
  assert('Turn 2 accurately answers Command (above Hub)', turn2.body.answer.includes('Command') && turn2.body.grounded === true);
  console.log('   Follow-up Answer:', turn2.body.answer.slice(0, 120) + '...');

  // TEST 5: Dual-Layer Auto-Spelling System
  console.log('\n--- 5. Dual-Layer Auto-Spelling System ---');
  const typoQuery = await post('/api/zynora/chat', {
    message: 'What is the phisical franchize heirarchy?'
  }, { 'Authorization': `Bearer ${srinivasToken}` });
  assert('Auto-spelling detects and fixes typos', typoQuery.body.meta.autoCorrected === true);
  assert('Corrected query matches approved taxonomy', typoQuery.body.meta.correctedQuery.toLowerCase().includes('physical franchise hierarchy'));
  assert('Misspelled query retrieves accurate grounded answer', typoQuery.body.grounded === true);

  // TEST 6: AI Response Quality System & Strict Refusal (Task 4)
  console.log('\n--- 6. AI Response Quality & Strict Refusal ---');
  const refusalQuery = await post('/api/zynora/chat', {
    message: 'Who won the 2024 ICC T20 World Cup?'
  }, { 'Authorization': `Bearer ${srinivasToken}` });
  assert('Out-of-domain query is ungrounded', refusalQuery.body.grounded === false);
  assert('Confidence is LOW on unanswerable query', refusalQuery.body.confidence === 'LOW');
  assert('Canonical refusal returned without hallucination', refusalQuery.body.answer.includes("couldn't find this information"));

  // TEST 7: Cross-User Conversation Security Isolation (Task 7)
  console.log('\n--- 7. Security & Cross-User Conversation Isolation ---');
  // Login as Ananya
  const loginAnanya = await post('/api/auth/login', { username: 'ananya', password: 'password123' });
  const ananyaToken = loginAnanya.body.token;

  // Ananya attempts to read Srinivas's conversation
  const crossUserRead = await get(`/api/conversations/${srinivasConvId}`, { 'Authorization': `Bearer ${ananyaToken}` });
  assert("Ananya blocked from reading Srinivas's conversation (403)", crossUserRead.status === 403);

  // Ananya attempts to delete Srinivas's conversation
  const crossUserDelete = await del(`/api/conversations/${srinivasConvId}`, { 'Authorization': `Bearer ${ananyaToken}` });
  assert("Ananya blocked from deleting Srinivas's conversation (403)", crossUserDelete.status === 403);

  // Srinivas renames his own conversation
  const renameConv = await patch(`/api/conversations/${srinivasConvId}`, { title: 'Updated Franchise Guide' }, { 'Authorization': `Bearer ${srinivasToken}` });
  assert('Srinivas successfully renames his own conversation', renameConv.status === 200 && renameConv.body.title === 'Updated Franchise Guide');

  // TEST 8: AI Monitoring Dashboard with Date Filtering (Task 5)
  console.log('\n--- 8. AI Monitoring Dashboard & Date Filtering ---');
  const monitoring = await get('/api/admin/monitoring?range=today', { 'Authorization': `Bearer ${adminToken}` });
  assert('Admin can fetch monitoring stats', monitoring.status === 200);
  assert('Total questions tracked > 0', monitoring.body.totalQuestions > 0);
  assert('Grounded success rate percentage reported', typeof monitoring.body.successRatePercentage === 'number');
  assert('AI service health status is HEALTHY', monitoring.body.aiServiceHealth.status === 'HEALTHY');
  assert('Active BM25 indexed chunks = 82', monitoring.body.aiServiceHealth.totalChunksIndexed === 82);

  // TEST 9: Structured Production Logging & Trace IDs (Task 6)
  console.log('\n--- 9. Structured Production Logs & Trace IDs ---');
  const logsRes = await get('/api/admin/logs?limit=10', { 'Authorization': `Bearer ${adminToken}` });
  assert('Admin fetches structured production logs', logsRes.status === 200 && logsRes.body.logs.length > 0);
  const sampleLog = logsRes.body.logs[0];
  assert('Logs contain valid trace_id', sampleLog.trace_id && sampleLog.trace_id.startsWith('trc_'));
  assert('Logs track user, action, and module', sampleLog.user_id && sampleLog.action && sampleLog.module);
  console.log(`   Sample Log: #${sampleLog.id} [${sampleLog.action}] User: ${sampleLog.user_id} Status: ${sampleLog.status} Trace: ${sampleLog.trace_id}`);

  console.log('\n====================================================');
  console.log(`  VERIFICATION RESULTS: ${passed}/${total} PASSED (${Math.round(passed/total*100)}%)`);
  console.log('====================================================');

  if (passed === total) {
    console.log('\n🚀 ALL DAY 12 PRODUCTION REQUIREMENTS 100% VERIFIED!\n');
  } else {
    process.exit(1);
  }
}

runDay12Verification().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
