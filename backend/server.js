/*
 * Campus Accesible - Backend
 * Servidor Node.js sin dependencias externas
 * Ejecutar: node server.js
 */

const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = 3000;
const DB_FILE = path.join(__dirname, 'db.json');
const FRONTEND_DIR = path.resolve(__dirname, '..', 'frontend');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2'
};

// ─────────────────────────────────────────────
// BASE DE DATOS en JSON (simula persistencia)
// ─────────────────────────────────────────────
function loadDB() {
  if (!fs.existsSync(DB_FILE)) {
    const inicial = {
      edificios: [
        { id: 'e1', numero: '4', nombre: 'Biblioteca (4)', tipo: 'academico', x: 198, y: 125, descripcion: 'Biblioteca principal del campus (edificio 4)', ascensor: false, rampa: true },
        { id: 'e2', numero: '7', nombre: 'Modulo M7', tipo: 'academico', x: 660, y: 160, descripcion: 'Modulo M7 del campus', ascensor: true, rampa: true },
        { id: 'e3', numero: '3', nombre: 'Casino (al lado de 2)', tipo: 'servicio', x: 320, y: 230, descripcion: 'Casino del campus, ubicado junto al Modulo M2', ascensor: false, rampa: true },
        { id: 'e4', numero: '1', nombre: 'Modulo M1 (1)', tipo: 'academico', x: 176, y: 338, descripcion: 'Edificio M1, al frente del numero 13', ascensor: false, rampa: true },
        { id: 'e5', numero: '12', nombre: 'Gimnasio', tipo: 'deporte', x: 357, y: 514, descripcion: 'Instalaciones deportivas', ascensor: false, rampa: false },
        { id: 'e6', numero: '2', nombre: 'Modulo M2 (2)', tipo: 'academico', x: 380, y: 250, descripcion: 'Edificio identificado como M2 en el plano', ascensor: false, rampa: true },
        { id: 'e7', numero: '6', nombre: 'Modulo M6', tipo: 'academico', x: 885, y: 277, descripcion: 'Modulo M6 del campus', ascensor: true, rampa: true },
        { id: 'e8', numero: '5', nombre: 'Modulo M5 (5)', tipo: 'academico', x: 786, y: 494, descripcion: 'Edificio identificado como M5 en el plano', ascensor: false, rampa: true },
        { id: 'e9', numero: '15', nombre: 'Cancha (15)', tipo: 'deporte', x: 798, y: 78, descripcion: 'Cancha principal del campus, identificada como 15', ascensor: false, rampa: true }
      ],
      banos: [
        { id: 'b1', nombre: 'Baño Accesible Biblioteca (4)', x: 250, y: 300, accesible: true },
        { id: 'b2', nombre: 'Baño Accesible Casino', x: 360, y: 370, accesible: true },
        { id: 'b3', nombre: 'Baño Accesible Facultad', x: 510, y: 170, accesible: true },
        { id: 'b4', nombre: 'Baño Rectoría', x: 210, y: 310, accesible: true },
        { id: 'b5', nombre: 'Baños y duchas (12)', x: 620, y: 390, accesible: true }
      ],
      zonas_tranquilas: [
        { id: 'z1', nombre: 'Jardín Central', x: 350, y: 280, descripcion: 'Área verde tranquila entre edificios' },
        { id: 'z2', nombre: 'Sala de Estudios Silenciosa', x: 295, y: 195, descripcion: 'Zona silenciosa en Biblioteca' },
        { id: 'z3', nombre: 'Terraza Rectoría', x: 195, y: 290, descripcion: 'Terraza exterior tranquila' }
      ],
      ascensores: [
        { id: 'a1', edificio_id: 'e2', nombre: 'Ascensor M7', disponible: true },
        { id: 'a2', edificio_id: 'e7', nombre: 'Ascensor M6', disponible: true },
        { id: 'a3', edificio_id: 'e4', nombre: 'Ascensor Rectoría', disponible: false },
        { id: 'a4', edificio_id: 'e7', nombre: 'Ascensor Laboratorios', disponible: true }
      ],
      rampas: [
        { id: 'r1', nombre: 'Rampa Entrada Principal', x: 340, y: 490, disponible: true },
        { id: 'r2', nombre: 'Rampa Biblioteca Norte', x: 285, y: 210, disponible: true },
        { id: 'r3', nombre: 'Rampa Casino', x: 340, y: 360, disponible: true },
        { id: 'r4', nombre: 'Rampa Ingeniería', x: 490, y: 160, disponible: true },
        { id: 'r5', nombre: 'Rampa Centro Médico', x: 140, y: 160, disponible: false }
      ],
      rutas: [
        { id: 'ruta1', desde: 'e8', hasta: 'e1', pasos: ['e8','e4','e1'], accesible: true, descripcion: 'Entrada → Rectoría → Biblioteca' },
        { id: 'ruta2', desde: 'e8', hasta: 'e2', pasos: ['e8','e1','e2'], accesible: true, descripcion: 'Entrada → Biblioteca → Ingeniería' },
        { id: 'ruta3', desde: 'e8', hasta: 'e3', pasos: ['e8','e3'], accesible: true, descripcion: 'Entrada → Casino' },
        { id: 'ruta4', desde: 'e8', hasta: 'e7', pasos: ['e8','e3','e7'], accesible: true, descripcion: 'Entrada → Casino → Laboratorios' }
      ],
      reportes: [],
      usuarios: [
        { id: 'u1', nombre: 'Admin', email: 'admin@campus.cl', rol: 'admin', favoritos: [] }
      ],
      sesiones: {}
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(inicial, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function saveDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// ─────────────────────────────────────────────
// UTILIDADES HTTP
// ─────────────────────────────────────────────
function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(body ? JSON.parse(body) : {}); }
      catch (e) { resolve({}); }
    });
    req.on('error', reject);
  });
}

