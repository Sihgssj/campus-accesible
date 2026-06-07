/* ── config.js ── Configuración global ── */
const CONFIG = {
  API_BASE: '/api',
  USUARIO_KEY: 'campus_usuario',
  SESION_KEY: 'campus_sesion'
};

// Usuario en sesión
function getUsuario() {
  try { return JSON.parse(localStorage.getItem(CONFIG.USUARIO_KEY)); } catch { return null; }
}
function setUsuario(u) { localStorage.setItem(CONFIG.USUARIO_KEY, JSON.stringify(u)); }
function getSessionId() { return localStorage.getItem(CONFIG.SESION_KEY); }
function setSessionId(id) { localStorage.setItem(CONFIG.SESION_KEY, id); }
function cerrarSesion() {
  localStorage.removeItem(CONFIG.USUARIO_KEY);
  localStorage.removeItem(CONFIG.SESION_KEY);
  window.location.href = '../index.html';
}
