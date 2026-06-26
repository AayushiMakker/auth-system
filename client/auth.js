// Shared client-side auth helpers used by every page.

const API_BASE = '/api/auth';
const TOKEN_KEY = 'token';

// --- Token helpers ---
function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

function isLoggedIn() {
  return !!getToken();
}

// --- API wrapper that attaches the Bearer token on protected requests ---
async function apiRequest(path, { method = 'GET', body, auth = false } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  if (auth) {
    const token = getToken();
    if (token) headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = {};
  try {
    data = await res.json();
  } catch (_) {
    // Non-JSON response; leave data as {}.
  }

  if (!res.ok) {
    const error = new Error(data.message || 'Request failed');
    error.status = res.status;
    throw error;
  }
  return data;
}

// --- High-level auth actions ---
async function register({ username, email, password }) {
  return apiRequest('/register', { method: 'POST', body: { username, email, password } });
}

async function login({ email, password }) {
  const data = await apiRequest('/login', { method: 'POST', body: { email, password } });
  if (data.token) setToken(data.token);
  return data;
}

async function fetchMe() {
  return apiRequest('/me', { method: 'GET', auth: true });
}

async function logout() {
  try {
    await apiRequest('/logout', { method: 'POST', auth: true });
  } catch (_) {
    // Stateless JWT — logout failing server-side doesn't matter.
  }
  clearToken();
}

// --- Route guards ---
// Send already-logged-in users away from login/register pages.
function redirectIfLoggedIn() {
  if (isLoggedIn()) {
    window.location.replace('dashboard.html');
  }
}

// Send unauthenticated users to login on protected pages.
function requireAuth() {
  if (!isLoggedIn()) {
    window.location.replace('login.html');
    return false;
  }
  return true;
}
