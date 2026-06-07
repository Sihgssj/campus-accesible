/* ── api.js ── Cliente HTTP para el backend ── */
const API = {
  async get(endpoint) {
    const r = await fetch(CONFIG.API_BASE + endpoint);
    if (!r.ok) throw new Error(`Error ${r.status}`);
    return r.json();
  },

  async post(endpoint, data) {
    const r = await fetch(CONFIG.API_BASE + endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error || `Error ${r.status}`);
    return json;
  },

  async put(endpoint, data) {
    const r = await fetch(CONFIG.API_BASE + endpoint, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error || `Error ${r.status}`);
    return json;
  },

  async delete(endpoint) {
    const r = await fetch(CONFIG.API_BASE + endpoint, { method: 'DELETE' });
    const json = await r.json();
    if (!r.ok) throw new Error(json.error || `Error ${r.status}`);
    return json;
  },

  // Endpoints específicos
  mapa: () => API.get('/mapa'),
  edificios: (q = '') => API.get(`/edificios${q ? `?q=${encodeURIComponent(q)}` : ''}`),
  ruta: (desde, hasta, accesible = true) => API.get(`/ruta?desde=${encodeURIComponent(desde)}&hasta=${encodeURIComponent(hasta)}&accesible=${accesible}`),
  ascensores: () => API.get('/ascensores'),
  actualizarAscensor: (id, disponible) => API.put(`/ascensores/${id}`, { disponible }),
  banos: () => API.get('/banos'),
  zonasTranquilas: () => API.get('/zonas-tranquilas'),
  rampas: () => API.get('/rampas'),
  crearReporte: (data) => API.post('/reportes', data),
  reportes: () => API.get('/reportes'),
  login: (email) => API.post('/login', { email }),
  registro: (nombre, email) => API.post('/registro', { nombre, email }),
  favoritos: (userId) => API.get(`/favoritos/${userId}`),
  agregarFavorito: (userId, edificio_id) => API.post(`/favoritos/${userId}`, { edificio_id }),
  quitarFavorito: (userId, edificioId) => API.delete(`/favoritos/${userId}/${edificioId}`)
};

// ── Toast notifications ──
function mostrarToast(mensaje, tipo = '') {
  const container = document.getElementById('toastContainer');
  if (!container) return;
  const t = document.createElement('div');
  t.className = `toast ${tipo}`;
  t.textContent = mensaje;
  t.setAttribute('role', 'status');
  container.appendChild(t);
  setTimeout(() => t.remove(), 3500);
}
