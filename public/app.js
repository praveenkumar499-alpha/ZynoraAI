/**
 * Zynora 2.0 Client Application Logic
 * Integrates Multi-Turn Conversation Management, Telugu User Authentication,
 * AI Response Quality Indicators, Auto-Spelling, Monitoring Dashboard, Pipeline Inspector,
 * Ingestion Modal, and Structured Trace Logging.
 */

const ADMIN_SECRET = 'zyngram-admin-secret-2026';

// Global Client State
let currentUser = {
  id: 'usr_srinivas',
  username: 'srinivas',
  role: 'USER',
  token: null
};

let currentConversationId = null;
let currentDashboardRange = 'all';

document.addEventListener('DOMContentLoaded', () => {
  // 0. Force purge stale PWA caches
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
      for (const reg of registrations) {
        reg.update();
      }
    });
    if ('caches' in window) {
      caches.keys().then(keys => {
        keys.forEach(k => {
          if (k !== 'zynora-cache-v2.0.0') caches.delete(k);
        });
      });
    }
  }

  // 1. Initialize Auth from localStorage or Default
  initUserSession();

  // 2. Setup Navigation Tabs
  setupTabNavigation();

  // 3. Setup Conversation Sessions Management (Task 2)
  setupConversationManagement();

  // 4. Setup Chat Submission & Quick Prompts
  setupChatHandlers();

  // 5. Setup Monitoring Dashboard (Task 5)
  setupMonitoringDashboard();

  // 6. Setup Production Logs (Task 6)
  setupProductionLogs();

  // 7. Setup Pipeline Inspector
  setupInspector();

  // 8. Setup Knowledge Base Admin & Eval Suite
  setupAdminAndEval();

  // 9. Setup Authentication & Device Modals
  setupModals();
});

// ==========================================
// 1. AUTHENTICATION & USER SESSION
// ==========================================

function initUserSession() {
  const savedUser = localStorage.getItem('zynora_user');
  const savedToken = localStorage.getItem('zynora_token');

  if (savedUser) {
    try {
      currentUser = JSON.parse(savedUser);
      currentUser.token = savedToken || null;
    } catch (e) {
      console.warn('Failed to parse saved user:', e);
    }
  }

  updateUserUi();
  loadConversations();
}

function updateUserUi() {
  const avatarLetter = document.getElementById('userAvatarLetter');
  const pillName = document.getElementById('userPillName');
  const pillRole = document.getElementById('userPillRole');

  if (avatarLetter) {
    avatarLetter.textContent = (currentUser.username || 'U').charAt(0).toUpperCase();
  }
  if (pillName) {
    const formattedName = getTeluguDisplayName(currentUser.username);
    pillName.textContent = formattedName;
  }
  if (pillRole) {
    pillRole.textContent = currentUser.role || 'USER';
    pillRole.className = `user-pill-role ${currentUser.role === 'ADMIN' ? 'admin' : 'user'}`;
  }
}

function getTeluguDisplayName(username) {
  if (!username) return 'User';
  const clean = username.replace(/^usr_/, '').toLowerCase();
  const map = {
    'praveen': 'Praveen Kumar',
    'srinivas': 'Srinivas Rao',
    'ananya': 'Ananya Reddy',
    'venkat': 'Venkat Kalyan',
    'admin': 'Praveen Kumar (Admin)'
  };
  return map[clean] || username;
}

function getAuthHeaders() {
  const headers = { 'Content-Type': 'application/json' };
  if (currentUser.token) {
    headers['Authorization'] = `Bearer ${currentUser.token}`;
  } else if (currentUser.role === 'ADMIN') {
    headers['Authorization'] = `Bearer ${ADMIN_SECRET}`;
  }
  headers['x-zyngram-user'] = currentUser.id || currentUser.username;
  return headers;
}

// ==========================================
// 2. TAB NAVIGATION
// ==========================================

