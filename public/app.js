/**
 * Zynora 2.0 Client Application Logic
 * Integrates Multi-Turn Conversation Management, Telugu User Authentication,
 * AI Response Quality Indicators, Auto-Spelling, Monitoring Dashboard, Pipeline Inspector,
 * Ingestion Modal, and Structured Trace Logging.
 */

const ADMIN_SECRET = 'zyngram-admin-secret-2026';

// Global Client State
let currentUser = {
  id: 'usr_guest',
  username: 'Guest',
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
  const isAdmin = currentUser.role === 'ADMIN';

  // Toggle admin state on body for strict UI isolation
  document.body.classList.toggle('is-admin', isAdmin);

  if (avatarLetter) {
    avatarLetter.textContent = (currentUser.username || 'U').charAt(0).toUpperCase();
  }
  if (pillName) {
    const formattedName = formatDisplayName(currentUser.username);
    pillName.textContent = formattedName;
  }
  if (pillRole) {
    pillRole.textContent = isAdmin ? '👑 ADMIN' : (currentUser.id === 'usr_guest' ? 'GUEST' : 'USER');
    pillRole.className = `user-pill-role ${isAdmin ? 'admin' : 'user'}`;
  }

  // If regular user, ensure view is strictly on the clean Chat Assistant
  if (!isAdmin) {
    const activeTab = document.querySelector('.nav-tab.active');
    if (activeTab && activeTab.getAttribute('data-tab') !== 'chat-view') {
      const chatTab = document.querySelector('.nav-tab[data-tab="chat-view"]');
      if (chatTab) chatTab.click();
    }
  }
}

function formatDisplayName(username) {
  if (!username || username === 'Guest' || username === 'usr_guest') return 'Guest';
  const clean = username.replace(/^usr_/, '');
  if (clean.toLowerCase() === 'admin') return 'Administrator';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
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
      <div class="message-sender">${escapeHtml(formatDisplayName(currentUser.username))}</div>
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
      ${currentUser.role === 'ADMIN' ? `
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
      ` : ''}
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
          <td><strong>${escapeHtml(formatDisplayName(l.user_id))}</strong></td>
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

  const uploadDocModalBtn = document.getElementById('uploadDocModalBtn');
  const uploadDocModal = document.getElementById('uploadDocModal');
  const closeUploadDocModalBtn = document.getElementById('closeUploadDocModalBtn');
  const uploadDocForm = document.getElementById('uploadDocForm');
  const uploadDocFileInput = document.getElementById('uploadDocFileInput');
  const uploadDocPreview = document.getElementById('uploadDocPreview');
  const submitUploadDocBtn = document.getElementById('submitUploadDocBtn');

  const editDocModal = document.getElementById('editDocModal');
  const closeEditDocModalBtn = document.getElementById('closeEditDocModalBtn');
  const editDocForm = document.getElementById('editDocForm');

  // Re-Index Button
  if (reindexBtn) {
    reindexBtn.addEventListener('click', async () => {
      try {
        const res = await fetch('/api/admin/reindex', { method: 'POST', headers: getAuthHeaders() });
        const data = await res.json();
        alert(data.message || 'Knowledge Base re-indexed successfully!');
        loadAdminDocuments();
      } catch (err) {
        alert('Re-indexing failed: ' + err.message);
      }
    });
  }

  // Add Document Modal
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

  // Upload Document File Modal (.md, .txt, .json)
  if (uploadDocModalBtn && uploadDocModal) {
    uploadDocModalBtn.addEventListener('click', () => {
      uploadDocModal.style.display = 'flex';
    });
  }

  if (closeUploadDocModalBtn && uploadDocModal) {
    closeUploadDocModalBtn.addEventListener('click', () => {
      uploadDocModal.style.display = 'none';
    });
  }

  let selectedFileContent = '';
  let selectedFileName = '';

  if (uploadDocFileInput) {
    uploadDocFileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;
      selectedFileName = file.name;
      const reader = new FileReader();
      reader.onload = (evt) => {
        selectedFileContent = evt.target.result;
        if (uploadDocPreview) {
          uploadDocPreview.value = selectedFileContent.slice(0, 1000) + (selectedFileContent.length > 1000 ? '\n...[truncated preview]' : '');
        }
        if (submitUploadDocBtn) submitUploadDocBtn.disabled = false;
      };
      reader.readAsText(file);
    });
  }

  if (uploadDocForm) {
    uploadDocForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!selectedFileContent) {
        alert('Please select a valid file first.');
        return;
      }
      const category = document.getElementById('uploadDocCategory').value.trim();

      try {
        const res = await fetch('/api/admin/upload-document', {
          method: 'POST',
          headers: getAuthHeaders(),
          body: JSON.stringify({
            fileName: selectedFileName,
            fileContent: selectedFileContent,
            category: category || undefined
          })
        });
        const data = await res.json();
        if (res.ok) {
          alert(data.message || 'File ingested successfully!');
          uploadDocModal.style.display = 'none';
          uploadDocForm.reset();
          if (uploadDocPreview) uploadDocPreview.value = '';
          if (submitUploadDocBtn) submitUploadDocBtn.disabled = true;
          loadAdminDocuments();
        } else {
          alert(data.error || 'Failed to ingest file.');
        }
      } catch (err) {
        alert('File upload error: ' + err.message);
      }
    });
  }

  // Edit Document Modal
  if (closeEditDocModalBtn && editDocModal) {
    closeEditDocModalBtn.addEventListener('click', () => {
      editDocModal.style.display = 'none';
    });
  }

  if (editDocForm) {
    editDocForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const id = document.getElementById('editDocId').value;
      const title = document.getElementById('editDocTitle').value.trim();
      const category = document.getElementById('editDocCategory').value.trim();
      const version = document.getElementById('editDocVersion').value.trim();
      const status = document.getElementById('editDocStatus').value;
      const content = document.getElementById('editDocContent').value.trim();

      try {
        const res = await fetch(`/api/admin/documents/${id}`, {
          method: 'PUT',
          headers: getAuthHeaders(),
          body: JSON.stringify({ title, category, version, status, content })
        });
        const data = await res.json();
        if (res.ok) {
          alert(data.message || 'Document updated!');
          editDocModal.style.display = 'none';
          loadAdminDocuments();
        } else {
          alert(data.error || 'Failed to update document.');
        }
      } catch (err) {
        alert('Error updating document: ' + err.message);
      }
    });
  }

  // Run Benchmark Suite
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
      tbody.innerHTML = '<tr><td colspan="7" class="text-center text-muted">Admin clearance required to inspect knowledge documents.</td></tr>';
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
        <td>${escapeHtml(d.version || '1.0')}</td>
        <td><span class="status-badge ${d.status === 'APPROVED' || d.status === 'ACTIVE' ? 'status-success' : 'status-warning'}">${d.status}</span></td>
        <td>
          <div style="display:flex; gap:6px;">
            <button class="btn-secondary btn-xs" onclick="openEditDocModal('${escapeHtml(d.id)}')">
              ✏️ Edit
            </button>
            <button class="btn-secondary btn-xs" onclick="toggleDocStatus('${escapeHtml(d.id)}', '${escapeHtml(d.status)}')">
              ${d.status === 'APPROVED' || d.status === 'ACTIVE' ? 'Archive' : 'Activate'}
            </button>
            <button class="btn-secondary btn-xs text-danger" onclick="deleteDoc('${escapeHtml(d.id)}')">
              🗑️ Delete
            </button>
          </div>
        </td>
      </tr>
    `).join('');
  } catch (err) {
    console.error('Failed to load documents:', err);
  }
}

window.openEditDocModal = async function(id) {
  try {
    const res = await fetch(`/api/admin/documents/${id}`, { headers: getAuthHeaders() });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error || 'Failed to fetch document.');
      return;
    }
    const doc = data.document;
    document.getElementById('editDocId').value = doc.id;
    document.getElementById('editDocIdDisplay').value = doc.id;
    document.getElementById('editDocTitle').value = doc.title;
    document.getElementById('editDocCategory').value = doc.category;
    document.getElementById('editDocVersion').value = doc.version || '1.0';
    document.getElementById('editDocStatus').value = doc.status || 'APPROVED';
    document.getElementById('editDocContent').value = doc.content || '';

    const editDocModal = document.getElementById('editDocModal');
    if (editDocModal) editDocModal.style.display = 'flex';
  } catch (err) {
    alert('Failed to load document for editing: ' + err.message);
  }
};

window.deleteDoc = async function(id) {
  if (!confirm(`Are you sure you want to delete document ${id} and all its indexed chunks?`)) return;
  try {
    const res = await fetch(`/api/admin/documents/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (res.ok) {
      alert(data.message || 'Document deleted!');
      loadAdminDocuments();
    } else {
      alert(data.error || 'Failed to delete document.');
    }
  } catch (err) {
    alert('Delete error: ' + err.message);
  }
};

