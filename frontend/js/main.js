/* ── main.js ── Lógica principal de index.html ── */
document.addEventListener('DOMContentLoaded', async () => {

  // ── Cargar mapa ──────────────────────────────
  await MAPA.cargar();
  initListaNumeros();

  // ── Cargar estado ascensores en panel ───────
  cargarEstadoAscensores();

  // ── Búsqueda ─────────────────────────────────
  const inputBusqueda = document.getElementById('busqueda');
  const btnBuscar = document.getElementById('btnBuscar');
  const resultadosDiv = document.getElementById('resultadosBusqueda');

  async function buscar() {
    const q = inputBusqueda.value.trim();
    if (!q) { resultadosDiv.innerHTML = ''; return; }
    try {
      const edificios = await API.edificios(q);
      if (edificios.length === 0) {
        resultadosDiv.innerHTML = '<div class="search-result-item"><span>Sin resultados para "' + q + '"</span></div>';
        return;
      }
      resultadosDiv.innerHTML = edificios.map(ed => `
        <div class="search-result-item" data-id="${ed.id}" tabindex="0" role="button"
          aria-label="${ed.nombre}${ed.rampa ? ', con rampa accesible' : ''}">
          <div>
            <div class="sri-nombre">${ed.nombre}</div>
            <div class="sri-tipo">${ed.tipo}</div>
          </div>
          <div class="sri-badges">
            ${ed.rampa ? '<span class="badge badge-verde">♿ Rampa</span>' : ''}
            ${ed.ascensor ? '<span class="badge badge-azul">🛗 Ascensor</span>' : ''}
          </div>
        </div>
      `).join('');

      resultadosDiv.querySelectorAll('.search-result-item').forEach((item, idx) => {
        const edifcio = edificios[idx];
        const handler = () => {
          MAPA.seleccionarEdificio(edifcio);
          resultadosDiv.innerHTML = '';
          inputBusqueda.value = '';
          // Leer por audio
          if (AUDIO.activo) AUDIO.leerEdificio(edifcio);
        };
        item.addEventListener('click', handler);
        item.addEventListener('keydown', e => { if (e.key === 'Enter') handler(); });
      });
    } catch (e) {
      resultadosDiv.innerHTML = '<div class="search-result-item">Error al buscar</div>';
    }
  }

  btnBuscar.addEventListener('click', buscar);
  inputBusqueda.addEventListener('keydown', e => { if (e.key === 'Enter') buscar(); });

  // Cerrar resultados al hacer clic fuera
  document.addEventListener('click', e => {
    if (!e.target.closest('.search-bar')) resultadosDiv.innerHTML = '';
  });

  // ── Botones del panel lateral ─────────────────
  document.getElementById('btnVerBanos')?.addEventListener('click', async () => {
    const banos = await API.banos();
    const lista = document.getElementById('listaBanos');
    lista.innerHTML = banos.map(b => `
      <li>
        <span aria-hidden="true">🚻</span>
        <span>${b.nombre}</span>
      </li>
    `).join('');
    document.getElementById('panelInfo').classList.add('hidden');
    document.getElementById('panelEdificio').classList.add('hidden');
    document.getElementById('panelBanos').classList.remove('hidden');
    if (AUDIO.activo) AUDIO.hablar(`Hay ${banos.length} baños accesibles en el campus. ${banos.map(b => b.nombre).join('. ')}`);
  });

  document.getElementById('btnVerZonas')?.addEventListener('click', async () => {
    const zonas = await API.zonasTranquilas();
    const lista = document.getElementById('listaZonas');
    lista.innerHTML = zonas.map(z => `
      <li>
        <span aria-hidden="true">🌿</span>
        <div><strong>${z.nombre}</strong><br><small>${z.descripcion}</small></div>
      </li>
    `).join('');
    document.getElementById('panelInfo').classList.add('hidden');
    document.getElementById('panelEdificio').classList.add('hidden');
    document.getElementById('panelZonas').classList.remove('hidden');
    if (AUDIO.activo) AUDIO.hablar(`Hay ${zonas.length} zonas tranquilas. ${zonas.map(z => z.nombre).join('. ')}`);
  });

  document.getElementById('cerrarBanos')?.addEventListener('click', mostrarPanelInfo);
  document.getElementById('cerrarZonas')?.addEventListener('click', mostrarPanelInfo);

  // ── Botones del panel edificio ─────────────────
  document.getElementById('btnRutaAqui')?.addEventListener('click', () => {
    if (MAPA.edificioSeleccionado) {
      window.location.href = `pages/ruta.html?hasta=${encodeURIComponent(MAPA.edificioSeleccionado.id)}`;
    }
  });

  document.getElementById('btnFavorito')?.addEventListener('click', async () => {
    const usuario = getUsuario();
    if (!usuario) {
      mostrarModal('Inicia sesión', 'Debes iniciar sesión para guardar favoritos. <br><br><a href="pages/perfil.html" class="accion-btn primario">Ir a Perfil / Login</a>');
      return;
    }
    if (!MAPA.edificioSeleccionado) return;
    try {
      await API.agregarFavorito(usuario.id, MAPA.edificioSeleccionado.id);
      mostrarToast('Guardado en favoritos ⭐', 'exito');
    } catch (e) {
      mostrarToast('Error al guardar favorito', 'error');
    }
  });

  document.getElementById('btnAudioEdificio')?.addEventListener('click', () => {
    if (MAPA.edificioSeleccionado) AUDIO.leerEdificio(MAPA.edificioSeleccionado);
  });

  // ── Modal ─────────────────────────────────────
  document.getElementById('modalCerrar')?.addEventListener('click', cerrarModal);
  document.getElementById('modalOverlay')?.addEventListener('click', e => {
    if (e.target === document.getElementById('modalOverlay')) cerrarModal();
  });
});