function setupTabNavigation() {
  const navTabs = document.querySelectorAll('.nav-tab');
  const tabContents = document.querySelectorAll('.tab-content');

  navTabs.forEach(tab => {
    tab.addEventListener('click', () => {
      navTabs.forEach(t => t.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      tab.classList.add('active');
      const targetId = tab.getAttribute('data-tab');
      const targetContent = document.getElementById(targetId);
      if (targetContent) {
        targetContent.classList.add('active');
      }

      // Auto-load tab data on view switch
      if (targetId === 'monitoring-view') loadMonitoringMetrics(currentDashboardRange);
      if (targetId === 'logs-view') loadProductionLogs();
      if (targetId === 'admin-view') loadAdminDocuments();
      if (targetId === 'inspect-view') runInspection();
    });
  });
}

// ==========================================
// 3. CONVERSATION MANAGEMENT (TASK 2 & 7)
// ==========================================

function setupConversationManagement() {
  const newChatBtn = document.getElementById('newChatBtn');
  const renameConvBtn = document.getElementById('renameConvBtn');
  const clearChatBtn = document.getElementById('clearChatBtn');
  const deleteConvBtn = document.getElementById('deleteConvBtn');

  if (newChatBtn) {
    newChatBtn.addEventListener('click', () => createNewConversation());
  }

  if (renameConvBtn) {
    renameConvBtn.addEventListener('click', () => {
      if (!currentConversationId) return;
      const currentTitle = document.getElementById('activeConvTitle').textContent;
      const newTitle = prompt('Enter new conversation title:', currentTitle);
      if (newTitle && newTitle.trim()) {
        renameConversation(currentConversationId, newTitle.trim());
      }
    });
  }

  if (clearChatBtn) {
    clearChatBtn.addEventListener('click', () => {
      if (!currentConversationId) return;
      if (confirm('Clear all messages in this conversation session?')) {
        clearConversation(currentConversationId);
      }
    });
  }

  if (deleteConvBtn) {
    deleteConvBtn.addEventListener('click', () => {
      if (!currentConversationId) return;
      if (confirm('Delete this conversation session permanently?')) {
        deleteConversation(currentConversationId);
      }
    });
  }
}

async function loadConversations() {
  const listEl = document.getElementById('conversationList');
  if (!listEl) return;

  try {
    const res = await fetch('/api/conversations', { headers: getAuthHeaders() });
    if (!res.ok) {
      listEl.innerHTML = '<div class="empty-conv-placeholder text-danger">Failed to load conversations.</div>';
      return;
    }

    const data = await res.json();
    const convs = data.conversations || [];

    if (convs.length === 0) {
      listEl.innerHTML = '<div class="empty-conv-placeholder">No conversations yet.<br>Click <strong>+ New</strong> to start!</div>';
      await createNewConversation('General Consultation');
      return;
    }

    listEl.innerHTML = convs.map(c => {
      const activeClass = c.id === currentConversationId ? 'active' : '';
      const dateStr = formatDateTime(c.updated_at);
      return `
        <div class="conv-item ${activeClass}" data-id="${c.id}">
          <div class="conv-info">
            <span class="conv-title">${escapeHtml(c.title)}</span>
            <span class="conv-time">${dateStr}</span>
          </div>
          <div class="conv-actions">
            <button class="conv-action-btn btn-rename-conv" title="Rename" data-id="${c.id}">✏️</button>
            <button class="conv-action-btn btn-del-conv" title="Delete" data-id="${c.id}">✕</button>
          </div>
        </div>
      `;
    }).join('');

    // Attach item click listeners
    listEl.querySelectorAll('.conv-item').forEach(el => {
      el.addEventListener('click', (e) => {
        if (e.target.closest('.conv-action-btn')) return;
        const id = el.getAttribute('data-id');
        selectConversation(id);
      });
    });

    listEl.querySelectorAll('.btn-rename-conv').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const item = btn.closest('.conv-item');
        const title = item.querySelector('.conv-title').textContent;
        const newTitle = prompt('Rename conversation:', title);
        if (newTitle && newTitle.trim()) {
          renameConversation(id, newTitle.trim());
        }
      });
    });

    listEl.querySelectorAll('.btn-del-conv').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        if (confirm('Delete this conversation?')) {
          deleteConversation(id);
        }
      });
    });

    // If no conversation currently selected, select first
    if (!currentConversationId && convs.length > 0) {
      selectConversation(convs[0].id);
    }
  } catch (err) {
    console.error('Error loading conversations:', err);
  }
}

async function createNewConversation(defaultTitle = 'New Conversation') {
  try {
    const res = await fetch('/api/conversations', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ title: defaultTitle })
    });
    const conv = await res.json();
    currentConversationId = conv.id;
    await loadConversations();
    selectConversation(conv.id);
  } catch (err) {
    console.error('Error creating conversation:', err);
  }
}

async function selectConversation(convId) {
  currentConversationId = convId;
  const activeTitle = document.getElementById('activeConvTitle');
  const activeIdEl = document.getElementById('activeConvId');
  const chatMessages = document.getElementById('chatMessages');

  // Highlight active in sidebar
  document.querySelectorAll('.conv-item').forEach(el => {
    el.classList.toggle('active', el.getAttribute('data-id') === convId);
  });

  try {
    const res = await fetch(`/api/conversations/${convId}`, { headers: getAuthHeaders() });
    if (res.status === 403) {
      alert("Unauthorized: A user cannot access another user's conversation.");
      return;
    }
    if (!res.ok) return;

    const data = await res.json();
    const conv = data.conversation;
    const messages = data.messages || [];

    if (activeTitle) activeTitle.textContent = conv.title;
    if (activeIdEl) activeIdEl.textContent = `• ID: ${conv.id.slice(0, 14)}...`;

    // Render message history
    if (chatMessages) {
      chatMessages.innerHTML = '';
      if (messages.length === 0) {
        renderWelcomeMessage();
      } else {
        messages.forEach(m => {
          if (m.role === 'user') {
            appendUserMessage(m.content);
          } else {
            appendAssistantMessage({
              answer: m.content,
              sources: m.sources,
              grounded: Boolean(m.grounded),
              confidence: m.confidence,
              meta: { latencyMs: m.latency_ms, traceId: m.trace_id }
            });
          }
        });
      }
      chatMessages.scrollTop = chatMessages.scrollHeight;
    }
  } catch (err) {
    console.error('Error selecting conversation:', err);
  }
}