window.toggleDocStatus = async function(id, currentStatus) {
  const newStatus = (currentStatus === 'APPROVED' || currentStatus === 'ACTIVE') ? 'ARCHIVED' : 'APPROVED';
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
    const res = await fetch('/api/test/eval-15', { headers: getAuthHeaders() });
    const data = await res.json();

    if (!res.ok) {
      alert(data.error || 'Evaluation suite requires Administrator privileges.');
      return;
    }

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
// 9. COMPREHENSIVE USER & ADMIN AUTH MODAL
// ==========================================

function showAuthBanner(message, type = 'error', htmlContent = null) {
  const banner = document.getElementById('authNotification');
  if (!banner) return;
  banner.className = `form-notification-banner ${type}`;
  if (htmlContent) {
    banner.innerHTML = htmlContent;
  } else {
    banner.textContent = message;
  }
  banner.style.display = 'flex';
}

function clearAuthBanner() {
  const banner = document.getElementById('authNotification');
  if (banner) {
    banner.style.display = 'none';
    banner.textContent = '';
  }
}

function setupPasswordToggles() {
  document.querySelectorAll('.btn-toggle-pwd').forEach(btn => {
    btn.onclick = (e) => {
      e.preventDefault();
      const targetId = btn.getAttribute('data-target');
      const input = document.getElementById(targetId);
      if (!input) return;
      if (input.type === 'password') {
        input.type = 'text';
        btn.innerHTML = '👁️‍🗨️';
        btn.title = 'Hide password';
      } else {
        input.type = 'password';
        btn.innerHTML = '👁️';
        btn.title = 'Show password';
      }
    };
  });
}

function setupModals() {
  // Initialize Password Show/Hide Toggles
  setupPasswordToggles();

  const authModalBtn = document.getElementById('authModalBtn');
  const authModal = document.getElementById('authModal');
  const closeAuthModalBtn = document.getElementById('closeAuthModalBtn');

  if (authModalBtn && authModal) {
    authModalBtn.addEventListener('click', () => {
      clearAuthBanner();
      authModal.style.display = 'flex';
    });
  }

  if (closeAuthModalBtn && authModal) {
    closeAuthModalBtn.addEventListener('click', () => {
      authModal.style.display = 'none';
    });
  }

  // Portal Switcher: User vs Admin
  const portalUserBtn = document.getElementById('portalUserBtn');
  const portalAdminBtn = document.getElementById('portalAdminBtn');
  const userAuthSection = document.getElementById('userAuthSection');
  const adminAuthSection = document.getElementById('adminAuthSection');

  if (portalUserBtn && portalAdminBtn && userAuthSection && adminAuthSection) {
    portalUserBtn.addEventListener('click', () => {
      clearAuthBanner();
      portalUserBtn.classList.add('active');
      portalAdminBtn.classList.remove('active');
      userAuthSection.style.display = 'block';
      adminAuthSection.style.display = 'none';
    });

    portalAdminBtn.addEventListener('click', () => {
      clearAuthBanner();
      portalAdminBtn.classList.add('active');
      portalUserBtn.classList.remove('active');
      adminAuthSection.style.display = 'block';
      userAuthSection.style.display = 'none';
    });
  }

  // --- USER AUTHENTICATION TABS & FORMS ---
  const userSignInTab = document.getElementById('userSignInTab');
  const userRegisterTab = document.getElementById('userRegisterTab');
  const userForgotTab = document.getElementById('userForgotTab');
  const toUserForgotLink = document.getElementById('toUserForgotLink');

  const userSignInForm = document.getElementById('userSignInForm');
  const userRegisterForm = document.getElementById('userRegisterForm');
  const userForgotForm = document.getElementById('userForgotForm');

  function selectUserSubtab(tabName) {
    clearAuthBanner();
    [userSignInTab, userRegisterTab, userForgotTab].forEach(t => t?.classList.remove('active'));
    [userSignInForm, userRegisterForm, userForgotForm].forEach(f => { if (f) f.style.display = 'none'; });

    if (tabName === 'signin') {
      userSignInTab?.classList.add('active');
      if (userSignInForm) userSignInForm.style.display = 'flex';
    } else if (tabName === 'register') {
      userRegisterTab?.classList.add('active');
      if (userRegisterForm) userRegisterForm.style.display = 'flex';
      document.getElementById('userRegStep1').style.display = 'block';
      document.getElementById('userRegStep2').style.display = 'none';
    } else if (tabName === 'forgot') {
      userForgotTab?.classList.add('active');
      if (userForgotForm) userForgotForm.style.display = 'flex';
      document.getElementById('userForgotStep1').style.display = 'block';
      document.getElementById('userForgotStep2').style.display = 'none';
    }
  }

  if (userSignInTab) userSignInTab.addEventListener('click', () => selectUserSubtab('signin'));
  if (userRegisterTab) userRegisterTab.addEventListener('click', () => selectUserSubtab('register'));
  if (userForgotTab) userForgotTab.addEventListener('click', () => selectUserSubtab('forgot'));
  if (toUserForgotLink) toUserForgotLink.addEventListener('click', (e) => { e.preventDefault(); selectUserSubtab('forgot'); });

  // User Sign In Submit
  if (userSignInForm) {
    userSignInForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthBanner();
      const identifier = document.getElementById('userLoginIdentifier').value.trim();
      const password = document.getElementById('userLoginPassword').value;
      const success = await executeLogin(identifier, password, 'USER');
      if (success && authModal) authModal.style.display = 'none';
    });
  }

  // User Registration: Send OTP
  const userSendOtpBtn = document.getElementById('userSendOtpBtn');
  if (userSendOtpBtn) {
    userSendOtpBtn.addEventListener('click', async () => {
      clearAuthBanner();
      const username = document.getElementById('userRegUsername').value.trim();
      const email = document.getElementById('userRegEmail').value.trim();
      const password = document.getElementById('userRegPassword').value;
      const confirmPassword = document.getElementById('userRegConfirmPassword')?.value;

      if (!username || !email || !password || !confirmPassword) {
        showAuthBanner('Please enter username, email, create password, and confirm password.');
        return;
      }

      if (password.length < 6) {
        showAuthBanner('Password must be at least 6 characters long.');
        return;
      }

      if (password !== confirmPassword) {
        showAuthBanner('Passwords do not match! Please make sure Create Password and Confirm Password are identical.');
        return;
      }

      userSendOtpBtn.disabled = true;
      userSendOtpBtn.textContent = 'Sending Verification Code...';

      try {
        const res = await fetch('/api/auth/send-verification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, purpose: 'REGISTER', role: 'USER' })
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.smtpNotConfigured) {
            let bannerHtml = `
              <div style="width: 100%;">
                <div style="font-weight: 600; margin-bottom: 6px;">⚠️ Email SMTP Not Configured on Server</div>
                <div style="font-size: 0.8rem; margin-bottom: 8px; line-height: 1.4;">${escapeHtml(data.error)}</div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap; margin-top: 6px;">
                  <button type="button" class="btn-banner-action google" id="bannerGoogleDirectBtn">🚀 Sign In Directly with Google (1-Click)</button>
                  <button type="button" class="btn-banner-action primary" id="bannerConfigSmtpBtn">⚙️ Configure Gmail SMTP</button>
                  ${data.devFallbackCode ? `<button type="button" class="btn-banner-action fallback" id="bannerUseCodeBtn" data-code="${data.devFallbackCode}">⚡ Auto-Fill Code (${data.devFallbackCode})</button>` : ''}
                </div>
              </div>
            `;
            showAuthBanner('', 'error', bannerHtml);

            document.getElementById('bannerConfigSmtpBtn')?.addEventListener('click', () => {
              const card = document.getElementById('smtpQuickSetupCard');
              if (card) {
                card.style.display = 'block';
                card.scrollIntoView({ behavior: 'smooth' });
              }
            });

            document.getElementById('bannerGoogleDirectBtn')?.addEventListener('click', () => {
              const card = document.getElementById('googleUserCard');
              if (card) {
                card.style.display = 'block';
                const emailInp = document.getElementById('googleUserEmailInput');
                if (emailInp) emailInp.value = email;
                const nameInp = document.getElementById('googleUserNameInput');
                if (nameInp) nameInp.value = username;
                card.scrollIntoView({ behavior: 'smooth' });
              }
            });

            document.getElementById('bannerUseCodeBtn')?.addEventListener('click', (e) => {
              const code = e.currentTarget.getAttribute('data-code');
              document.getElementById('userRegStep1').style.display = 'none';
              document.getElementById('userRegStep2').style.display = 'block';
              document.getElementById('userOtpSentMsg').textContent = `6-digit verification code ready for: ${email}`;
              document.getElementById('userRegOtp').value = code;
              showAuthBanner(`Verification code (${code}) filled! Click "Verify Email & Create Account" below.`, 'success');
            });
            return;
          }

          showAuthBanner(data.error || 'Failed to send verification code.');
          return;
        }

        showAuthBanner(data.message || `Verification code sent to ${email}`, 'success');
        document.getElementById('userRegStep1').style.display = 'none';
        document.getElementById('userRegStep2').style.display = 'block';
        document.getElementById('userOtpSentMsg').textContent = `6-digit code dispatched to: ${email}`;
        document.getElementById('userRegOtp').value = '';
      } catch (err) {
        showAuthBanner('Network error while requesting verification code.');
      } finally {
        userSendOtpBtn.disabled = false;
        userSendOtpBtn.innerHTML = '<span>✉️</span> Send 6-Digit Email Verification Code';
      }
    });
  }

  const userBackToStep1Btn = document.getElementById('userBackToStep1Btn');
  if (userBackToStep1Btn) {
    userBackToStep1Btn.addEventListener('click', () => {
      document.getElementById('userRegStep1').style.display = 'block';
      document.getElementById('userRegStep2').style.display = 'none';
    });
  }

  // User Registration: Submit OTP & Register
  if (userRegisterForm) {
    userRegisterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthBanner();
      const username = document.getElementById('userRegUsername').value.trim();
      const email = document.getElementById('userRegEmail').value.trim();
      const password = document.getElementById('userRegPassword').value;
      const confirmPassword = document.getElementById('userRegConfirmPassword')?.value;
      const code = document.getElementById('userRegOtp').value.trim();

      if (password !== confirmPassword) {
        showAuthBanner('Passwords do not match! Please verify your password confirmation.');
        return;
      }

      if (!code) {
        showAuthBanner('Please enter the 6-digit verification code.');
        return;
      }

      try {
        const res = await fetch('/api/auth/verify-and-register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password, code, role: 'USER' })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Failed to verify email and create account.');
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
        showAuthBanner('Network error during registration.');
      }
    });
  }

  // User Forgot Password: Send Reset OTP
  const userSendResetOtpBtn = document.getElementById('userSendResetOtpBtn');
  if (userSendResetOtpBtn) {
    userSendResetOtpBtn.addEventListener('click', async () => {
      clearAuthBanner();
      const email = document.getElementById('userForgotEmail').value.trim();
      if (!email) {
        showAuthBanner('Please enter your registered email address.');
        return;
      }

      userSendResetOtpBtn.disabled = true;
      userSendResetOtpBtn.textContent = 'Sending Reset Code...';

      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.smtpNotConfigured && data.devFallbackCode) {
            let bannerHtml = `
              <div style="width: 100%;">
                <div style="font-weight: 600; margin-bottom: 6px;">⚠️ Email SMTP Not Configured on Server</div>
                <div style="font-size: 0.8rem; margin-bottom: 8px;">${escapeHtml(data.error)}</div>
                <div style="display: flex; gap: 8px; flex-wrap: wrap;">
                  <button type="button" class="btn-banner-action fallback" id="bannerForgotUseCodeBtn" data-code="${data.devFallbackCode}">⚡ Auto-Fill Reset Code (${data.devFallbackCode})</button>
                  <button type="button" class="btn-banner-action primary" id="bannerForgotConfigSmtpBtn">⚙️ Configure Gmail SMTP</button>
                </div>
              </div>
            `;
            showAuthBanner('', 'error', bannerHtml);

            document.getElementById('bannerForgotUseCodeBtn')?.addEventListener('click', (e) => {
              const code = e.currentTarget.getAttribute('data-code');
              document.getElementById('userForgotStep1').style.display = 'none';
              document.getElementById('userForgotStep2').style.display = 'block';
              const msgEl = document.getElementById('userForgotOtpSentMsg');
              if (msgEl) msgEl.textContent = `Reset code ready for: ${email}`;
              document.getElementById('userForgotOtp').value = code;
              showAuthBanner(`Reset code (${code}) filled! Enter your new password below.`, 'success');
            });

            document.getElementById('bannerForgotConfigSmtpBtn')?.addEventListener('click', () => {
              const card = document.getElementById('smtpQuickSetupCard');
              if (card) {
                card.style.display = 'block';
                card.scrollIntoView({ behavior: 'smooth' });
              }
            });
            return;
          }

          showAuthBanner(data.error || 'Failed to send reset code.');
          return;
        }

        showAuthBanner(data.message || `Reset code dispatched to ${email}. Please check your inbox.`, 'success');
        document.getElementById('userForgotStep1').style.display = 'none';
        document.getElementById('userForgotStep2').style.display = 'block';
        const msgEl = document.getElementById('userForgotOtpSentMsg');
        if (msgEl) msgEl.textContent = `6-digit reset code dispatched to: ${email}`;
        document.getElementById('userForgotOtp').value = '';
      } catch (err) {
        showAuthBanner('Network error while requesting reset code.');
      } finally {
        userSendResetOtpBtn.disabled = false;
        userSendResetOtpBtn.innerHTML = '<span>✉️</span> Send Password Reset Code';
      }
    });
  }

  const userForgotBackBtn = document.getElementById('userForgotBackBtn');
  if (userForgotBackBtn) {
    userForgotBackBtn.addEventListener('click', () => {
      document.getElementById('userForgotStep1').style.display = 'block';
      document.getElementById('userForgotStep2').style.display = 'none';
    });
  }

  // User Forgot Password: Reset Password Submit
  if (userForgotForm) {
    userForgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthBanner();
      const email = document.getElementById('userForgotEmail').value.trim();
      const code = document.getElementById('userForgotOtp').value.trim();
      const newPassword = document.getElementById('userForgotNewPassword').value;
      const confirmPassword = document.getElementById('userForgotConfirmPassword')?.value;

      if (!code || !newPassword) {
        showAuthBanner('Please enter the reset code and new password.');
        return;
      }

      if (newPassword.length < 6) {
        showAuthBanner('New password must be at least 6 characters long.');
        return;
      }

      if (confirmPassword && newPassword !== confirmPassword) {
        showAuthBanner('Passwords do not match! Please check Confirm New Password.');
        return;
      }

      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code, newPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Failed to reset password.');
          return;
        }

        showAuthBanner('Password reset successful! Please sign in with your new password.', 'success');
        setTimeout(() => {
          selectUserSubtab('signin');
          document.getElementById('userLoginIdentifier').value = email;
        }, 1500);
      } catch (err) {
        showAuthBanner('Network error while resetting password.');
      }
    });
  }

  // Google Authentication Direct Card (User)
  const googleUserBtn = document.getElementById('googleUserBtn');
  const googleUserCard = document.getElementById('googleUserCard');
  const confirmGoogleUserBtn = document.getElementById('confirmGoogleUserBtn');
  const cancelGoogleUserBtn = document.getElementById('cancelGoogleUserBtn');

  if (googleUserBtn && googleUserCard) {
    googleUserBtn.addEventListener('click', () => {
      clearAuthBanner();
      const currentEmail = document.getElementById('userRegEmail')?.value.trim() || document.getElementById('userLoginIdentifier')?.value.trim() || 'praveenkumarbapanapalli1981@gmail.com';
      const currentName = document.getElementById('userRegUsername')?.value.trim() || 'PRAVEEN KUMAR BAPANAPALLI';

      const emailInp = document.getElementById('googleUserEmailInput');
      const nameInp = document.getElementById('googleUserNameInput');
      if (emailInp && !emailInp.value) emailInp.value = currentEmail;
      if (nameInp && !nameInp.value) nameInp.value = currentName;

      googleUserCard.style.display = googleUserCard.style.display === 'none' ? 'block' : 'none';
      if (googleUserCard.style.display === 'block') {
        googleUserCard.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  if (cancelGoogleUserBtn && googleUserCard) {
    cancelGoogleUserBtn.addEventListener('click', () => {
      googleUserCard.style.display = 'none';
    });
  }

  if (confirmGoogleUserBtn) {
    confirmGoogleUserBtn.addEventListener('click', async () => {
      clearAuthBanner();
      const email = document.getElementById('googleUserEmailInput')?.value.trim();
      const name = document.getElementById('googleUserNameInput')?.value.trim() || (email ? email.split('@')[0] : 'User');

      if (!email || !email.includes('@')) {
        showAuthBanner('Please enter a valid Google email address.');
        return;
      }

      confirmGoogleUserBtn.disabled = true;
      confirmGoogleUserBtn.textContent = 'Signing in with Google...';

      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, name, role: 'USER' })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Google authentication failed.');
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
        showAuthBanner('Google auth network error: ' + err.message);
      } finally {
        confirmGoogleUserBtn.disabled = false;
        confirmGoogleUserBtn.innerHTML = '<span>🚀</span> Sign In / Register Directly with Google';
      }
    });
  }

  // SMTP Quick Setup Card Handlers
  const smtpQuickSetupCard = document.getElementById('smtpQuickSetupCard');
  const saveSmtpConfigBtn = document.getElementById('saveSmtpConfigBtn');
  const cancelSmtpConfigBtn = document.getElementById('cancelSmtpConfigBtn');

  if (cancelSmtpConfigBtn && smtpQuickSetupCard) {
    cancelSmtpConfigBtn.addEventListener('click', () => {
      smtpQuickSetupCard.style.display = 'none';
    });
  }

  if (saveSmtpConfigBtn) {
    saveSmtpConfigBtn.addEventListener('click', async () => {
      clearAuthBanner();
      const gmailUser = document.getElementById('smtpConfigGmailUser')?.value.trim();
      const gmailAppPassword = document.getElementById('smtpConfigGmailPass')?.value.trim();

      if (!gmailUser || !gmailAppPassword) {
        showAuthBanner('Please enter both your Gmail sender address and 16-letter App Password.');
        return;
      }

      saveSmtpConfigBtn.disabled = true;
      saveSmtpConfigBtn.textContent = 'Saving Credentials...';

      try {
        const res = await fetch('/api/auth/save-smtp-config', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ gmailUser, gmailAppPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Failed to save SMTP configuration.');
          return;
        }

        showAuthBanner(data.message || 'Gmail SMTP configured successfully! Real email delivery is now active.', 'success');
        if (smtpQuickSetupCard) smtpQuickSetupCard.style.display = 'none';
      } catch (err) {
        showAuthBanner('Failed to save SMTP config: ' + err.message);
      } finally {
        saveSmtpConfigBtn.disabled = false;
        saveSmtpConfigBtn.textContent = 'Save & Enable Real Email Dispatch';
      }
    });
  }

  // --- ADMIN AUTHENTICATION TABS & FORMS ---
  const adminSignInTab = document.getElementById('adminSignInTab');
  const adminRegisterTab = document.getElementById('adminRegisterTab');
  const adminSecretTab = document.getElementById('adminSecretTab');
  const adminForgotTab = document.getElementById('adminForgotTab');

  const adminSignInForm = document.getElementById('adminSignInForm');
  const adminRegisterForm = document.getElementById('adminRegisterForm');
  const adminSecretForm = document.getElementById('adminSecretForm');
  const adminForgotForm = document.getElementById('adminForgotForm');

  function selectAdminSubtab(tabName) {
    clearAuthBanner();
    [adminSignInTab, adminRegisterTab, adminSecretTab, adminForgotTab].forEach(t => t?.classList.remove('active'));
    [adminSignInForm, adminRegisterForm, adminSecretForm, adminForgotForm].forEach(f => { if (f) f.style.display = 'none'; });

    if (tabName === 'signin') {
      adminSignInTab?.classList.add('active');
      if (adminSignInForm) adminSignInForm.style.display = 'flex';
    } else if (tabName === 'register') {
      adminRegisterTab?.classList.add('active');
      if (adminRegisterForm) adminRegisterForm.style.display = 'flex';
      document.getElementById('adminRegStep1').style.display = 'block';
      document.getElementById('adminRegStep2').style.display = 'none';
    } else if (tabName === 'secret') {
      adminSecretTab?.classList.add('active');
      if (adminSecretForm) adminSecretForm.style.display = 'flex';
    } else if (tabName === 'forgot') {
      adminForgotTab?.classList.add('active');
      if (adminForgotForm) adminForgotForm.style.display = 'flex';
      document.getElementById('adminForgotStep1').style.display = 'block';
      document.getElementById('adminForgotStep2').style.display = 'none';
    }
  }

  if (adminSignInTab) adminSignInTab.addEventListener('click', () => selectAdminSubtab('signin'));
  if (adminRegisterTab) adminRegisterTab.addEventListener('click', () => selectAdminSubtab('register'));
  if (adminSecretTab) adminSecretTab.addEventListener('click', () => selectAdminSubtab('secret'));
  if (adminForgotTab) adminForgotTab.addEventListener('click', () => selectAdminSubtab('forgot'));

  // Admin Sign In Submit
  if (adminSignInForm) {
    adminSignInForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthBanner();
      const identifier = document.getElementById('adminLoginIdentifier').value.trim();
      const password = document.getElementById('adminLoginPassword').value;
      const success = await executeLogin(identifier, password, 'ADMIN');
      if (success && authModal) authModal.style.display = 'none';
    });
  }

  // Google Authentication Direct Card (Admin)
  const googleAdminBtn = document.getElementById('googleAdminBtn');
  const googleAdminCard = document.getElementById('googleAdminCard');
  const confirmGoogleAdminBtn = document.getElementById('confirmGoogleAdminBtn');
  const cancelGoogleAdminBtn = document.getElementById('cancelGoogleAdminBtn');

  if (googleAdminBtn && googleAdminCard) {
    googleAdminBtn.addEventListener('click', () => {
      clearAuthBanner();
      const emailInp = document.getElementById('googleAdminEmailInput');
      if (emailInp && !emailInp.value) {
        emailInp.value = document.getElementById('adminRegEmail')?.value.trim() || 'praveenkumarbapanapalli1981@gmail.com';
      }
      googleAdminCard.style.display = googleAdminCard.style.display === 'none' ? 'block' : 'none';
      if (googleAdminCard.style.display === 'block') {
        googleAdminCard.scrollIntoView({ behavior: 'smooth' });
      }
    });
  }

  if (cancelGoogleAdminBtn && googleAdminCard) {
    cancelGoogleAdminBtn.addEventListener('click', () => {
      googleAdminCard.style.display = 'none';
    });
  }

  if (confirmGoogleAdminBtn) {
    confirmGoogleAdminBtn.addEventListener('click', async () => {
      clearAuthBanner();
      const email = document.getElementById('googleAdminEmailInput')?.value.trim();
      const adminSecret = document.getElementById('googleAdminSecretInput')?.value.trim() || ADMIN_SECRET;

      if (!email || !email.includes('@')) {
        showAuthBanner('Please enter administrator Google email.');
        return;
      }

      confirmGoogleAdminBtn.disabled = true;
      confirmGoogleAdminBtn.textContent = 'Authorizing Administrator...';

      try {
        const res = await fetch('/api/auth/google', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email,
            name: email.split('@')[0],
            role: 'ADMIN',
            adminSecret
          })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Administrator Google authorization denied.');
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
        showAuthBanner('Admin Google auth error: ' + err.message);
      } finally {
        confirmGoogleAdminBtn.disabled = false;
        confirmGoogleAdminBtn.innerHTML = '<span>👑</span> Authorize Administrator with Google';
      }
    });
  }

  // Admin Secret Passkey Form Submit
  if (adminSecretForm) {
    adminSecretForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthBanner();
      const adminSecret = document.getElementById('adminDirectSecretInput').value.trim();

      try {
        const res = await fetch('/api/auth/admin-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminSecret })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Invalid Admin Secret Key.');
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
        showAuthBanner('Admin clearance error: ' + err.message);
      }
    });
  }

  // Admin Registration: Send OTP
  const adminSendOtpBtn = document.getElementById('adminSendOtpBtn');
  if (adminSendOtpBtn) {
    adminSendOtpBtn.addEventListener('click', async () => {
      clearAuthBanner();
      const username = document.getElementById('adminRegUsername').value.trim();
      const email = document.getElementById('adminRegEmail').value.trim();
      const password = document.getElementById('adminRegPassword').value;
      const confirmPassword = document.getElementById('adminRegConfirmPassword')?.value;
      const adminSecret = document.getElementById('adminRegSecret').value.trim();

      if (!username || !email || !password || !confirmPassword || !adminSecret) {
        showAuthBanner('Please fill in username, email, password, confirm password, and Admin Passkey.');
        return;
      }

      if (password.length < 6) {
        showAuthBanner('Admin password must be at least 6 characters.');
        return;
      }

      if (password !== confirmPassword) {
        showAuthBanner('Admin passwords do not match! Please check password confirmation.');
        return;
      }

      adminSendOtpBtn.disabled = true;
      adminSendOtpBtn.textContent = 'Sending Verification Code...';

      try {
        const res = await fetch('/api/auth/send-verification', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, purpose: 'REGISTER', role: 'ADMIN', adminSecret })
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.smtpNotConfigured && data.devFallbackCode) {
            let bannerHtml = `
              <div style="width: 100%;">
                <div style="font-weight: 600; margin-bottom: 6px;">⚠️ Email Delivery Notice</div>
                <div style="font-size: 0.8rem; margin-bottom: 8px;">${escapeHtml(data.error)}</div>
                <button type="button" class="btn-banner-action fallback" id="bannerAdminUseCodeBtn" data-code="${data.devFallbackCode}">⚡ Auto-Fill Admin Code (${data.devFallbackCode})</button>
              </div>
            `;
            showAuthBanner('', 'error', bannerHtml);
            document.getElementById('bannerAdminUseCodeBtn')?.addEventListener('click', (e) => {
              const code = e.currentTarget.getAttribute('data-code');
              document.getElementById('adminRegStep1').style.display = 'none';
              document.getElementById('adminRegStep2').style.display = 'block';
              document.getElementById('adminOtpSentMsg').textContent = `Admin authorization code ready for: ${email}`;
              document.getElementById('adminRegOtp').value = code;
              showAuthBanner(`Admin code (${code}) filled! Click "Complete Administrator Registration".`, 'success');
            });
            return;
          }
          showAuthBanner(data.error || 'Failed to send admin verification code.');
          return;
        }

        showAuthBanner(data.message || `Admin authorization code dispatched to ${email}`, 'success');
        document.getElementById('adminRegStep1').style.display = 'none';
        document.getElementById('adminRegStep2').style.display = 'block';
        const msgEl = document.getElementById('adminOtpSentMsg');
        if (msgEl) msgEl.textContent = `6-digit code dispatched to: ${email}`;
        document.getElementById('adminRegOtp').value = '';
      } catch (err) {
        showAuthBanner('Network error requesting admin OTP.');
      } finally {
        adminSendOtpBtn.disabled = false;
        adminSendOtpBtn.innerHTML = '<span>✉️</span> Verify Passkey & Send Admin OTP';
      }
    });
  }

  const adminBackToStep1Btn = document.getElementById('adminBackToStep1Btn');
  if (adminBackToStep1Btn) {
    adminBackToStep1Btn.addEventListener('click', () => {
      document.getElementById('adminRegStep1').style.display = 'block';
      document.getElementById('adminRegStep2').style.display = 'none';
    });
  }

  // Admin Forgot Password Handlers
  const adminSendResetOtpBtn = document.getElementById('adminSendResetOtpBtn');
  if (adminSendResetOtpBtn) {
    adminSendResetOtpBtn.addEventListener('click', async () => {
      clearAuthBanner();
      const email = document.getElementById('adminForgotEmail').value.trim();
      if (!email) {
        showAuthBanner('Please enter the administrator email address.');
        return;
      }

      adminSendResetOtpBtn.disabled = true;
      adminSendResetOtpBtn.textContent = 'Sending Reset Code...';

      try {
        const res = await fetch('/api/auth/forgot-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email })
        });
        const data = await res.json();
        if (!res.ok) {
          if (data.smtpNotConfigured && data.devFallbackCode) {
            let bannerHtml = `
              <div style="width: 100%;">
                <div style="font-weight: 600; margin-bottom: 6px;">⚠️ Email Delivery Notice</div>
                <div style="font-size: 0.8rem; margin-bottom: 8px;">${escapeHtml(data.error)}</div>
                <button type="button" class="btn-banner-action fallback" id="bannerAdminForgotUseCodeBtn" data-code="${data.devFallbackCode}">⚡ Auto-Fill Admin Reset Code (${data.devFallbackCode})</button>
              </div>
            `;
            showAuthBanner('', 'error', bannerHtml);
            document.getElementById('bannerAdminForgotUseCodeBtn')?.addEventListener('click', (e) => {
              const code = e.currentTarget.getAttribute('data-code');
              document.getElementById('adminForgotStep1').style.display = 'none';
              document.getElementById('adminForgotStep2').style.display = 'block';
              const msgEl = document.getElementById('adminForgotOtpSentMsg');
              if (msgEl) msgEl.textContent = `Admin reset code ready for: ${email}`;
              document.getElementById('adminForgotOtp').value = code;
              showAuthBanner(`Admin reset code (${code}) filled! Enter new password below.`, 'success');
            });
            return;
          }
          showAuthBanner(data.error || 'Failed to send admin reset code.');
          return;
        }

        showAuthBanner(data.message || `Reset code dispatched to ${email}`, 'success');
        document.getElementById('adminForgotStep1').style.display = 'none';
        document.getElementById('adminForgotStep2').style.display = 'block';
        const msgEl = document.getElementById('adminForgotOtpSentMsg');
        if (msgEl) msgEl.textContent = `6-digit reset code dispatched to: ${email}`;
        document.getElementById('adminForgotOtp').value = '';
      } catch (err) {
        showAuthBanner('Network error requesting admin reset code.');
      } finally {
        adminSendResetOtpBtn.disabled = false;
        adminSendResetOtpBtn.innerHTML = '<span>✉️</span> Send Admin Reset Code';
      }
    });
  }

  const adminForgotBackBtn = document.getElementById('adminForgotBackBtn');
  if (adminForgotBackBtn) {
    adminForgotBackBtn.addEventListener('click', () => {
      document.getElementById('adminForgotStep1').style.display = 'block';
      document.getElementById('adminForgotStep2').style.display = 'none';
    });
  }

  if (adminForgotForm) {
    adminForgotForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthBanner();
      const email = document.getElementById('adminForgotEmail').value.trim();
      const code = document.getElementById('adminForgotOtp').value.trim();
      const newPassword = document.getElementById('adminForgotNewPassword').value;
      const confirmPassword = document.getElementById('adminForgotConfirmPassword')?.value;

      if (!code || !newPassword) {
        showAuthBanner('Please enter code and new password.');
        return;
      }
      if (newPassword.length < 6) {
        showAuthBanner('Password must be at least 6 characters.');
        return;
      }
      if (confirmPassword && newPassword !== confirmPassword) {
        showAuthBanner('Admin passwords do not match! Please check password confirmation.');
        return;
      }

      try {
        const res = await fetch('/api/auth/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, code, newPassword })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Failed to reset password.');
          return;
        }

        showAuthBanner('Admin password updated successfully. Please sign in.', 'success');
        selectAdminSubtab('signin');
        document.getElementById('adminLoginIdentifier').value = email;
      } catch (err) {
        showAuthBanner('Network error resetting admin password.');
      }
    });
  }

  // Admin Registration Submit
  if (adminRegisterForm) {
    adminRegisterForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAuthBanner();
      const username = document.getElementById('adminRegUsername').value.trim();
      const email = document.getElementById('adminRegEmail').value.trim();
      const password = document.getElementById('adminRegPassword').value;
      const confirmPassword = document.getElementById('adminRegConfirmPassword')?.value;
      const adminSecret = document.getElementById('adminRegSecret').value.trim();
      const code = document.getElementById('adminRegOtp').value.trim();

      if (password !== confirmPassword) {
        showAuthBanner('Admin passwords do not match! Please check password confirmation.');
        return;
      }

      try {
        const res = await fetch('/api/auth/verify-and-register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, email, password, code, role: 'ADMIN', adminSecret })
        });
        const data = await res.json();
        if (!res.ok) {
          showAuthBanner(data.error || 'Admin registration failed.');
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
        showAuthBanner('Network error during admin registration.');
      }
    });
  }

  // Device Modal Handlers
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

async function executeLogin(username, password, expectedRole) {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password, expectedRole })
    });
    const data = await res.json();
    if (!res.ok) {
      showAuthBanner(data.error || 'Invalid credentials.');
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
    showAuthBanner('Connection error during login.');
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
