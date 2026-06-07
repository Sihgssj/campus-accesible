/* ── audio.js ── HU03: Instrucciones por audio (Web Speech API) ── */
const AUDIO = {
  activo: false,
  utterance: null,

  hablar(texto) {
    if (!('speechSynthesis' in window)) {
      console.warn('Audio no soportado en este navegador');
      return;
    }
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(texto);
    u.lang = 'es-ES';
    u.rate = 0.95;
    u.pitch = 1;
    AUDIO.utterance = u;
    window.speechSynthesis.speak(u);
  },

  detener() {
    if ('speechSynthesis' in window) window.speechSynthesis.cancel();
  },

  leerInstrucciones(instrucciones) {
    if (!AUDIO.activo) return;
    const texto = instrucciones.join('. ');
    AUDIO.hablar(texto);
  },

  leerEdificio(edificio) {
    if (!AUDIO.activo) return;
    let texto = `${edificio.nombre}. `;
    if (edificio.descripcion) texto += `${edificio.descripcion}. `;
    texto += edificio.rampa ? 'Tiene rampa de acceso. ' : 'No tiene rampa de acceso. ';
    texto += edificio.ascensor ? 'Tiene ascensor disponible.' : 'No tiene ascensor.';
    AUDIO.hablar(texto);
  },

  toggle() {
    AUDIO.activo = !AUDIO.activo;
    if (!AUDIO.activo) AUDIO.detener();
    return AUDIO.activo;
  }
};

// Conectar botón global de audio
document.addEventListener('DOMContentLoaded', () => {
  const btn = document.getElementById('btnAudio');
  if (btn) {
    btn.addEventListener('click', () => {
      const activo = AUDIO.toggle();
      btn.setAttribute('aria-pressed', activo);
      btn.style.background = activo ? 'rgba(255,255,255,0.35)' : '';
      btn.title = activo ? 'Audio activo — click para desactivar' : 'Activar instrucciones de audio';
      if (activo) AUDIO.hablar('Audio activado. Campus Accesible listo para guiarte.');
    });
  }
});