async function renameConversation(convId, newTitle) {
  try {
    const res = await fetch(`/api/conversations/${convId}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ title: newTitle })
    });
    if (res.ok) {
      loadConversations();
      if (currentConversationId === convId) {
        document.getElementById('activeConvTitle').textContent = newTitle;
      }
    }
  } catch (err) {
    console.error('Failed to rename conversation:', err);
  }
}

async function deleteConversation(convId) {
  try {
    const res = await fetch(`/api/conversations/${convId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (res.ok) {
      currentConversationId = null;
      loadConversations();
    }
  } catch (err) {
    console.error('Failed to delete conversation:', err);
  }
}

async function clearConversation(convId) {
  try {
    const res = await fetch(`/api/conversations/${convId}/clear`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (res.ok) {
      selectConversation(convId);
    }
  } catch (err) {
    console.error('Failed to clear conversation:', err);
  }
}

function renderWelcomeMessage() {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return;
  chatMessages.innerHTML = `
    <div class="message system-message">
      <div class="message-avatar">
        <img src="icon.svg" width="28" height="28" alt="Z" />
      </div>
      <div class="message-content">
        <div class="message-sender">Zynora 2.0</div>
        <div class="message-text">
          Hello! I am <strong>Zynora 2.0</strong>, your official internal Zyngram Knowledge Intelligence assistant.
          I feature <strong>persistent multi-turn conversations</strong>, <strong>context-aware follow-up resolution</strong>, <strong>dual-layer auto-spelling</strong>, and a strict <strong>AI response quality system</strong>.
        </div>
        <div class="message-meta">
          <span class="meta-badge">Verified Official Records</span>
          <span class="meta-badge">Strict Accuracy</span>
          <span class="meta-badge">Multi-Turn Context Active</span>
        </div>
      </div>
    </div>
  `;
}

// ==========================================
// 4. CHAT HANDLERS & MESSAGE RENDERING
// ==========================================

function setupChatHandlers() {
  const chatForm = document.getElementById('chatForm');
  const chatInput = document.getElementById('chatInput');
  const promptBtns = document.querySelectorAll('.prompt-btn');
  const togglePromptsHeader = document.getElementById('togglePromptsHeader');
  const promptsAccordionBody = document.getElementById('promptsAccordionBody');

  if (togglePromptsHeader && promptsAccordionBody) {
    togglePromptsHeader.addEventListener('click', () => {
      const isVisible = promptsAccordionBody.style.display !== 'none';
      promptsAccordionBody.style.display = isVisible ? 'none' : 'flex';
      togglePromptsHeader.querySelector('.accordion-arrow').textContent = isVisible ? '▶' : '▼';
    });
  }

  promptBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const query = btn.getAttribute('data-query');
      if (query && chatInput) {
        chatInput.value = query;
        sendChatMessage(query);
      }
    });
  });

  if (chatForm) {
    chatForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const message = (chatInput.value || '').trim();
      if (!message) return;
      chatInput.value = '';
      sendChatMessage(message);
    });
  }
}

async function sendChatMessage(query) {
  // If no conversation currently active, create one first
  if (!currentConversationId) {
    await createNewConversation('Chat Session');
  }

  appendUserMessage(query);
  const typingIndicator = appendTypingIndicator();

  try {
    const res = await fetch('/api/zynora/chat', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({
        message: query,
        conversationId: currentConversationId
      })
    });

    if (typingIndicator) typingIndicator.remove();

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      appendAssistantMessage({
        answer: errData.error || 'Failed to process question with server.',
        grounded: false,
        confidence: 'LOW',
        sources: []
      });
      return;
    }

    const data = await res.json();
    appendAssistantMessage(data);

    // Refresh conversation list in sidebar to update title & timestamp
    loadConversations();
  } catch (err) {
    if (typingIndicator) typingIndicator.remove();
    appendAssistantMessage({
      answer: 'Network connectivity error. Please ensure the Zynora server is running.',
      grounded: false,
      confidence: 'LOW',
      sources: []
    });
  }
}

