
const $ = (id) => document.getElementById(id);

const messagesEl = $('messages');
const welcomeEl = $('welcome');
const promptEl = $('prompt');
const sendButton = $('sendButton');
const historyEl = $('history');

let chats = JSON.parse(localStorage.getItem('roshflow-chats') || '[]');
let activeChatId = null;
let busy = false;

function saveChats() {
  localStorage.setItem('roshflow-chats', JSON.stringify(chats));
}

function activeChat() {
  return chats.find(c => c.id === activeChatId);
}

function renderHistory() {
  historyEl.innerHTML = '';

  if (!chats.length) {
    historyEl.innerHTML =
      '<div class="empty-history">Your conversations will appear here.</div>';
    return;
  }

  [...chats].reverse().forEach(chat => {
    const button = document.createElement('button');
    button.className =
      'history-item' + (chat.id === activeChatId ? ' active' : '');
    button.textContent = chat.title || 'New conversation';
    button.onclick = () => openChat(chat.id);
    historyEl.appendChild(button);
  });
}

function escapeHtml(value) {
  return value.replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[c]));
}

function basicMarkdown(text) {
  let safe = escapeHtml(text);

  safe = safe.replace(/```([\s\S]*?)```/g, (_, code) =>
    `<pre><code>${code.trim()}</code></pre>`
  );

  safe = safe.replace(/`([^`]+)`/g, '<code>$1</code>');
  safe = safe.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
  safe = safe.replace(/\*(.*?)\*/g, '<em>$1</em>');

  return safe
    .split(/\n\n+/)
    .map(p => `<p>${p.replace(/\n/g, '<br>')}</p>`)
    .join('');
}

function addMessage(role, content) {
  const row = document.createElement('div');
  row.className = `message ${role}`;

  const avatar = document.createElement('div');
  avatar.className = 'message-avatar';
  avatar.textContent = role === 'user' ? '◉' : '✦';

  const body = document.createElement('div');
  body.className = 'message-content';
  body.innerHTML = basicMarkdown(content);

  row.append(avatar, body);
  messagesEl.appendChild(row);

  row.scrollIntoView({
    behavior: 'smooth',
    block: 'end'
  });
}

function showTypingIndicator() {
  const typing = document.createElement('div');
  typing.className = 'typing-indicator';
  typing.setAttribute('role', 'status');
  typing.setAttribute('aria-label', 'RoshFlow is thinking');

  typing.innerHTML = `
    <span class="typing-avatar">✦</span>
    <span class="typing-label">RoshFlow is thinking</span>
    <span class="typing-dots" aria-hidden="true">
      <span></span>
      <span></span>
      <span></span>
    </span>
  `;

  messagesEl.appendChild(typing);

  typing.scrollIntoView({
    behavior: 'smooth',
    block: 'end'
  });

  return typing;
}

function renderChat(chat) {
  messagesEl.innerHTML = '';
  welcomeEl.style.display = chat.messages.length ? 'none' : '';

  chat.messages.forEach(m => addMessage(m.role, m.content));

  renderHistory();
}

function openChat(id) {
  activeChatId = id;
  renderChat(activeChat());
}

function newChat() {
  activeChatId = null;
  messagesEl.innerHTML = '';
  welcomeEl.style.display = '';
  renderHistory();
  promptEl.focus();
}

function toast(message) {
  const el = $('toast');
  el.textContent = message;
  el.classList.add('show');

  setTimeout(() => el.classList.remove('show'), 3000);
}

async function sendMessage(text) {
  const content = text.trim();

  if (!content || busy) return;

  if (!activeChatId) {
    activeChatId = crypto.randomUUID();

    chats.push({
      id: activeChatId,
      title: content.slice(0, 42),
      messages: []
    });
  }

  const chat = activeChat();

  chat.messages.push({
    role: 'user',
    content
  });

  welcomeEl.style.display = 'none';
  addMessage('user', content);
  renderHistory();
  saveChats();

  promptEl.value = '';
  promptEl.style.height = 'auto';

  busy = true;
  sendButton.disabled = true;

  const typing = showTypingIndicator();

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        messages: chat.messages.slice(-30)
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.detail || 'Something went wrong.');
    }

    const reply =
      data.reply || 'I could not create a response.';

    chat.messages.push({
      role: 'assistant',
      content: reply
    });

    typing.remove();
    addMessage('assistant', reply);
    saveChats();

  } catch (error) {
    typing.remove();
    toast(error.message || 'Please try again.');

  } finally {
    busy = false;
    sendButton.disabled = false;
    promptEl.focus();
  }
}

$('chatForm').addEventListener('submit', e => {
  e.preventDefault();
  sendMessage(promptEl.value);
});

promptEl.addEventListener('input', () => {
  promptEl.style.height = 'auto';
  promptEl.style.height =
    Math.min(promptEl.scrollHeight, 180) + 'px';
});

promptEl.addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault();
    $('chatForm').requestSubmit();
  }
});

$('newChat').onclick = newChat;

$('clearChat').onclick = () => {
  if (activeChatId) {
    chats = chats.filter(c => c.id !== activeChatId);
    saveChats();
  }

  newChat();
};

$('menuButton').onclick = () =>
  $('sidebar').classList.toggle('open');

document.querySelectorAll('.suggestion').forEach(button => {
  button.addEventListener('click', () =>
    sendMessage(button.dataset.prompt)
  );
});

renderHistory();

if (chats.length) {
  openChat(chats[chats.length - 1].id);
    }
