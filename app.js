/* =========================================================
   DeepSleep — Interactive Logic
   - 1:1 DeepSeek Web chat workflow
   - Human Verification modal on every user prompt
   - Deep Thinking time = Human Verification duration
   - Random 0.05s–0.2s streaming in chunks of 1–3 chars
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'deepsleep_chats_v1';
  const THEME_KEY = 'deepsleep_theme_v1';

  const WHALE_SVG = `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#4D6BFE" d="M23.748 4.482c-.254-.124-.364.113-.512.234-.051.039-.094.09-.137.136-.372.397-.806.657-1.373.626-.829-.046-1.537.214-2.163.848-.133-.782-.575-1.248-1.247-1.548-.352-.156-.708-.311-.955-.65-.172-.241-.219-.51-.305-.774-.055-.16-.11-.323-.293-.35-.2-.031-.278.136-.356.276-.313.572-.434 1.202-.422 1.84.027 1.436.633 2.58 1.838 3.393.137.093.172.187.129.323-.082.28-.18.552-.266.833-.055.179-.137.217-.329.14a5.526 5.526 0 0 1-1.736-1.18c-.857-.828-1.631-1.742-2.597-2.458a11.365 11.365 0 0 0-.689-.471c-.985-.957.13-1.743.388-1.836.27-.098.093-.432-.779-.428-.872.004-1.67.295-2.687.684a3.055 3.055 0 0 1-.465.137 9.597 9.597 0 0 0-2.883-.102c-1.885.21-3.39 1.102-4.497 2.623C.082 8.606-.231 10.684.152 12.85c.403 2.284 1.569 4.175 3.36 5.653 1.858 1.533 3.997 2.284 6.438 2.14 1.482-.085 3.133-.284 4.994-1.86.47.234.962.327 1.78.397.63.059 1.236-.03 1.705-.128.735-.156.684-.837.419-.961-2.155-1.004-1.682-.595-2.113-.926 1.096-1.296 2.746-2.642 3.392-7.003.05-.347.007-.565 0-.845-.004-.17.035-.237.23-.256a4.173 4.173 0 0 0 1.545-.475c1.396-.763 1.96-2.015 2.093-3.517.02-.23-.004-.467-.247-.588zM11.581 18c-2.089-1.642-3.102-2.183-3.52-2.16-.392.024-.321.471-.235.763.09.288.207.486.371.739.114.167.192.416-.113.603-.673.416-1.842-.14-1.897-.167-1.361-.802-2.5-1.86-3.301-3.307-.774-1.393-1.224-2.887-1.298-4.482-.02-.386.093-.522.477-.592a4.696 4.696 0 0 1 1.529-.039c2.132.312 3.946 1.265 5.468 2.774.868.86 1.525 1.887 2.202 2.891.72 1.066 1.494 2.082 2.48 2.914.348.292.625.514.891.677-.802.09-2.14.11-3.054-.614zm1-6.44a.306.306 0 0 1 .415-.287.302.302 0 0 1 .2.288.306.306 0 0 1-.31.307.303.303 0 0 1-.304-.308zm3.11 1.596c-.2.081-.399.151-.59.16a1.245 1.245 0 0 1-.798-.254c-.274-.23-.47-.358-.552-.758a1.73 1.73 0 0 1 .016-.588c.07-.327-.008-.537-.239-.727-.187-.156-.426-.199-.688-.199a.559.559 0 0 1-.254-.078.253.253 0 0 1-.114-.358c.028-.054.16-.186.192-.21.356-.202.767-.136 1.146.016.352.144.618.408 1.001.782.391.451.462.576.685.914.176.265.336.537.445.848.067.195-.019.354-.25.452z"/></svg>`;

  // DOM References
  const sidebar = document.getElementById('sidebar');
  const sidebarBackdrop = document.getElementById('sidebar-backdrop');
  const sidebarCollapseBtn = document.getElementById('sidebar-collapse-btn');
  const sidebarExpandBtn = document.getElementById('sidebar-expand-btn');
  const collapsedControls = document.getElementById('collapsed-controls');
  const brandHomeBtn = document.getElementById('brand-home-btn');
  const newChatBtn = document.getElementById('new-chat-btn');
  const railNewChatBtn = document.getElementById('rail-new-chat-btn');
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const mobileNewChatBtn = document.getElementById('mobile-new-chat-btn');
  const chatHistoryList = document.getElementById('chat-history-list');
  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeIcon = document.getElementById('theme-icon');
  const themeLabel = document.getElementById('theme-label');

  const headerTitle = document.getElementById('header-title');
  const chatViewport = document.getElementById('chat-viewport');
  const welcomeHero = document.getElementById('welcome-hero');
  const messagesContainer = document.getElementById('messages-container');
  const promptInput = document.getElementById('prompt-input');
  const deepthinkToggle = document.getElementById('deepthink-toggle');
  const searchToggle = document.getElementById('search-toggle');
  const attachBtn = document.getElementById('attach-btn');
  const sendBtn = document.getElementById('send-btn');
  const sendIcon = document.getElementById('send-icon');
  const stopIcon = document.getElementById('stop-icon');

  // Modal References
  const verifyModalOverlay = document.getElementById('verify-modal-overlay');
  const verifyModalCard = document.getElementById('verify-modal-card');
  const verifyCloseBtn = document.getElementById('verify-close-btn');
  const verifyQuestionBox = document.getElementById('verify-question-box');
  const verifyAnswerInput = document.getElementById('verify-answer-input');
  const verifyErrorMsg = document.getElementById('verify-error-msg');
  const verifySubmitBtn = document.getElementById('verify-submit-btn');
  const toastEl = document.getElementById('toast');

  // Application State
  let chats = loadChats();
  let activeChatId = null;
  let deepThinkEnabled = true;
  let searchEnabled = false;

  // Pending Verification & Streaming State
  let pendingVerification = null; // { chatId, assistantMsgId, question, startTime }
  let activeStreamTimer = null;
  let activeStreamState = null; // { chatId, msgId }
  let toastTimer = null;

  // ================= Persistence =================
  function loadChats() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveChats() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(chats));
    } catch {
      // ignore storage quota errors
    }
  }

  function getActiveChat() {
    return chats.find((c) => c.id === activeChatId) || null;
  }

  // ================= Theme =================
  function initTheme() {
    const saved = localStorage.getItem(THEME_KEY);
    const theme = saved === 'dark' ? 'dark' : 'light';
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_KEY, theme);
    if (theme === 'dark') {
      themeLabel.textContent = '淺色模式';
      themeIcon.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`;
    } else {
      themeLabel.textContent = '深色模式';
      themeIcon.innerHTML = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
    }
  }

  // ================= Toast =================
  function showToast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.add('hidden');
    }, 2000);
  }

  // ================= Helpers =================
  function uid() {
    return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  function formatDuration(seconds) {
    if (seconds >= 60) {
      const mins = Math.floor(seconds / 60);
      const secs = Math.round(seconds % 60);
      return secs > 0 ? `${mins} 分 ${secs} 秒` : `${mins} 分`;
    }
    const rounded = Math.max(0.1, seconds);
    return rounded < 10
      ? `${rounded.toFixed(1).replace(/\.0$/, '')} 秒`
      : `${Math.round(rounded)} 秒`;
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function autoResizeTextarea() {
    promptInput.style.height = 'auto';
    promptInput.style.height = `${Math.min(promptInput.scrollHeight, 190)}px`;
    updateSendButtonState();
  }

  function updateSendButtonState() {
    if (activeStreamTimer) {
      sendBtn.disabled = false;
      sendIcon.classList.add('hidden');
      stopIcon.classList.remove('hidden');
      sendBtn.title = '停止生成';
      return;
    }
    sendIcon.classList.remove('hidden');
    stopIcon.classList.add('hidden');
    sendBtn.title = '發送';
    sendBtn.disabled = !promptInput.value.trim();
  }

  // ================= Sidebar Rendering =================
  function renderSidebar() {
    chatHistoryList.innerHTML = '';

    if (chats.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'history-empty';
      empty.textContent = '暫無歷史對話';
      chatHistoryList.appendChild(empty);
      return;
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const todayChats = chats.filter((c) => (c.updatedAt || c.createdAt) >= todayStart);
    const earlierChats = chats.filter((c) => (c.updatedAt || c.createdAt) < todayStart);

    const renderGroup = (label, list) => {
      if (list.length === 0) return;
      const groupTitle = document.createElement('div');
      groupTitle.className = 'history-group-label';
      groupTitle.textContent = label;
      chatHistoryList.appendChild(groupTitle);

      list.forEach((chat) => {
        const item = document.createElement('div');
        item.className = `history-item${chat.id === activeChatId ? ' active' : ''}`;
        item.dataset.id = chat.id;

        const titleSpan = document.createElement('span');
        titleSpan.className = 'history-item-title';
        titleSpan.textContent = chat.title || '新對話';

        const delBtn = document.createElement('button');
        delBtn.className = 'history-delete-btn';
        delBtn.type = 'button';
        delBtn.title = '刪除對話';
        delBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>`;
        delBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          deleteChat(chat.id);
        });

        item.appendChild(titleSpan);
        item.appendChild(delBtn);
        item.addEventListener('click', () => {
          selectChat(chat.id);
          closeMobileSidebar();
        });
        chatHistoryList.appendChild(item);
      });
    };

    renderGroup('今天', todayChats);
    renderGroup('更早', earlierChats);
  }

  function deleteChat(chatId) {
    if (activeStreamState && activeStreamState.chatId === chatId) {
      stopStreaming();
    }
    chats = chats.filter((c) => c.id !== chatId);
    saveChats();
    if (activeChatId === chatId) {
      activeChatId = null;
      renderViewport();
    }
    renderSidebar();
  }

  function selectChat(chatId) {
    if (activeStreamTimer) {
      stopStreaming();
    }
    activeChatId = chatId;
    renderSidebar();
    renderViewport();
  }

  function startNewChat() {
    if (activeStreamTimer) {
      stopStreaming();
    }
    activeChatId = null;
    renderSidebar();
    renderViewport();
    promptInput.focus();
  }

  // ================= Viewport & Messages Rendering =================
  function renderViewport() {
    const chat = getActiveChat();
    if (!chat || chat.messages.length === 0) {
      chatViewport.classList.add('is-empty');
      welcomeHero.classList.remove('hidden');
      messagesContainer.classList.add('hidden');
      headerTitle.textContent = '';
      return;
    }

    chatViewport.classList.remove('is-empty');
    welcomeHero.classList.add('hidden');
    messagesContainer.classList.remove('hidden');
    headerTitle.textContent = chat.title || '新對話';

    renderMessages(chat);
  }

  function renderMessages(chat) {
    messagesContainer.innerHTML = '';
    const inner = document.createElement('div');
    inner.className = 'messages-inner';

    chat.messages.forEach((msg) => {
      if (msg.role === 'user') {
        const row = document.createElement('div');
        row.className = 'msg-row user';
        const bubble = document.createElement('div');
        bubble.className = 'user-bubble';
        bubble.textContent = msg.content;
        row.appendChild(bubble);
        inner.appendChild(row);
      } else {
        inner.appendChild(buildAssistantRow(msg));
      }
    });

    messagesContainer.appendChild(inner);
    scrollToBottom();
  }

  function buildAssistantRow(msg) {
    const row = document.createElement('div');
    row.className = 'msg-row assistant';
    row.dataset.msgId = msg.id;

    const avatar = document.createElement('div');
    avatar.className = 'assistant-avatar';
    avatar.innerHTML = WHALE_SVG;

    const body = document.createElement('div');
    body.className = 'assistant-body';

    // Thinking Block
    if (msg.status === 'verifying') {
      const thinkBlock = document.createElement('div');
      thinkBlock.className = 'think-block open';
      thinkBlock.innerHTML = `
        <button class="think-toggle" type="button">
          <span class="think-spinner"></span>
          <span>正在深度思考（等待人機驗證）…</span>
        </button>
      `;
      body.appendChild(thinkBlock);
    } else if (msg.thinkDurationSec !== null && msg.thinkDurationSec !== undefined) {
      const thinkBlock = document.createElement('div');
      thinkBlock.className = `think-block${msg.thinkOpen ? ' open' : ''}`;
      const durationStr = formatDuration(msg.thinkDurationSec);

      const toggleBtn = document.createElement('button');
      toggleBtn.className = 'think-toggle';
      toggleBtn.type = 'button';
      toggleBtn.innerHTML = `
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="2.2"/>
          <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(30 12 12)"/>
          <ellipse cx="12" cy="12" rx="10" ry="4.2" transform="rotate(-30 12 12)"/>
        </svg>
        <span>已深度思考（用時 ${escapeHtml(durationStr)}）</span>
        <svg class="think-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      `;
      toggleBtn.addEventListener('click', () => {
        msg.thinkOpen = !msg.thinkOpen;
        thinkBlock.classList.toggle('open', msg.thinkOpen);
      });

      const thinkContent = document.createElement('div');
      thinkContent.className = 'think-content';
      thinkContent.textContent =
        msg.thinkNote ||
        `已啟動人機驗證流程。\n等待人類大腦完成思考與輸入，耗時 ${durationStr}。\n驗證通過，正在整理並流式輸出最終回答。`;

      thinkBlock.appendChild(toggleBtn);
      thinkBlock.appendChild(thinkContent);
      body.appendChild(thinkBlock);
    }

    // Answer Content
    const textEl = document.createElement('div');
    textEl.className = `assistant-text${msg.status === 'cancelled' ? ' cancelled' : ''}`;
    textEl.textContent = msg.displayedContent ?? msg.content ?? '';

    if (msg.status === 'streaming') {
      const cursor = document.createElement('span');
      cursor.className = 'streaming-cursor';
      textEl.appendChild(cursor);
    }
    body.appendChild(textEl);

    // Action Bar (when done or cancelled)
    if (msg.status === 'done' || msg.status === 'cancelled') {
      const actions = document.createElement('div');
      actions.className = 'assistant-actions';

      if (msg.status === 'done') {
        const copyBtn = document.createElement('button');
        copyBtn.className = 'action-icon-btn';
        copyBtn.type = 'button';
        copyBtn.title = '複製';
        copyBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`;
        copyBtn.addEventListener('click', () => {
          navigator.clipboard?.writeText(msg.content || '').then(() => showToast('已複製到剪貼簿'));
        });
        actions.appendChild(copyBtn);
      }

      const regenBtn = document.createElement('button');
      regenBtn.className = 'action-icon-btn';
      regenBtn.type = 'button';
      regenBtn.title = msg.status === 'cancelled' ? '重新驗證' : '重新生成';
      regenBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>${msg.status === 'cancelled' ? '<span>重新驗證</span>' : ''}`;
      regenBtn.addEventListener('click', () => regenerateAssistantMsg(msg.id));
      actions.appendChild(regenBtn);

      if (msg.status === 'done') {
        const upBtn = document.createElement('button');
        upBtn.className = `action-icon-btn${msg.feedback === 'up' ? ' active' : ''}`;
        upBtn.type = 'button';
        upBtn.title = '贊';
        upBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3"/></svg>`;
        upBtn.addEventListener('click', () => {
          msg.feedback = msg.feedback === 'up' ? null : 'up';
          saveChats();
          renderViewport();
        });

        const downBtn = document.createElement('button');
        downBtn.className = `action-icon-btn${msg.feedback === 'down' ? ' active' : ''}`;
        downBtn.type = 'button';
        downBtn.title = '踩';
        downBtn.innerHTML = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M10 15v4a3 3 0 0 0 3 3l4-9V2H5.72a2 2 0 0 0-2 1.7l-1.38 9a2 2 0 0 0 2 2.3zm7-13h2.67A2.31 2.31 0 0 1 22 4v7a2.31 2.31 0 0 1-2.33 2H17"/></svg>`;
        downBtn.addEventListener('click', () => {
          msg.feedback = msg.feedback === 'down' ? null : 'down';
          saveChats();
          renderViewport();
        });

        actions.appendChild(upBtn);
        actions.appendChild(downBtn);
      }

      body.appendChild(actions);
    }

    row.appendChild(avatar);
    row.appendChild(body);
    return row;
  }

  function scrollToBottom() {
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
  }

  // ================= Send & Human Verification Flow =================
  function handleSendPrompt() {
    if (activeStreamTimer) {
      stopStreaming();
      return;
    }

    const question = promptInput.value.trim();
    if (!question) return;

    let chat = getActiveChat();
    if (!chat) {
      chat = {
        id: uid(),
        title: question.slice(0, 26),
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
      };
      chats.unshift(chat);
      activeChatId = chat.id;
    } else {
      chat.updatedAt = Date.now();
      // Move active chat to top
      chats = [chat, ...chats.filter((c) => c.id !== chat.id)];
    }

    const userMsg = {
      id: uid(),
      role: 'user',
      content: question,
      createdAt: Date.now(),
    };

    const assistantMsg = {
      id: uid(),
      role: 'assistant',
      question,
      content: '',
      displayedContent: '',
      thinkDurationSec: null,
      thinkOpen: false,
      status: 'verifying',
      feedback: null,
      createdAt: Date.now(),
    };

    chat.messages.push(userMsg, assistantMsg);
    saveChats();

    promptInput.value = '';
    autoResizeTextarea();
    renderSidebar();
    renderViewport();

    openVerificationModal(chat.id, assistantMsg.id, question);
  }

  function regenerateAssistantMsg(msgId) {
    if (activeStreamTimer) {
      stopStreaming();
    }
    const chat = getActiveChat();
    if (!chat) return;
    const msg = chat.messages.find((m) => m.id === msgId);
    if (!msg) return;

    // Find preceding user message if question not stored
    let question = msg.question;
    if (!question) {
      const idx = chat.messages.indexOf(msg);
      for (let i = idx - 1; i >= 0; i--) {
        if (chat.messages[i].role === 'user') {
          question = chat.messages[i].content;
          break;
        }
      }
    }

    msg.content = '';
    msg.displayedContent = '';
    msg.thinkDurationSec = null;
    msg.status = 'verifying';
    msg.feedback = null;
    saveChats();
    renderViewport();

    openVerificationModal(chat.id, msg.id, question || '');
  }

  function openVerificationModal(chatId, assistantMsgId, question) {
    pendingVerification = {
      chatId,
      assistantMsgId,
      question,
      startTime: performance.now(),
    };

    verifyQuestionBox.textContent = question;
    verifyAnswerInput.value = '';
    verifyErrorMsg.classList.add('hidden');
    verifyModalOverlay.classList.remove('hidden');

    requestAnimationFrame(() => {
      verifyAnswerInput.focus();
    });
  }

  function closeVerificationModal(cancelled) {
    verifyModalOverlay.classList.add('hidden');

    if (cancelled && pendingVerification) {
      const { chatId, assistantMsgId } = pendingVerification;
      const chat = chats.find((c) => c.id === chatId);
      const msg = chat?.messages.find((m) => m.id === assistantMsgId);
      if (msg && msg.status === 'verifying') {
        msg.status = 'cancelled';
        msg.content = '人機驗證已取消，無法輸出回答。';
        msg.displayedContent = msg.content;
        saveChats();
        if (activeChatId === chatId) {
          renderViewport();
        }
      }
    }
    pendingVerification = null;
  }

  function submitVerification() {
    if (!pendingVerification) return;

    const answerText = verifyAnswerInput.value;
    if (!answerText.trim()) {
      verifyErrorMsg.classList.remove('hidden');
      verifyModalCard.classList.remove('shake');
      void verifyModalCard.offsetWidth;
      verifyModalCard.classList.add('shake');
      verifyAnswerInput.focus();
      return;
    }

    const elapsedSec = (performance.now() - pendingVerification.startTime) / 1000;
    const { chatId, assistantMsgId } = pendingVerification;

    closeVerificationModal(false);

    const chat = chats.find((c) => c.id === chatId);
    const msg = chat?.messages.find((m) => m.id === assistantMsgId);
    if (!msg) return;

    msg.thinkDurationSec = elapsedSec;
    msg.thinkOpen = false;
    msg.content = answerText;
    msg.displayedContent = '';
    msg.status = 'streaming';
    saveChats();

    if (activeChatId === chatId) {
      renderViewport();
    }

    startStreamingAnswer(chatId, assistantMsgId, answerText);
  }

  // ================= Streaming Output (0.05s–0.2s, 1–3 chars/chunk) =================
  function startStreamingAnswer(chatId, msgId, fullText) {
    const chars = Array.from(fullText); // Unicode-safe splitting
    let cursorIdx = 0;

    activeStreamState = { chatId, msgId };
    updateSendButtonState();

    const step = () => {
      const chat = chats.find((c) => c.id === chatId);
      const msg = chat?.messages.find((m) => m.id === msgId);
      if (!msg || msg.status !== 'streaming') {
        finishStreaming();
        return;
      }

      // Random chunk of 1 to 3 characters
      const chunkSize = Math.floor(Math.random() * 3) + 1;
      const nextChunk = chars.slice(cursorIdx, cursorIdx + chunkSize).join('');
      cursorIdx += chunkSize;
      msg.displayedContent = (msg.displayedContent || '') + nextChunk;

      // Update DOM incrementally for smooth performance
      if (activeChatId === chatId) {
        const row = messagesContainer.querySelector(`.msg-row[data-msg-id="${msgId}"]`);
        const textEl = row?.querySelector('.assistant-text');
        if (textEl) {
          textEl.textContent = msg.displayedContent;
          const cursorSpan = document.createElement('span');
          cursorSpan.className = 'streaming-cursor';
          textEl.appendChild(cursorSpan);
        }
        scrollToBottom();
      }

      if (cursorIdx >= chars.length) {
        msg.status = 'done';
        msg.displayedContent = msg.content;
        saveChats();
        finishStreaming();
        if (activeChatId === chatId) {
          renderViewport();
        }
        return;
      }

      // Random interval between 50ms (0.05s) and 200ms (0.2s)
      const delayMs = 50 + Math.random() * 150;
      activeStreamTimer = setTimeout(step, delayMs);
    };

    // Initial short delay (50–200ms)
    const initialDelay = 50 + Math.random() * 150;
    activeStreamTimer = setTimeout(step, initialDelay);
  }

  function finishStreaming() {
    clearTimeout(activeStreamTimer);
    activeStreamTimer = null;
    activeStreamState = null;
    updateSendButtonState();
  }

  function stopStreaming() {
    if (activeStreamState) {
      const { chatId, msgId } = activeStreamState;
      const chat = chats.find((c) => c.id === chatId);
      const msg = chat?.messages.find((m) => m.id === msgId);
      if (msg && msg.status === 'streaming') {
        msg.content = msg.displayedContent || msg.content;
        msg.status = 'done';
        saveChats();
      }
    }
    finishStreaming();
    renderViewport();
  }

  // ================= Mobile & Sidebar Controls =================
  function openMobileSidebar() {
    sidebar.classList.add('mobile-open');
    sidebarBackdrop.classList.remove('hidden');
  }

  function closeMobileSidebar() {
    sidebar.classList.remove('mobile-open');
    sidebarBackdrop.classList.add('hidden');
  }

  function collapseDesktopSidebar() {
    sidebar.classList.add('collapsed');
    collapsedControls.classList.remove('hidden');
  }

  function expandDesktopSidebar() {
    sidebar.classList.remove('collapsed');
    collapsedControls.classList.add('hidden');
  }

  // ================= Event Bindings =================
  promptInput.addEventListener('input', autoResizeTextarea);

  promptInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      handleSendPrompt();
    }
  });

  sendBtn.addEventListener('click', handleSendPrompt);

  deepthinkToggle.addEventListener('click', () => {
    deepThinkEnabled = !deepThinkEnabled;
    deepthinkToggle.classList.toggle('active', deepThinkEnabled);
    deepthinkToggle.setAttribute('aria-pressed', String(deepThinkEnabled));
  });

  searchToggle.addEventListener('click', () => {
    searchEnabled = !searchEnabled;
    searchToggle.classList.toggle('active', searchEnabled);
    searchToggle.setAttribute('aria-pressed', String(searchEnabled));
  });

  attachBtn.addEventListener('click', () => {
    showToast('目前僅支援文字提問');
  });

  // Verification modal events
  verifySubmitBtn.addEventListener('click', submitVerification);
  verifyCloseBtn.addEventListener('click', () => closeVerificationModal(true));

  verifyAnswerInput.addEventListener('input', () => {
    if (verifyAnswerInput.value.trim()) {
      verifyErrorMsg.classList.add('hidden');
    }
  });

  verifyAnswerInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      submitVerification();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !verifyModalOverlay.classList.contains('hidden')) {
      closeVerificationModal(true);
    }
  });

  // Navigation & Theme events
  newChatBtn.addEventListener('click', () => {
    startNewChat();
    closeMobileSidebar();
  });
  railNewChatBtn.addEventListener('click', startNewChat);
  mobileNewChatBtn.addEventListener('click', startNewChat);
  brandHomeBtn.addEventListener('click', () => {
    startNewChat();
    closeMobileSidebar();
  });

  sidebarCollapseBtn.addEventListener('click', () => {
    if (window.innerWidth <= 768) {
      closeMobileSidebar();
    } else {
      collapseDesktopSidebar();
    }
  });
  sidebarExpandBtn.addEventListener('click', expandDesktopSidebar);
  mobileMenuBtn.addEventListener('click', openMobileSidebar);
  sidebarBackdrop.addEventListener('click', closeMobileSidebar);

  themeToggleBtn.addEventListener('click', () => {
    const current = document.documentElement.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  // ================= Initialize =================
  initTheme();
  renderSidebar();
  renderViewport();
  updateSendButtonState();
})();