function appendUserMessage(text) {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return;

  const msgDiv = document.createElement('div');
  msgDiv.className = 'message user-message';
  msgDiv.innerHTML = `
    <div class="message-avatar">${(currentUser.username || 'U').charAt(0).toUpperCase()}</div>
    <div class="message-content">
      <div class="message-sender">${escapeHtml(getTeluguDisplayName(currentUser.username))}</div>
      <div class="message-text">${escapeHtml(text)}</div>
    </div>
  `;
  chatMessages.appendChild(msgDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function appendTypingIndicator() {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return null;

  const typingDiv = document.createElement('div');
  typingDiv.className = 'message assistant-message typing-indicator-msg';
  typingDiv.innerHTML = `
    <div class="message-avatar"><img src="icon.svg" width="28" height="28" alt="Z" /></div>
    <div class="message-content">
      <div class="message-text text-muted">Thinking & retrieving verified records...</div>
    </div>
  `;
  chatMessages.appendChild(typingDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
  return typingDiv;
}

function appendAssistantMessage(data) {
  const chatMessages = document.getElementById('chatMessages');
  if (!chatMessages) return;

  const isGrounded = Boolean(data.grounded);
  const confidence = (data.confidence || (isGrounded ? 'HIGH' : 'LOW')).toUpperCase();
  const latency = data.meta?.latencyMs ? `${data.meta.latencyMs} ms` : '';
  const traceId = data.meta?.traceId ? data.meta.traceId.slice(0, 14) + '...' : '';

  // Auto-corrected Spelling Banner
  let spellNoticeHtml = '';
  if (data.meta?.autoCorrected && data.meta?.correctedQuery) {
    spellNoticeHtml = `
      <div class="autocorrect-notice">
        <span>💡</span>
        <span>Auto-corrected query: <strong>${escapeHtml(data.meta.correctedQuery)}</strong></span>
      </div>
    `;
  }

  // Context-Aware Follow-up Banner
  let contextNoticeHtml = '';
  if (data.meta?.isContextual && data.meta?.contextTopic) {
    contextNoticeHtml = `
      <div class="context-notice">
        <span>🔗</span>
        <span>Context Resolved: <strong>${escapeHtml(data.meta.contextTopic)}</strong></span>
      </div>
    `;
  }

  // Confidence Pill Styling
  let confidenceClass = 'confidence-high';
  if (confidence === 'MEDIUM') confidenceClass = 'confidence-medium';
  if (confidence === 'LOW') confidenceClass = 'confidence-low';

  // Sources Accordion HTML
  let sourcesHtml = '';
  if (data.sources && data.sources.length > 0) {
    sourcesHtml = `
      <div class="sources-container">
        <div class="sources-header" onclick="this.nextElementSibling.classList.toggle('hidden')">
          <span>📚 Verified Sources (${data.sources.length})</span>
          <span style="font-size:0.7rem; opacity:0.7;">▼ click to inspect</span>
        </div>
        <div class="source-chips">
          ${data.sources.map(s => `
            <div class="source-chip">
              <strong>${escapeHtml(s.id)}</strong> — ${escapeHtml(s.title || '')} (${escapeHtml(s.section || '')})
            </div>
          `).join('')}
        </div>
      </div>
    `;
  }

  const msgDiv = document.createElement('div');
  msgDiv.className = 'message assistant-message';
  msgDiv.innerHTML = `
    <div class="message-avatar"><img src="icon.svg" width="28" height="28" alt="Z" /></div>
    <div class="message-content">
      <div class="message-sender">Zynora 2.0</div>
      ${spellNoticeHtml}
      ${contextNoticeHtml}
      <div class="message-text">${formatMessageText(data.answer)}</div>
      <div class="message-meta">
        <span class="meta-badge ${isGrounded ? 'grounded' : 'ungrounded'}">
          ${isGrounded ? '✓ Grounded' : '✗ Canonical Refusal'}
        </span>
        <span class="meta-badge ${confidenceClass}">
          Confidence: ${confidence}
        </span>
        ${latency ? `<span class="meta-badge latency-badge">⚡ ${latency}</span>` : ''}
        ${traceId ? `<span class="meta-badge trace-pill" title="Trace ID: ${escapeHtml(data.meta?.traceId || '')}">ID: ${traceId}</span>` : ''}
      </div>
      ${sourcesHtml}
    </div>
  `;

  chatMessages.appendChild(msgDiv);
  chatMessages.scrollTop = chatMessages.scrollHeight;
}

function formatMessageText(text) {
  if (!text) return '';
  return escapeHtml(text)
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\n/g, '<br>');
}

// ==========================================
// 5. AI MONITORING DASHBOARD (TASK 5)
// ==========================================

function setupMonitoringDashboard() {
  const refreshBtn = document.getElementById('refreshDashboardBtn');
  const dateBtns = document.querySelectorAll('.date-btn');

  if (refreshBtn) {
    refreshBtn.addEventListener('click', () => loadMonitoringMetrics(currentDashboardRange));
  }

  dateBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      dateBtns.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentDashboardRange = btn.getAttribute('data-range') || 'all';
      loadMonitoringMetrics(currentDashboardRange);
    });
  });
}