function initListaNumeros() {
  const lista = document.getElementById('listaNumeros');
  const buscador = document.getElementById('buscarNumero');
  const detalle = document.getElementById('detalleNumero');
  const detNombre = document.getElementById('detNombre');
  const detNumero = document.getElementById('detNumero');
  const detAscensor = document.getElementById('detAscensor');
  const detRampa = document.getElementById('detRampa');
  const btnRutaNumero = document.getElementById('btnRutaNumero');
  const detPasosRuta = document.getElementById('detPasosRuta');
  if (!lista || !buscador || !MAPA?.datos?.edificios) return;

  const edificios = [...MAPA.datos.edificios];
  let seleccionado = null;

  function badgeSiNo(label, ok) {
    return `<span class="num-mini ${ok ? '' : 'no'}">${label}: ${ok ? 'Sí' : 'No'}</span>`;
  }

  function renderLista(filtro = '') {
    const q = filtro.trim().toLowerCase();
    const filtrados = edificios.filter(ed =>
      (ed.numero || '').toLowerCase().includes(q) ||
      (ed.nombre || '').toLowerCase().includes(q)
    );

    if (filtrados.length === 0) {
      lista.innerHTML = '<li class="search-result-item">No hay resultados</li>';
      return;
    }

    lista.innerHTML = filtrados.map(ed => `
      <li>
        <button class="item-numero ${seleccionado?.id === ed.id ? 'activo' : ''}" data-id="${ed.id}">
          <span class="num-chip">${ed.numero || '?'}</span>
          <span>
            <div class="num-main">${ed.nombre}</div>
            <div class="num-badges">
              ${badgeSiNo('🛗', !!ed.ascensor)}
              ${badgeSiNo('♿', !!ed.rampa)}
            </div>
          </span>
          <span aria-hidden="true">→</span>
        </button>
      </li>
    `).join('');

    lista.querySelectorAll('.item-numero').forEach(btn => {
      btn.addEventListener('click', () => {
        const ed = edificios.find(e => e.id === btn.dataset.id);
        if (!ed) return;
        seleccionado = ed;
        MAPA.seleccionarEdificio(ed);
        renderLista(buscador.value);
        detalle?.classList.remove('hidden');
        if (detNombre) detNombre.textContent = ed.nombre;
        if (detNumero) detNumero.textContent = `Número: ${ed.numero || 'N/D'}`;
        if (detAscensor) {
          detAscensor.textContent = `🛗 Ascensor: ${ed.ascensor ? 'Sí' : 'No'}`;
          detAscensor.className = `ed-badge ${ed.ascensor ? 'ok' : 'no'}`;
        }
        if (detRampa) {
          detRampa.textContent = `♿ Rampa: ${ed.rampa ? 'Sí' : 'No'}`;
          detRampa.className = `ed-badge ${ed.rampa ? 'ok' : 'no'}`;
        }
        if (detPasosRuta) detPasosRuta.innerHTML = '';
      });
    });
  }

  buscador.addEventListener('input', () => renderLista(buscador.value));

  btnRutaNumero?.addEventListener('click', async () => {
    if (!seleccionado || !detPasosRuta) return;
    try {
      const data = await API.ruta('e8', seleccionado.id, true);
      MAPA.mostrarRuta(data.coordenadas || []);
      detPasosRuta.innerHTML = (data.instrucciones || []).map(p => `<li>${p}</li>`).join('');
    } catch (e) {
      detPasosRuta.innerHTML = '<li>No se pudo calcular ruta accesible</li>';
    }
  });

  renderLista();
}

async function cargarEstadoAscensores() {
  try {
    const ascensores = await API.ascensores();
    const div = document.getElementById('estadoAscensores');
    if (!div) return;
    div.innerHTML = ascensores.map(a => `
      <div class="estado-item">
        <span>
          <span class="estado-dot ${a.disponible ? 'dot-ok' : 'dot-no'}" aria-hidden="true"></span>
          ${a.nombre.replace('Ascensor ', '')}
        </span>
        <span style="font-size:.75rem;font-weight:600;color:${a.disponible ? '#27ae60' : '#e74c3c'}">
          ${a.disponible ? 'OK' : 'Fuera de servicio'}
        </span>
      </div>
    `).join('');
  } catch (e) {
    const div = document.getElementById('estadoAscensores');
    if (div) div.innerHTML = '<div class="loading-mini">No se pudo cargar</div>';
  }
}

function mostrarPanelInfo() {
  document.getElementById('panelInfo').classList.remove('hidden');
  document.getElementById('panelEdificio').classList.add('hidden');
  document.getElementById('panelBanos').classList.add('hidden');
  document.getElementById('panelZonas').classList.add('hidden');
  MAPA.edificioSeleccionado = null;
  MAPA.limpiarRuta();
}

function mostrarModal(titulo, contenido) {
  document.getElementById('modalTitulo').textContent = titulo;
  document.getElementById('modalCuerpo').innerHTML = contenido;
  document.getElementById('modalOverlay').classList.remove('hidden');
}

function cerrarModal() {
  document.getElementById('modalOverlay').classList.add('hidden');
}