function res200(res, data) {
  res.writeHead(200, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(data));
}

function res400(res, msg) {
  res.writeHead(400, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ error: msg }));
}

function res404(res) {
  res.writeHead(404, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify({ error: 'No encontrado' }));
}

function getCookieSession(req) {
  const cookie = req.headers['cookie'] || '';
  const match = cookie.match(/session=([^;]+)/);
  return match ? match[1] : null;
}

function serveStatic(res, pathname) {
  let rel = pathname === '/' ? '/index.html' : pathname;
  const fullPath = path.resolve(FRONTEND_DIR, '.' + rel);
  if (!fullPath.startsWith(FRONTEND_DIR + path.sep) && fullPath !== FRONTEND_DIR) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }
  if (!fs.existsSync(fullPath) || fs.statSync(fullPath).isDirectory()) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('No encontrado');
  }
  const ext = path.extname(fullPath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(fullPath).pipe(res);
}

// ─────────────────────────────────────────────
// ROUTER
// ─────────────────────────────────────────────
const server = http.createServer(async (req, res) => {
  // CORS preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type,Authorization'
    });
    return res.end();
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;
  const method = req.method;

  if (!pathname.startsWith('/api')) {
    if (method !== 'GET' && method !== 'HEAD') {
      res.writeHead(405, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Método no permitido');
    }
    return serveStatic(res, pathname);
  }

  const db = loadDB();

  // ── GET /api/edificios ──────────────────────
  if (pathname === '/api/edificios' && method === 'GET') {
    const q = url.searchParams.get('q') || '';
    const resultado = q
      ? db.edificios.filter(e => e.nombre.toLowerCase().includes(q.toLowerCase()) || e.tipo.toLowerCase().includes(q.toLowerCase()))
      : db.edificios;
    return res200(res, resultado);
  }

  // ── GET /api/mapa ───────────────────────────
  if (pathname === '/api/mapa' && method === 'GET') {
    return res200(res, {
      edificios: db.edificios,
      banos: db.banos,
      zonas_tranquilas: db.zonas_tranquilas,
      rampas: db.rampas,
      ascensores: db.ascensores
    });
  }

  // ── GET /api/ruta ────────────────────────────
  if (pathname === '/api/ruta' && method === 'GET') {
    const desde = url.searchParams.get('desde');
    const hasta = url.searchParams.get('hasta');
    const soloAccesible = url.searchParams.get('accesible') !== 'false';

    if (!desde || !hasta) return res400(res, 'Se requieren parámetros desde y hasta');

    const edificioDesde = db.edificios.find(e => e.id === desde || e.nombre.toLowerCase().includes(desde.toLowerCase()));
    const edificioHasta = db.edificios.find(e => e.id === hasta || e.nombre.toLowerCase().includes(hasta.toLowerCase()));

    if (!edificioDesde || !edificioHasta) return res400(res, 'Edificio no encontrado');

    // Algoritmo simple de ruta (basado en coordenadas)
    const pasos = generarRuta(db.edificios, db.rampas, edificioDesde, edificioHasta, soloAccesible);
    const instrucciones = generarInstrucciones(pasos.edificios, soloAccesible);

    return res200(res, {
      desde: edificioDesde,
      hasta: edificioHasta,
      pasos: pasos.edificios,
      coordenadas: pasos.coordenadas,
      accesible: soloAccesible,
      distanciaAprox: pasos.distancia,
      instrucciones
    });
  }

  // ── GET /api/ascensores ─────────────────────
  if (pathname === '/api/ascensores' && method === 'GET') {
    const con_edificio = db.ascensores.map(a => ({
      ...a,
      edificio: db.edificios.find(e => e.id === a.edificio_id)
    }));
    return res200(res, con_edificio);
  }

  // ── PUT /api/ascensores/:id ─────────────────
  if (pathname.startsWith('/api/ascensores/') && method === 'PUT') {
    const id = pathname.split('/')[3];
    const body = await parseBody(req);
    const idx = db.ascensores.findIndex(a => a.id === id);
    if (idx === -1) return res404(res);
    db.ascensores[idx].disponible = body.disponible;
    saveDB(db);
    return res200(res, db.ascensores[idx]);
  }

  // ── GET /api/banos ──────────────────────────
  if (pathname === '/api/banos' && method === 'GET') {
    return res200(res, db.banos.filter(b => b.accesible));
  }

  // ── GET /api/zonas-tranquilas ───────────────
  if (pathname === '/api/zonas-tranquilas' && method === 'GET') {
    return res200(res, db.zonas_tranquilas);
  }

  // ── GET /api/rampas ─────────────────────────
  if (pathname === '/api/rampas' && method === 'GET') {
    return res200(res, db.rampas);
  }

  // ── POST /api/reportes ──────────────────────
  if (pathname === '/api/reportes' && method === 'POST') {
    const body = await parseBody(req);
    if (!body.tipo || !body.descripcion) return res400(res, 'Faltan campos tipo y descripción');
    const reporte = {
      id: crypto.randomUUID(),
      tipo: body.tipo,
      descripcion: body.descripcion,
      ubicacion: body.ubicacion || 'Sin especificar',
      fecha: new Date().toISOString(),
      estado: 'pendiente'
    };
    db.reportes.push(reporte);
    saveDB(db);
    return res200(res, { mensaje: 'Reporte registrado correctamente', reporte });
  }

  // ── GET /api/reportes ───────────────────────
  if (pathname === '/api/reportes' && method === 'GET') {
    return res200(res, db.reportes.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)));
  }

  // ── POST /api/login ─────────────────────────
  if (pathname === '/api/login' && method === 'POST') {
    const body = await parseBody(req);
    const usuario = db.usuarios.find(u => u.email === body.email);
    if (!usuario) return res400(res, 'Usuario no encontrado');
    // Demo: cualquier contraseña funciona para MVP
    const sessionId = crypto.randomUUID();
    db.sesiones[sessionId] = usuario.id;
    saveDB(db);
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': '*',
      'Set-Cookie': `session=${sessionId}; Path=/; HttpOnly`
    });
    return res.end(JSON.stringify({ usuario, sessionId }));
  }

  // ── POST /api/registro ──────────────────────
  if (pathname === '/api/registro' && method === 'POST') {
    const body = await parseBody(req);
    if (!body.nombre || !body.email) return res400(res, 'Nombre y email requeridos');
    if (db.usuarios.find(u => u.email === body.email)) return res400(res, 'Email ya registrado');
    const usuario = {
      id: crypto.randomUUID(),
      nombre: body.nombre,
      email: body.email,
      rol: 'usuario',
      favoritos: []
    };
    db.usuarios.push(usuario);
    saveDB(db);
    return res200(res, { mensaje: 'Usuario registrado', usuario });
  }

  // ── GET /api/favoritos/:userId ──────────────
  if (pathname.startsWith('/api/favoritos/') && method === 'GET') {
    const userId = pathname.split('/')[3];
    const usuario = db.usuarios.find(u => u.id === userId);
    if (!usuario) return res404(res);
    const favoritosDetalle = usuario.favoritos.map(fid => db.edificios.find(e => e.id === fid)).filter(Boolean);
    return res200(res, favoritosDetalle);
  }

  // ── POST /api/favoritos/:userId ─────────────
  if (pathname.startsWith('/api/favoritos/') && method === 'POST') {
    const userId = pathname.split('/')[3];
    const body = await parseBody(req);
    const idx = db.usuarios.findIndex(u => u.id === userId);
    if (idx === -1) return res404(res);
    if (!db.usuarios[idx].favoritos.includes(body.edificio_id)) {
      db.usuarios[idx].favoritos.push(body.edificio_id);
      saveDB(db);
    }
    return res200(res, { mensaje: 'Favorito guardado', favoritos: db.usuarios[idx].favoritos });
  }

  // ── DELETE /api/favoritos/:userId/:edificioId
  if (pathname.startsWith('/api/favoritos/') && method === 'DELETE') {
    const parts = pathname.split('/');
    const userId = parts[3];
    const edificioId = parts[4];
    const idx = db.usuarios.findIndex(u => u.id === userId);
    if (idx === -1) return res404(res);
    db.usuarios[idx].favoritos = db.usuarios[idx].favoritos.filter(f => f !== edificioId);
    saveDB(db);
    return res200(res, { mensaje: 'Favorito eliminado' });
  }

  // ── GET /api/status ─────────────────────────
  if (pathname === '/api/status' && method === 'GET') {
    return res200(res, { status: 'ok', version: '1.0.0', nombre: 'Campus Accesible API' });
  }

  return res404(res);
});