async function loadMonitoringMetrics(range = 'all') {
  try {
    const res = await fetch(`/api/admin/monitoring?range=${range}`, { headers: getAuthHeaders() });
    if (!res.ok) return;

    const data = await res.json();

    // 1. Update KPI counters
    const convsEl = document.getElementById('metricTotalConvs');
    const qEl = document.getElementById('metricTotalQuestions');
    const succEl = document.getElementById('metricSuccessRate');
    const latEl = document.getElementById('metricAvgLatency');
    const refEl = document.getElementById('metricRefusalCount');
    const secEl = document.getElementById('metricSecurityViolations');

    if (convsEl) convsEl.textContent = data.totalConversations;
    if (qEl) qEl.textContent = data.totalQuestions;
    if (succEl) succEl.textContent = `${data.successRatePercentage}%`;
    if (latEl) latEl.textContent = `${data.averageResponseTimeMs} ms`;
    if (refEl) refEl.textContent = data.noAnswerResponses;
    if (secEl) secEl.textContent = data.securityViolations || 0;

    // 2. Timeline Activity Chart
    renderTimelineChart(data.dailyTimeline || []);

    // 3. AI Service Health Widget
    renderServiceHealth(data.aiServiceHealth);

    // 4. Top FAQs
    renderTopFaqs(data.topFaqs || []);

    // 5. Knowledge Categories
    renderKnowledgeCategories(data.knowledgeCategories || []);
  } catch (err) {
    console.error('Failed to load monitoring metrics:', err);
  }
}

function renderTimelineChart(timeline) {
  const container = document.getElementById('timelineContainer');
  if (!container) return;

  if (timeline.length === 0) {
    container.innerHTML = '<div class="empty-state-muted">No query activity recorded for selected date filter.</div>';
    return;
  }

  const maxVal = Math.max(...timeline.map(t => t.count), 1);
  container.innerHTML = timeline.map(t => {
    const heightPct = Math.max(12, Math.round((t.count / maxVal) * 100));
    const shortDate = t.date.slice(5); // MM-DD
    return `
      <div class="timeline-bar-col">
        <div class="bar-fill" style="height: ${heightPct}%;" title="${t.date}: ${t.count} questions"></div>
        <span class="bar-date">${shortDate}</span>
      </div>
    `;
  }).join('');
}

function renderServiceHealth(health) {
  if (!health) return;
  const chunksEl = document.getElementById('healthChunksCount');
  const vocabEl = document.getElementById('healthVocabSize');
  const memoryEl = document.getElementById('healthMemory');
  const uptimeEl = document.getElementById('healthUptime');

  if (chunksEl) chunksEl.textContent = `${health.totalChunksIndexed} Chunks`;
  if (vocabEl) vocabEl.textContent = `${health.activeVocabularySize} Terms`;
  if (memoryEl) memoryEl.textContent = `${health.heapUsedMb} MB`;
  if (uptimeEl) uptimeEl.textContent = `${health.uptimeSeconds} s`;
}

function renderTopFaqs(faqs) {
  const tbody = document.getElementById('topFaqsBody');
  if (!tbody) return;

  if (faqs.length === 0) {
    tbody.innerHTML = '<tr><td colspan="4" class="text-center text-muted">No query records in range.</td></tr>';
    return;
  }

  tbody.innerHTML = faqs.map(f => {
    const groundedPct = Math.round((f.grounded_rate || 0) * 100);
    return `
      <tr>
        <td><strong>${escapeHtml(f.query)}</strong></td>
        <td><span class="badge-tag">${f.frequency}</span></td>
        <td><span class="status-badge ${groundedPct > 50 ? 'status-success' : 'status-warning'}">${groundedPct}%</span></td>
        <td>${Number(f.avg_latency || 0).toFixed(1)} ms</td>
      </tr>
    `;
  }).join('');
}

function renderKnowledgeCategories(categories) {
  const container = document.getElementById('categoryBarsList');
  if (!container) return;

  if (categories.length === 0) {
    container.innerHTML = '<div class="text-muted">No active categories.</div>';
    return;
  }

  const maxChunks = Math.max(...categories.map(c => c.chunk_count), 1);
  container.innerHTML = categories.map(c => {
    const pct = Math.round((c.chunk_count / maxChunks) * 100);
    return `
      <div class="cat-bar-item">
        <div class="cat-bar-labels">
          <span>${escapeHtml(c.category)}</span>
          <span class="text-muted">${c.chunk_count} chunks (${pct}%)</span>
        </div>
        <div class="cat-bar-track">
          <div class="cat-bar-fill" style="width: ${pct}%;"></div>
        </div>
      </div>
    `;
  }).join('');
}

// ==========================================
// 6. PRODUCTION LOGS (TASK 6)
// ==========================================

function setupProductionLogs() {
  const refreshBtn = document.getElementById('refreshLogsBtn');
  const actionFilter = document.getElementById('logActionFilter');
  const statusFilter = document.getElementById('logStatusFilter');
  const searchInput = document.getElementById('logTraceSearch');

  if (refreshBtn) refreshBtn.addEventListener('click', () => loadProductionLogs());
  if (actionFilter) actionFilter.addEventListener('change', () => loadProductionLogs());
  if (statusFilter) statusFilter.addEventListener('change', () => loadProductionLogs());
  if (searchInput) searchInput.addEventListener('input', () => loadProductionLogs());
}

