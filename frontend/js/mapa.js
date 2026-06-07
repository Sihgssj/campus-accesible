/* ── mapa.js ── Mapa SVG interactivo del campus ── */
const MAPA = {
  datos: null,
  capas: { edificios: true, rampas: true, banos: true, zonas: true, ascensores: true },
  zoom: 1,
  pan: { x: 0, y: 0 },
  isDragging: false,
  lastMouse: { x: 0, y: 0 },
  edificioSeleccionado: null,

  async cargar() {
    try {
      MAPA.datos = await API.mapa();
      MAPA.renderizar();
      MAPA.initControles();
    } catch (e) {
      console.error('Error cargando mapa:', e);
    }
  },

  renderizar() {
    if (!MAPA.datos) return;
    if (MAPA.capas.rampas)      MAPA.renderRampas();
    if (MAPA.capas.banos)       MAPA.renderBanos();
    if (MAPA.capas.zonas)       MAPA.renderZonas();
    if (MAPA.capas.ascensores)  MAPA.renderAscensores();
    if (MAPA.capas.edificios)   MAPA.renderEdificios();
  },

  renderEdificios() {
    const g = document.getElementById('capaEdificios');
    if (!g) return;
    g.innerHTML = '';
    const tipoColor = {
      academico:     { fill: '#2d6a4f', stroke: '#1b4332' },
      servicio:      { fill: '#457b9d', stroke: '#1d3557' },
      administrativo:{ fill: '#e07a5f', stroke: '#a2542e' },
      deporte:       { fill: '#8b7355', stroke: '#5c4a2b' },
      acceso:        { fill: '#52b788', stroke: '#2d6a4f' }
    };

    MAPA.datos.edificios.forEach(ed => {
      const colores = tipoColor[ed.tipo] || tipoColor.academico;
      const sinRampa = !ed.rampa;
      const fillColor = sinRampa ? '#e07a5f' : colores.fill;

      const grupo = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      grupo.setAttribute('class', 'edificio-grupo');
      grupo.setAttribute('tabindex', '0');
      grupo.setAttribute('role', 'button');
      grupo.setAttribute('aria-label', `${ed.nombre}${ed.rampa ? ', con rampa' : ', sin rampa'}${ed.ascensor ? ', con ascensor' : ''}`);

      // Sombra
      const sombra = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      sombra.setAttribute('x', ed.x - 29); sombra.setAttribute('y', ed.y - 23);
      sombra.setAttribute('width', 58); sombra.setAttribute('height', 46);
      sombra.setAttribute('rx', 6); sombra.setAttribute('fill', 'rgba(0,0,0,.15)');
      sombra.setAttribute('transform', 'translate(2,3)');

      // Rectángulo principal
      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('class', 'edificio-rect');
      rect.setAttribute('x', ed.x - 29); rect.setAttribute('y', ed.y - 23);
      rect.setAttribute('width', 58); rect.setAttribute('height', 46);
      rect.setAttribute('rx', 6);
      rect.setAttribute('fill', fillColor);
      rect.setAttribute('stroke', sinRampa ? '#a2542e' : colores.stroke);
      rect.setAttribute('stroke-width', '2');

      // Icono tipo
      const iconos = { academico:'🎓', servicio:'🍽', administrativo:'🏛', deporte:'⚽', acceso:'🚪' };
      const icono = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      icono.setAttribute('x', ed.x); icono.setAttribute('y', ed.y - 3);
      icono.setAttribute('text-anchor', 'middle'); icono.setAttribute('font-size', '14');
      icono.textContent = iconos[ed.tipo] || '🏫';

      // Nombre (abreviado)
      const nombre = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      nombre.setAttribute('class', 'edificio-label');
      nombre.setAttribute('x', ed.x); nombre.setAttribute('y', ed.y + 32);
      nombre.setAttribute('text-anchor', 'middle');
      nombre.setAttribute('font-family', 'DM Sans, sans-serif');
      nombre.setAttribute('font-size', '9.5');
      nombre.setAttribute('fill', '#333');
      nombre.setAttribute('font-weight', '600');
      const palabras = ed.nombre.split(' ');
      nombre.textContent = palabras.slice(0, 2).join(' ');

      grupo.appendChild(sombra);
      grupo.appendChild(rect);
      grupo.appendChild(icono);
      grupo.appendChild(nombre);

      // Indicadores: ascensor y rampa
      if (ed.ascensor) {
        const asc = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        asc.setAttribute('cx', ed.x + 22); asc.setAttribute('cy', ed.y - 15);
        asc.setAttribute('r', 6); asc.setAttribute('fill', '#457b9d');
        const ascT = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        ascT.setAttribute('x', ed.x + 22); ascT.setAttribute('y', ed.y - 11);
        ascT.setAttribute('text-anchor', 'middle'); ascT.setAttribute('font-size', '7');
        ascT.textContent = '🛗';
        grupo.appendChild(asc);
        grupo.appendChild(ascT);
      }

      // Eventos
      grupo.addEventListener('click', () => MAPA.seleccionarEdificio(ed));
      grupo.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); MAPA.seleccionarEdificio(ed); }
      });

      g.appendChild(grupo);
    });
  },

  renderRampas() {
    const g = document.getElementById('capaRampas');
    if (!g) return;
    g.innerHTML = '';
    MAPA.datos.rampas.forEach(r => {
      const grupo = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      grupo.setAttribute('aria-label', `${r.nombre}, ${r.disponible ? 'disponible' : 'bloqueada'}`);

      const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      rect.setAttribute('x', r.x - 10); rect.setAttribute('y', r.y - 6);
      rect.setAttribute('width', 20); rect.setAttribute('height', 12);
      rect.setAttribute('rx', 3);
      rect.setAttribute('fill', r.disponible ? '#81b29a' : '#e07a5f');

      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', r.x); t.setAttribute('y', r.y + 4);
      t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '8');
      t.textContent = r.disponible ? '♿' : '⛔';

      grupo.appendChild(rect); grupo.appendChild(t);
      g.appendChild(grupo);
    });
  },

  renderBanos() {
    const g = document.getElementById('capaBanos');
    if (!g) return;
    g.innerHTML = '';
    MAPA.datos.banos.forEach(b => {
      const grupo = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      grupo.setAttribute('aria-label', b.nombre);

      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', b.x); circle.setAttribute('cy', b.y);
      circle.setAttribute('r', 9); circle.setAttribute('fill', '#457b9d');

      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', b.x); t.setAttribute('y', b.y + 4);
      t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '9');
      t.textContent = '🚻';

      grupo.appendChild(circle); grupo.appendChild(t);
      g.appendChild(grupo);
    });
  },

  renderZonas() {
    const g = document.getElementById('capaZonas');
    if (!g) return;
    g.innerHTML = '';
    MAPA.datos.zonas_tranquilas.forEach(z => {
      const grupo = document.createElementNS('http://www.w3.org/2000/svg', 'g');
      grupo.setAttribute('aria-label', `${z.nombre}: ${z.descripcion}`);

      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', z.x); circle.setAttribute('cy', z.y);
      circle.setAttribute('r', 10); circle.setAttribute('fill', '#a8dadc');
      circle.setAttribute('opacity', '.7');

      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', z.x); t.setAttribute('y', z.y + 4);
      t.setAttribute('text-anchor', 'middle'); t.setAttribute('font-size', '10');
      t.textContent = '🌿';

      grupo.appendChild(circle); grupo.appendChild(t);
      g.appendChild(grupo);
    });
  },

  renderAscensores() {
    const g = document.getElementById('capaAscensores');
    if (!g) return;
    g.innerHTML = '';
    if (!MAPA.datos.ascensores) return;
    MAPA.datos.ascensores.forEach(a => {
      const ed = MAPA.datos.edificios.find(e => e.id === a.edificio_id);
      if (!ed) return;
      const x = ed.x - 25, y = ed.y + 16;

      const t = document.createElementNS('http://www.w3.org/2000/svg', 'text');
      t.setAttribute('x', x); t.setAttribute('y', y);
      t.setAttribute('font-size', '8');
      t.setAttribute('fill', a.disponible ? '#2d6a4f' : '#c0392b');
      t.setAttribute('aria-label', `${a.nombre}: ${a.disponible ? 'disponible' : 'fuera de servicio'}`);
      t.textContent = a.disponible ? '🛗✓' : '🛗✗';
      g.appendChild(t);
    });
  },

  // HU01: Mostrar ruta en el mapa
  mostrarRuta(coordenadas) {
    const g = document.getElementById('rutaActiva');
    if (!g || !coordenadas || coordenadas.length < 2) return;
    g.innerHTML = '';

    // Líneas
    for (let i = 0; i < coordenadas.length - 1; i++) {
      const a = coordenadas[i], b = coordenadas[i + 1];
      const linea = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      linea.setAttribute('class', 'ruta-linea');
      linea.setAttribute('x1', a.x); linea.setAttribute('y1', a.y);
      linea.setAttribute('x2', b.x); linea.setAttribute('y2', b.y);
      linea.setAttribute('stroke', '#e07a5f');
      linea.setAttribute('stroke-width', '4');
      linea.setAttribute('stroke-linecap', 'round');
      g.appendChild(linea);
    }

    // Puntos de parada
    coordenadas.forEach((c, i) => {
      const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      circle.setAttribute('cx', c.x); circle.setAttribute('cy', c.y);
      circle.setAttribute('r', i === 0 || i === coordenadas.length - 1 ? 8 : 5);
      circle.setAttribute('fill', i === 0 ? '#2d6a4f' : i === coordenadas.length - 1 ? '#e07a5f' : 'white');
      circle.setAttribute('stroke', '#e07a5f'); circle.setAttribute('stroke-width', '2');
      g.appendChild(circle);
    });
  },

  limpiarRuta() {
    const g = document.getElementById('rutaActiva');
    if (g) g.innerHTML = '';
  },

  seleccionarEdificio(ed) {
    MAPA.edificioSeleccionado = ed;
    // Mostrar panel
    document.getElementById('panelInfo').classList.add('hidden');
    document.getElementById('panelBanos').classList.add('hidden');
    document.getElementById('panelZonas').classList.add('hidden');
    const panel = document.getElementById('panelEdificio');
    panel.classList.remove('hidden');

    document.getElementById('edNombre').textContent = ed.nombre;
    document.getElementById('edDescripcion').textContent = ed.descripcion;

    const badges = document.getElementById('edBadges');
    badges.innerHTML = `
      <span class="ed-badge ${ed.rampa ? 'ok' : 'no'}">${ed.rampa ? '♿ Rampa' : '⚠ Sin rampa'}</span>
      <span class="ed-badge ${ed.ascensor ? 'ok' : 'no'}">${ed.ascensor ? '🛗 Ascensor' : '🛗 Sin ascensor'}</span>
      <span class="ed-badge ok">🏛 ${ed.tipo}</span>
    `;

    if (typeof AUDIO !== 'undefined') AUDIO.leerEdificio(ed);
  },

  // Zoom
  setZoom(factor) {
    MAPA.zoom = Math.max(0.5, Math.min(2.5, MAPA.zoom * factor));
    MAPA.aplicarTransform();
  },

  resetZoom() {
    MAPA.zoom = 1; MAPA.pan = { x: 0, y: 0 };
    MAPA.aplicarTransform();
  },

  aplicarTransform() {
    const svg = document.getElementById('campusSvg');
    if (svg) svg.style.transform = `scale(${MAPA.zoom}) translate(${MAPA.pan.x}px, ${MAPA.pan.y}px)`;
  },

  toggleCapa(nombre) {
    MAPA.capas[nombre] = !MAPA.capas[nombre];
    MAPA.renderizar();
  },

  initControles() {
    document.getElementById('zoomIn')?.addEventListener('click', () => MAPA.setZoom(1.2));
    document.getElementById('zoomOut')?.addEventListener('click', () => MAPA.setZoom(0.8));
    document.getElementById('resetZoom')?.addEventListener('click', () => MAPA.resetZoom());

    // Pan con mouse
    const wrapper = document.getElementById('mapaWrapper');
    if (!wrapper) return;
    wrapper.addEventListener('mousedown', e => { MAPA.isDragging = true; MAPA.lastMouse = { x: e.clientX, y: e.clientY }; });
    document.addEventListener('mouseup', () => { MAPA.isDragging = false; });
    document.addEventListener('mousemove', e => {
      if (!MAPA.isDragging) return;
      const dx = (e.clientX - MAPA.lastMouse.x) / MAPA.zoom;
      const dy = (e.clientY - MAPA.lastMouse.y) / MAPA.zoom;
      MAPA.pan.x += dx; MAPA.pan.y += dy;
      MAPA.lastMouse = { x: e.clientX, y: e.clientY };
      MAPA.aplicarTransform();
    });

    // Zoom con scroll
    wrapper.addEventListener('wheel', e => {
      e.preventDefault();
      MAPA.setZoom(e.deltaY < 0 ? 1.1 : 0.9);
    });

    // Teclado
    wrapper.addEventListener('keydown', e => {
      const step = 20;
      if (e.key === 'ArrowLeft')  { MAPA.pan.x += step; MAPA.aplicarTransform(); }
      if (e.key === 'ArrowRight') { MAPA.pan.x -= step; MAPA.aplicarTransform(); }
      if (e.key === 'ArrowUp')    { MAPA.pan.y += step; MAPA.aplicarTransform(); }
      if (e.key === 'ArrowDown')  { MAPA.pan.y -= step; MAPA.aplicarTransform(); }
    });

    // Filtros
    document.querySelectorAll('.filtro-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const capa = btn.dataset.capa;
        const activo = !btn.classList.contains('activo');
        btn.classList.toggle('activo', activo);
        btn.setAttribute('aria-pressed', activo);
        MAPA.capas[capa] = activo;
        MAPA.renderizar();
      });
    });
  }
};