// ─────────────────────────────────────────────
// ALGORITMO DE RUTAS
// ─────────────────────────────────────────────
function generarRuta(edificios, rampas, desde, hasta, soloAccesible) {
  // Filtrar edificios accesibles si se requiere
  const disponibles = soloAccesible
    ? edificios.filter(e => e.rampa === true || e.id === desde.id || e.id === hasta.id)
    : edificios;

  // BFS simple por proximidad
  const visitados = new Set();
  const cola = [{ edificio: desde, camino: [desde] }];
  let mejorCamino = [desde, hasta];

  while (cola.length > 0) {
    const { edificio, camino } = cola.shift();
    if (edificio.id === hasta.id) {
      mejorCamino = camino;
      break;
    }
    if (visitados.has(edificio.id)) continue;
    visitados.add(edificio.id);

    // Ordenar vecinos por distancia al destino
    const vecinos = disponibles
      .filter(e => !visitados.has(e.id))
      .sort((a, b) => distancia(a, hasta) - distancia(b, hasta));

    for (const vecino of vecinos.slice(0, 3)) {
      cola.push({ edificio: vecino, camino: [...camino, vecino] });
    }
  }

  // Calcular distancia total
  let dist = 0;
  for (let i = 0; i < mejorCamino.length - 1; i++) {
    dist += distancia(mejorCamino[i], mejorCamino[i + 1]);
  }

  return {
    edificios: mejorCamino,
    coordenadas: mejorCamino.map(e => ({ x: e.x, y: e.y, nombre: e.nombre, id: e.id })),
    distancia: Math.round(dist * 2) + ' metros aprox.'
  };
}