async function loadProductionLogs() {
  const tbody = document.getElementById('logsTableBody');
  const actionFilter = document.getElementById('logActionFilter')?.value || '';
  const statusFilter = document.getElementById('logStatusFilter')?.value || '';
  const search = document.getElementById('logTraceSearch')?.value.trim() || '';

  if (!tbody) return;

  try {
    let url = `/api/admin/logs?limit=50`;
    if (actionFilter) url += `&action=${encodeURIComponent(actionFilter)}`;
    if (statusFilter) url += `&status=${encodeURIComponent(statusFilter)}`;
    if (search) url += `&traceId=${encodeURIComponent(search)}`;

    const res = await fetch(url, { headers: getAuthHeaders() });
    if (!res.ok) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-danger">Admin access required to view logs.</td></tr>';
      return;
    }

    const data = await res.json();
    const logs = data.logs || [];

    if (logs.length === 0) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">No log entries matched criteria.</td></tr>';
      return;
    }

    tbody.innerHTML = logs.map(l => {
      let statusClass = 'status-success';
      if (l.status === 'WARNING') statusClass = 'status-warning';
      if (l.status === 'ERROR') statusClass = 'status-error';
      if (l.status === 'FORBIDDEN') statusClass = 'status-forbidden';

      const shortTime = (l.timestamp || '').slice(11, 19);
      const shortTrace = (l.trace_id || '').slice(0, 16);
      const detail = l.error || l.metadata || '—';

      return `
        <tr>
          <td><span class="font-mono text-muted">${shortTime}</span></td>
          <td><span class="font-mono text-cyan" title="${escapeHtml(l.trace_id)}">${shortTrace}..</span></td>
          <td><strong>${escapeHtml(getTeluguDisplayName(l.user_id))}</strong></td>
          <td><span class="badge-tag">${escapeHtml(l.action)}</span></td>
          <td>${escapeHtml(l.module)}</td>
          <td><span class="status-badge ${statusClass}">${l.status}</span></td>
          <td><small class="text-muted">${escapeHtml(String(detail).slice(0, 70))}</small></td>
        </tr>
      `;
    }).join('');
  } catch (err) {
    console.error('Failed to load production logs:', err);
  }
}

// ==========================================
// 7. PIPELINE INSPECTOR
// ==========================================

function setupInspector() {
  const inspectForm = document.getElementById('inspectForm');
  if (inspectForm) {
    inspectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runInspection();
    });
  }
}

async function runInspection() {
  const input = document.getElementById('inspectInput');
  const resultsDiv = document.getElementById('inspectResults');
  if (!input || !resultsDiv) return;

  const query = (input.value || '').trim();
  if (!query) return;

  resultsDiv.style.display = 'block';
  resultsDiv.innerHTML = '<div class="text-muted text-center" style="padding:20px;">Tracing internal BM25 execution pipeline...</div>';

  try {
    const res = await fetch('/api/zynora/inspect', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ message: query })
    });
    const data = await res.json();

    resultsDiv.innerHTML = `
      <div class="inspect-card">
        <div class="inspect-stats-row">
          <div class="inspect-stat"><strong>Query Tokens:</strong> <code>${(data.queryTokens || []).join(', ')}</code></div>
          <div class="inspect-stat"><strong>Chunks Evaluated:</strong> ${data.totalChunksEvaluated}</div>
          <div class="inspect-stat"><strong>Confidence:</strong> <span class="badge-tag">${data.confidence}</span></div>
          <div class="inspect-stat"><strong>Latency:</strong> ${data.latencyMs} ms</div>
        </div>

        <h4 style="margin-top:16px; margin-bottom:10px;">Top Ranked Knowledge Chunks (BM25)</h4>
        <div class="ranked-chunks-list">
          ${(data.topRetrievedChunks || []).map(c => `
            <div class="ranked-chunk-item">
              <div class="chunk-header">
                <span><strong>#${c.rank} ${escapeHtml(c.documentId)}</strong> — ${escapeHtml(c.title)} (${escapeHtml(c.section)})</span>
                <span class="status-badge status-success">BM25: ${c.bm25Score}</span>
              </div>
              <p class="chunk-preview">${escapeHtml(c.contentSnippet)}</p>
            </div>
          `).join('')}
        </div>
      </div>
    `;
  } catch (err) {
    resultsDiv.innerHTML = `<div class="text-danger">Inspector failed: ${escapeHtml(err.message)}</div>`;
  }
}

// ==========================================
// 8. KNOWLEDGE BASE ADMIN & EVAL SUITE
// ==========================================

