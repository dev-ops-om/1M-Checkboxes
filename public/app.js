const TOTAL_CHECKBOXES = 1_000_000;
const IS_MOBILE = window.innerWidth <= 600;
const COLS = IS_MOBILE ? 10 : 20;
const ROW_HEIGHT = IS_MOBILE ? 38 : 34; // checkbox height + 4px gap
const TOTAL_ROWS = TOTAL_CHECKBOXES / COLS;
const BUFFER_ROWS = 4;



const loginModal = document.getElementById('loginModal');
const closeModalBtn = document.getElementById('closeModalBtn');
const viewport = document.getElementById('viewport');
const spacer = document.getElementById('spacer');
const grid = document.getElementById('grid');
const checkedCountEl = document.getElementById('checkedCount');
const onlineCountEl = document.getElementById('onlineCount');
const viewingRangeEl = document.getElementById('viewingRange');
const userBadge = document.getElementById('userBadge');
const loginBtn = document.getElementById('loginBtn');
const logoutBtn = document.getElementById('logoutBtn');
const jumpForm = document.getElementById('jumpForm');
const jumpInput = document.getElementById('jumpInput');
const toastEl = document.getElementById('toast');

spacer.style.height = `${TOTAL_ROWS * ROW_HEIGHT}px`;
grid.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;

const socket = io();
let currentUser = null;
let scrollTimer = null;
let toastTimer = null;

function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 3500);
}

// 1. Check OIDC session
async function loadAuth() {
  const res = await fetch('/api/auth/me');
  const data = await res.json();
  currentUser = data.data?.user || null;

  if (currentUser) {
    userBadge.textContent = `Logged in: ${currentUser.name}`;
    userBadge.className = 'badge authed';
    loginBtn.classList.add('hidden');
    logoutBtn.classList.remove('hidden');
  } else {
    userBadge.textContent = 'Guest (Read-Only)';
    userBadge.className = 'badge guest';
    loginBtn.classList.remove('hidden');
    logoutBtn.classList.add('hidden');
  }
}

logoutBtn.addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  window.location.reload();
});

// 2. Load global checked count
async function loadStats() {
  const res = await fetch('/api/checkboxes/stats');
  const data = await res.json();
  if (data.success) {
    checkedCountEl.textContent = data.data.checkedCount.toLocaleString();
  }
}

// 3. Render only the visible slice of checkboxes
async function renderVisibleWindow() {
  const scrollTop = viewport.scrollTop;
  const visibleRows = Math.ceil(viewport.clientHeight / ROW_HEIGHT);

  const startRow = Math.max(0, Math.floor(scrollTop / ROW_HEIGHT) - BUFFER_ROWS);
  const endRow = Math.min(TOTAL_ROWS - 1, startRow + visibleRows + BUFFER_ROWS * 2);

  const startIndex = startRow * COLS;
  const limit = (endRow - startRow + 1) * COLS;

  const res = await fetch(`/api/checkboxes?start=${startIndex}&limit=${limit}`);
  const data = await res.json();
 if (!data.success) {
  showToast(data.message || 'Failed to load checkboxes');
  return;
}
  const { states } = data.data;
  grid.style.transform = `translateY(${startRow * ROW_HEIGHT}px)`;
  viewingRangeEl.textContent = `${startIndex.toLocaleString()} – ${(startIndex + states.length - 1).toLocaleString()}`;

  const fragment = document.createDocumentFragment();
  states.forEach((isChecked, offset) => {
    const index = startIndex + offset;
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.id = `checkbox-${index}`;
    input.title = `Checkbox #${index}`;
    input.checked = isChecked;

  input.addEventListener('click', (e) => {
  if (!currentUser) {
    e.preventDefault();
    openLoginModal();
    return;
  }
  socket.emit('client:checkbox:change', { index, checked: input.checked });
});

    fragment.appendChild(input);
  });

  grid.replaceChildren(fragment);
}

viewport.addEventListener('scroll', () => {
  clearTimeout(scrollTimer);
  scrollTimer = setTimeout(renderVisibleWindow, 60);
});

jumpForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const target = Number(jumpInput.value);
  if (!Number.isInteger(target) || target < 0 || target >= TOTAL_CHECKBOXES) {
    showToast('Enter a valid index between 0 and 999,999');
    return;
  }
  viewport.scrollTop = Math.floor(target / COLS) * ROW_HEIGHT;
  renderVisibleWindow();
});

// 4. Real-time Socket.IO events
socket.on('server:checkbox:change', ({ index, checked }) => {
  const el = document.getElementById(`checkbox-${index}`);
  if (el) el.checked = checked;
  loadStats();
});

socket.on('server:online', ({ count }) => {
  onlineCountEl.textContent = count;
});

socket.on('server:error', (data) => {
  showToast(data?.error || 'Action blocked');
  renderVisibleWindow(); // revert optimistic checkbox state
});

// Boot
window.addEventListener('load', async () => {
  const urlParams = new URLSearchParams(window.location.search);
  if (urlParams.get('auth_error')) {
    showToast(urlParams.get('auth_error'));
    window.history.replaceState({}, '', '/');
  }

  await loadAuth();
  await Promise.all([loadStats(), renderVisibleWindow()]);
});

function openLoginModal() {
  loginModal.classList.remove('hidden');
}

function closeLoginModal() {
  loginModal.classList.add('hidden');
}

closeModalBtn.addEventListener('click', closeLoginModal);
loginModal.addEventListener('click', (e) => {
  if (e.target === loginModal) closeLoginModal();
});