function distancia(a, b) {
  return Math.sqrt(Math.pow(a.x - b.x, 2) + Math.pow(a.y - b.y, 2));
}

function generarInstrucciones(pasos, accesible) {
  const instrucciones = [];
  instrucciones.push(`Inicio en: ${pasos[0].nombre}`);
  for (let i = 1; i < pasos.length; i++) {
    const prev = pasos[i - 1];
    const curr = pasos[i];
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;
    const dir = dx > 0 ? 'hacia el este' : dx < 0 ? 'hacia el oeste' : dy > 0 ? 'hacia el sur' : 'hacia el norte';
    const extra = accesible && curr.rampa ? ' (con rampa de acceso)' : '';
    instrucciones.push(`Dirígete ${dir} hasta ${curr.nombre}${extra}`);
  }
  instrucciones.push(`¡Has llegado a tu destino: ${pasos[pasos.length - 1].nombre}!`);
  return instrucciones;
}

// ─────────────────────────────────────────────
server.on('error', (err) => {
  console.error('\nNo se pudo iniciar el servidor:', err.message);
  if (err.code === 'EADDRINUSE') {
    console.error(`El puerto ${PORT} ya esta en uso. Cierra la otra terminal o deten el depurador anterior.`);
  }
  process.exit(1);
});

server.listen(PORT, () => {
  console.log(`\nCampus Accesible corriendo en http://localhost:${PORT}`);
  console.log('   Abre esa URL en el navegador.\n');
  console.log('📋 API disponible en /api/...');
  console.log('  GET  /api/status');
  console.log('  GET  /api/mapa');
  console.log('  GET  /api/edificios?q=busqueda');
  console.log('  GET  /api/ruta?desde=e8&hasta=e1&accesible=true');
  console.log('  GET  /api/ascensores');
  console.log('  PUT  /api/ascensores/:id  { disponible: true/false }');
  console.log('  GET  /api/banos');
  console.log('  GET  /api/zonas-tranquilas');
  console.log('  GET  /api/rampas');
  console.log('  POST /api/reportes  { tipo, descripcion, ubicacion }');
  console.log('  GET  /api/reportes');
  console.log('  POST /api/login  { email }');
  console.log('  POST /api/registro  { nombre, email }');
  console.log('  GET  /api/favoritos/:userId');
  console.log('  POST /api/favoritos/:userId  { edificio_id }');
  console.log('  DELETE /api/favoritos/:userId/:edificioId\n');
});