function setupAdminAndEval() {
  const reindexBtn = document.getElementById('reindexBtn');
  const runEvalBtn = document.getElementById('runEvalBtn');
  const addDocModalBtn = document.getElementById('addDocModalBtn');
  const addDocModal = document.getElementById('addDocModal');
  const closeAddDocModalBtn = document.getElementById('closeAddDocModalBtn');
  const addDocForm = document.getElementById('addDocForm');

  if (reindexBtn) {
    reindexBtn.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/admin/reindex', { method: 'POST', headers: getAuthHeaders() });
        const data = await res.json();
        alert(data.message || 'Re-indexed!');
        loadAdminDocuments();
      } catch (err) {
        alert('Re-indexing failed: ' + err.message);
      }
    });
  }

  if (addDocModalBtn && addDocModal) {
    addDocModalBtn.addEventListener('click', () => {
      addDocModal.style.display = 'flex';
    });
  }

  if (closeAddDocModalBtn && addDocModal) {
    closeAddDocModalBtn.addEventListener('click', () => {
      addDocModal.style.display = 'none';
    });
  }

  if (addDocForm) {
    addDocForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('docId').value.trim();
      const category = document.getElementById('docCategory').value.trim();
      const title = document.getElementById('docTitle').value.trim();
      const content = document.getElementById('docContent').value.trim();

      try {
        const res = await fetch('/api/admin/documents', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({ id, category, title, content })
        });
        const data = await res.json();
        if (res.ok) {
          alert(`Document ${id} successfully ingested and indexed!`);
          if (addDocModal) addDocModal.style.display = 'none';
          addDocForm.reset();
          loadAdminDocuments();
        } else {
          alert(data.error || 'Failed to ingest document.');
        }
      } catch (err) {
        alert('Error during ingestion: ' + err.message);
      }
    });
  }

  if (runEvalBtn) {
    runEvalBtn.addEventListener('click', () => runEvaluationSuite());
  }
}

async function loadAdminDocuments() {
  const tbody = document.getElementById('docsTableBody');
  if (!tbody) return;

  try {
    const res = await fetch('/api/admin/documents', { headers: getAuthHeaders() });
    if (!res.ok) {
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Admin access required to view documents.</td></tr>';
      return;
    }

    const data = await res.json();
    const docs = data.documents || [];

    tbody.innerHTML = docs.map(d => `
      <tr>
        <td><strong>${escapeHtml(d.id)}</strong></td>
        <td>${escapeHtml(d.title)}</td>
        <td><span class="badge-tag">${escapeHtml(d.category)}</span></td>
        <td>${d.chunk_count}</td>
        <td>${escapeHtml(d.version)}</td>
        <td><span class="status-badge ${d.status === 'APPROVED' ? 'status-success' : 'status-warning'}">${d.status}</span></td>
        <td>
          <button class="btn-secondary btn-xs" onclick="toggleDocStatus('${d.id}', '${d.status}')">
            ${d.status === 'APPROVED' ? 'Archive' : 'Activate'}
          </button>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Failed to load documents:', err);
  }
}

window.toggleDocStatus = async function(id, currentStatus) {
  const newStatus = currentStatus === 'APPROVED' ? 'ARCHIVED' : 'APPROVED';
  try {
    await fetch(`/api/admin/documents/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status: newStatus })
    });
    loadAdminDocuments();
  } catch (err) {
    alert('Failed to update status: ' + err.message);
  }
};

async function runEvaluationSuite() {
  const runBtn = document.getElementById('runEvalBtn');
  const scoreCard = document.getElementById('evalScoreCard');
  const scoreNumber = document.getElementById('scoreNumber');
  const scoreSub = document.getElementById('scoreSub');
  const tbody = document.getElementById('evalTableBody');

  if (runBtn) runBtn.textContent = 'Running Benchmark...';
  if (tbody) tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Executing 15 benchmark questions...</td></tr>';

  try {
    const res = await fetch('/api/test/eval-15');
    const data = await res.json();

    if (scoreCard) scoreCard.style.display = 'flex';
    if (scoreNumber) scoreNumber.textContent = `${data.scorePercentage}%`;
    if (scoreSub) scoreSub.textContent = `${data.passedCount}/${data.totalQuestions} Passed`;

    if (tbody) {
      tbody.innerHTML = data.results.map(r => `
        <tr>
          <td>#${r.id}</td>
          <td><span class="badge-tag">${escapeHtml(r.type)}</span></td>
          <td><strong>${escapeHtml(r.question)}</strong></td>
          <td>${r.expectedGrounded ? 'Grounded' : 'Refusal'}</td>
          <td>${r.actualGrounded ? 'Grounded' : 'Refusal'}</td>
          <td><span class="status-badge ${r.passed ? 'status-success' : 'status-error'}">${r.passed ? 'PASS' : 'FAIL'}</span></td>
          <td>${r.latencyMs} ms</td>
        </tr>
      `).join('');
    }
  } catch (err) {
    alert('Failed to run evaluation suite: ' + err.message);
  } finally {
    if (runBtn) runBtn.textContent = '▶ Run Complete Evaluation';
  }
}

// ==========================================
// 9. MODALS & TELUGU DEMO AUTH
// ==========================================

function setupModals() {
  const authModalBtn = document.getElementById('authModalBtn');
  const authModal = document.getElementById('authModal');
  const closeAuthModalBtn = document.getElementById('closeAuthModalBtn');
  const tabSignInBtn = document.getElementById('tabSignInBtn');
  const tabRegisterBtn = document.getElementById('tabRegisterBtn');
  const signInForm = document.getElementById('signInForm');
  const registerForm = document.getElementById('registerForm');
  const demoUserBtns = document.querySelectorAll('.demo-user-btn');

  if (authModalBtn && authModal) {
    authModalBtn.addEventListener('click', () => {
      authModal.style.display = 'flex';
    });
  }

  if (closeAuthModalBtn && authModal) {
    closeAuthModalBtn.addEventListener('click', () => {
      authModal.style.display = 'none';
    });
  }

  // 1-Click Demo Profiles (Telugu Names: Praveen, Srinivas, Ananya, Venkat)
  demoUserBtns.forEach(btn => {
    btn.addEventListener('click', async () => {
      const username = btn.getAttribute('data-username');
      const password = btn.getAttribute('data-pass');
      await executeLogin(username, password);
      if (authModal) authModal.style.display = 'none';
    });
  });

  // Switch between Sign In & Register tabs
  if (tabSignInBtn && tabRegisterBtn && signInForm && registerForm) {
    tabSignInBtn.addEventListener('click', () => {
      tabSignInBtn.classList.add('active');
      tabRegisterBtn.classList.remove('active');
      signInForm.style.display = 'flex';
      registerForm.style.display = 'none';
    });

    tabRegisterBtn.addEventListener('click', () => {
      tabRegisterBtn.classList.add('active');
      tabSignInBtn.classList.remove('active');
      signInForm.style.display = 'none';
      registerForm.style.display = 'flex';
    });
  }

  // Sign In submit
  if (signInForm) {
    signInForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('loginUsername').value.trim();
      const password = document.getElementById('loginPassword').value;
      const success = await executeLogin(username, password);
      if (success && authModal) authModal.style.display = 'none';
    });
  }

  // Register submit
  if (registerForm) {
    registerForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const username = document.getElementById('regUsername').value.trim();
      const email = document.getElementById('regEmail').value.trim();
      const password = document.getElementById('regPassword').value;
      const errorEl = document.getElementById('regError');

      try {
        const res = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password })
        });
        const data = await res.json();
        if (!res.ok) {
          if (errorEl) {
            errorEl.style.display = 'block';
            errorEl.textContent = data.error || 'Registration failed.';
          }
          return;
        }

        currentUser = { ...data.user, token: data.token };
        localStorage.setItem('zynora_user', JSON.stringify(currentUser));
        localStorage.setItem('zynora_token', data.token);

        updateUserUi();
        currentConversationId = null;
        loadConversations();
        if (authModal) authModal.style.display = 'none';
      } catch (err) {
        if (errorEl) {
          errorEl.style.display = 'block';
          errorEl.textContent = 'Server error during registration.';
        }
      }
    });
  }

  // Device Modal
  const deviceAccessBtn = document.getElementById('deviceAccessBtn');
  const deviceModal = document.getElementById('deviceModal');
  const closeDeviceModalBtn = document.getElementById('closeDeviceModalBtn');
  const networkUrlsList = document.getElementById('networkUrlsList');

  if (deviceAccessBtn && deviceModal) {
    deviceAccessBtn.addEventListener('click', async () => {
      deviceModal.style.display = 'flex';
      try {
        const res = await fetch('/api/network-info');
        const data = await res.json();
        if (networkUrlsList) {
          networkUrlsList.innerHTML = `
            <div style="margin-bottom:8px;"><strong>Local:</strong> <code>${data.localUrl}</code></div>
            ${(data.networkUrls || []).map(n => `
              <div style="margin-bottom:8px;"><strong>Wi-Fi (${escapeHtml(n.interface)}):</strong> <code>${n.url}</code></div>
            `).join('')}
          `;
        }
      } catch (e) {
        console.warn('Network info failed:', e);
      }
    });
  }

  if (closeDeviceModalBtn && deviceModal) {
    closeDeviceModalBtn.addEventListener('click', () => {
      deviceModal.style.display = 'none';
    });
  }
}

async function executeLogin(username, password) {
  const errorEl = document.getElementById('loginError');
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    const data = await res.json();
    if (!res.ok) {
      if (errorEl) {
        errorEl.style.display = 'block';
        errorEl.textContent = data.error || 'Invalid credentials.';
      }
      return false;
    }

    currentUser = { ...data.user, token: data.token };
    localStorage.setItem('zynora_user', JSON.stringify(currentUser));
    localStorage.setItem('zynora_token', data.token);

    updateUserUi();
    currentConversationId = null;
    loadConversations();
    return true;
  } catch (err) {
    if (errorEl) {
      errorEl.style.display = 'block';
      errorEl.textContent = 'Connection error during login.';
    }
    return false;
  }
}

// ==========================================
// HELPER UTILITIES
// ==========================================

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatDateTime(isoString) {
  if (!isoString) return '';
  try {
    const d = new Date(isoString);
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) + ' ' + d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  } catch (e) {
    return isoString;
  }
}
