/* =========================================================
   SUENA MICROCENTRO — JS COMPLETO (con Cola 3×3 y Drop fix)
   ========================================================= */

/* ========== Intro → App y Volver ========== */
document.addEventListener('DOMContentLoaded', () => {
  const intro = document.getElementById('intro');
  const app   = document.getElementById('app');
  const goApp = document.getElementById('goApp');
  const back  = document.getElementById('goIntro');
  const hotspot = document.getElementById('goHotspot'); // ya existe en tu HTML

  function showApp(){
    if (!intro || !app) return;
    intro.classList.add('fade');      // oculta intro
    app.style.display = 'block';      // muestra app
    try{ ajustarEscala && ajustarEscala(); }catch(e){}
  }
  function showIntro(){
    if (!intro || !app) return;
    intro.classList.remove('fade');   // muestra intro
    app.style.display = 'none';       // oculta app
  }

  if (goApp) goApp.setAttribute('type','button');
  if (back)  back.setAttribute('type','button');

  // Adelante (botón flecha)
  ['click','touchstart'].forEach(evt=>{
    goApp && goApp.addEventListener(evt, e=>{ e.preventDefault(); showApp(); }, {passive:false});
  });

  // Hotspot naranja de la intro
  ['click','touchstart'].forEach(evt=>{
    hotspot && hotspot.addEventListener(evt, e=>{ e.preventDefault(); showApp(); }, {passive:false});
  });

  // Teclado: → / Enter / Espacio
  window.addEventListener('keydown', (e)=>{
    if(e.key==='ArrowRight' || e.key==='Enter' || e.key===' '){
      if(intro && getComputedStyle(intro).visibility!=='hidden'){
        e.preventDefault(); showApp();
      }
    }
  });

  // Volver
  ['click','touchstart'].forEach(evt=>{
    back && back.addEventListener(evt, e=>{ e.preventDefault(); showIntro(); }, {passive:false});
  });

  // Si querés ocultar la flecha lateral en la intro (ya usás el hotspot)
  if (goApp && intro) {
    // la flecha existe pero la dejamos oculta en intro
    goApp.style.display = 'none';
  }
});

/* ========== Estado general de la App ========== */
const state = {
  master:.85, cross:.50,
  sector: 'Corrientes',
  layers:{
    autos:{on:true, vol:.70, pan:0, filt:0, rev:.10},
    camiones:{on:true, vol:.65, pan:0, filt:0, rev:.14},
    motos:{on:true, vol:.55, pan:0, rev:.08, filt:0},
    personas:{on:true, vol:.48, pan:0, rev:.30, filt:0}
  },
  rate:1, A:null, B:null, time:0,
  // Cola de videos
  videoQueue: [], 
  currentVideoIndex: -1 // -1 = sin video activo
};

/* ========== Sectores ========== */
const SECTORES = [{id:'Corrientes'},{id:'9 de Julio'},{id:'Florida'},{id:'Reconquista'}];
const secWrap = document.getElementById('sectors');

function setSector(id, el){
  if (secWrap) {
    [...secWrap.children].forEach(c=>c.classList.remove('active'));
    if(el) el.classList.add('active');
  }
  state.sector=id;
  const h = document.getElementById('sectorTitle');
  if (h) h.textContent = `PANTALLA — ${id}`;
}

if (secWrap) {
  SECTORES.forEach((s,i)=>{
    const el=document.createElement('div');
    el.className='sector'+(i===0?' active':'');
    el.innerHTML = `${s.id} <span class="dot"></span>`;
    el.onclick=()=>setSector(s.id, el);
    secWrap.appendChild(el);
  });
  setSector('Corrientes', secWrap.children[0]);
}

/* ========== Drag & Drop de video con Cola 3×3 ========== */
const vid  = document.getElementById('vid');
const hint = document.getElementById('hint');
const drop = document.getElementById('drop');

// grilla/slots existentes en tu HTML
const videoGridEl = document.getElementById('videoQueue');
const videoSlots  = () => videoGridEl ? Array.from(videoGridEl.querySelectorAll('.slot')) : [];

// evitar que el navegador abra el archivo al soltar
['dragover','drop'].forEach(evt=>window.addEventListener(evt,e=>e.preventDefault()));

if (drop) {
  drop.addEventListener('dragover',e=>{
    e.preventDefault();
    drop.style.outline='2px dashed var(--te-orange)';
  });
  drop.addEventListener('dragleave',()=> drop.style.outline='none');

  drop.addEventListener('drop',e=>{
    e.preventDefault();
    drop.style.outline='none';

    const files = Array.from(e.dataTransfer.files).filter(f => f.type.startsWith('video/'));
    if (files.length === 0) return;

    files.forEach(f => {
      state.videoQueue.push({ name: f.name, url: URL.createObjectURL(f) });
    });

    renderVideoQueue();

    if (state.currentVideoIndex === -1) {
      loadVideoFromQueue(0);
      if (vid) {
        vid.play();
        playing = true;
        const playBtn = document.getElementById('play');
        if (playBtn) playBtn.textContent = '❚❚ Pause';
      }
    }
  });
}

/**
 * Carga y establece un video de la cola como el video principal.
 * @param {number} index - Índice del video en la cola.
 */
function loadVideoFromQueue(index) {
  if (!vid) return;
  if (index >= 0 && index < state.videoQueue.length) {
    state.currentVideoIndex = index;
    vid.src = state.videoQueue[index].url;
    if (hint) hint.style.display = 'none';
    renderVideoQueue(); // actualiza 'current'
  } else {
    // Cola vacía
    vid.src = '';
    state.currentVideoIndex = -1;
    if (hint) hint.style.display = 'flex';
    renderVideoQueue();
  }
}

/**
 * Renderiza la cola en los 9 slots ya presentes en el HTML (#videoQueue).
 */
function renderVideoQueue() {
  if (!videoGridEl) return;

  // Reemplazar cada slot por un clon para limpiar handlers previos
  videoSlots().forEach((slot)=> {
    const clone = slot.cloneNode(true);
    slot.parentNode.replaceChild(clone, slot);
  });

  // Repintar con el estado actual
  videoSlots().forEach((slot, i) => {
    const v = state.videoQueue[i];

    // Estado base
    slot.classList.remove('empty', 'current');
    slot.innerHTML = '';

    if (!v) {
      // slot vacío
      slot.classList.add('empty');
      const plus = document.createElement('span');
      plus.textContent = '+';
      slot.appendChild(plus);
      return;
    }

    // Texto con nombre del archivo
    const name = document.createElement('span');
    name.style.fontSize = '10px';
    name.style.textAlign = 'center';
    name.style.padding = '4px';
    name.style.wordBreak = 'break-word';
    name.textContent = v.name;
    slot.appendChild(name);

    // Marcar el slot actual
    if (i === state.currentVideoIndex) slot.classList.add('current');

    // Click = cargar/reproducir
    slot.addEventListener('click', () => {
      if (i !== state.currentVideoIndex) {
        loadVideoFromQueue(i);
        if (vid) {
          vid.play();
          playing = true;
          const playBtn = document.getElementById('play');
          if (playBtn) playBtn.textContent = '❚❚ Pause';
        }
      }
    });

    // Botón remover (esquina sup. derecha)
    const remove = document.createElement('button');
    remove.textContent = '×';
    remove.title = 'Remover';
    Object.assign(remove.style, {
      position: 'absolute', top: '2px', right: '4px',
      border: '0', background: 'transparent', cursor: 'pointer',
      fontSize: '14px', lineHeight: '1'
    });
    remove.addEventListener('click', (e) => {
      e.stopPropagation();
      removeVideoFromQueue(i);
    });
    slot.style.position = 'relative';
    slot.appendChild(remove);
  });
}

/**
 * Elimina un video de la cola.
 * @param {number} index - Índice del video a eliminar.
 */
function removeVideoFromQueue(index) {
  if (index < 0 || index >= state.videoQueue.length) return;

  // Liberar URL
  try { URL.revokeObjectURL(state.videoQueue[index].url); } catch(e){}

  // Remover el video
  state.videoQueue.splice(index, 1);

  // Si eliminamos el que está reproduciéndose
  if (index === state.currentVideoIndex) {
    const nextIndex = (state.videoQueue.length > 0) ? 0 : -1;
    loadVideoFromQueue(nextIndex);
    const playBtn = document.getElementById('play');
    if (nextIndex === -1) {
      if (playBtn) playBtn.textContent = '▶︎ Play';
      playing = false;
    } else {
      if (vid) vid.pause();
      if (playBtn) playBtn.textContent = '▶︎ Play';
      playing = false;
    }
  } else if (index < state.currentVideoIndex) {
    // Ajustar índice actual si borramos uno previo
    state.currentVideoIndex--;
  }

  renderVideoQueue();
}

// Inicializar grilla al cargar
window.addEventListener('load', renderVideoQueue);

/* ========== Transporte / Reproducción ========== */
let playing=false;
const scrub=document.getElementById('scrub');
const tempo=document.getElementById('tempo');

document.getElementById('play')?.addEventListener('click', ()=>{
  if(!vid) return;
  if(state.currentVideoIndex === -1) return; // no hay video
  playing=!playing;
  if(playing){ vid.play(); } else { vid.pause(); }
  document.getElementById('play').textContent = playing ? '❚❚ Pause' : '▶︎ Play';
});

document.getElementById('slow')?.addEventListener('click', ()=>{
  state.rate=Math.max(.5, +(state.rate-.25).toFixed(2));
  if(vid) vid.playbackRate=state.rate;
  if(tempo) tempo.textContent=state.rate+'×';
});
document.getElementById('fast')?.addEventListener('click', ()=>{
  state.rate=Math.min(2, +(state.rate+.25).toFixed(2));
  if(vid) vid.playbackRate=state.rate;
  if(tempo) tempo.textContent=state.rate+'×';
});
document.getElementById('jogB')?.addEventListener('click', ()=>{
  if(!vid) return;
  vid.currentTime=Math.max(0, vid.currentTime-1);
});
document.getElementById('jogF')?.addEventListener('click', ()=>{
  if(!vid) return;
  vid.currentTime=Math.min(vid.duration||9999, vid.currentTime+1);
});
document.getElementById('grid')?.addEventListener('click', ()=>{
  const g=document.getElementById('gridOverlay');
  g && g.classList.toggle('on');
});
document.getElementById('full')?.addEventListener('click', ()=>{
  if(vid && vid.requestFullscreen) vid.requestFullscreen();
});
document.getElementById('muteAll')?.addEventListener('click', ()=>{
  Object.values(state.layers).forEach(l=>{
    l._lastVol = l.vol || l._lastVol || .6; l.vol=0; l.on=false;
  });
  syncSliders();
});

/* Timeline */
if (scrub) {
  scrub.oninput = ()=>{ if(!vid?.duration) return; vid.currentTime = (scrub.value/1000)*vid.duration; };
}
if (vid) {
  vid.ontimeupdate=()=>{ if(vid.duration && scrub) scrub.value=Math.floor(1000*(vid.currentTime/vid.duration)); };
}

/* ========== Pistas por sector ========== */
const TRACKS = [
  {key:'autos', label:'Autos', hasMid:false},
  {key:'camiones', label:'Camiones', hasMid:false},
  {key:'motos', label:'Motos/Bicis', hasMid:false},
  {key:'personas', label:'Personas', hasMid:false},
];
const tracksWrap=document.getElementById('tracks');

if (tracksWrap) {
  TRACKS.forEach(t=>{
    const el=document.createElement('div'); el.className='stack';
    el.innerHTML = `
      <h4>${t.label}</h4>
      <div class="switch">
        <span class="small">ENC.</span>
        <label class="sw"><input id="on-${t.key}" type="checkbox" ${state.layers[t.key].on?'checked':''}><span></span></label>
        <span class="small" style="margin-left:auto">Nivel</span>
        <div class="vu"><span id="vu-${t.key}"></span></div>
      </div>
      <div class="small">Volumen</div><input class="slider" id="vol-${t.key}" type="range" min="0" max="100" value="${Math.round(state.layers[t.key].vol*100)}">
      <div class="small">Pan</div><input class="slider" id="pan-${t.key}" type="range" min="-1" max="1" step="0.01" value="${state.layers[t.key].pan}">
      <div class="small">Filtro (LP↔HP)</div><input class="slider" id="filt-${t.key}" type="range" min="-100" max="100" value="${state.layers[t.key].filt}">
      <div class="small">Reverb</div><input class="slider" id="rev-${t.key}" type="range" min="0" max="100" value="${Math.round(state.layers[t.key].rev*100)}">
    `;
    tracksWrap.appendChild(el);

    // ENC. con memoria de volumen
    document.getElementById(`on-${t.key}`).onchange = e => {
      const l = state.layers[t.key];
      if (e.target.checked) { l.on = true; l.vol = (l._lastVol ?? (l.vol || .6)); }
      else { l.on = false; l._lastVol = l.vol || l._lastVol || .6; l.vol = 0; }
      syncSliders();
    };

    document.getElementById(`vol-${t.key}`).oninput  = e => state.layers[t.key].vol  = +e.target.value/100;
    document.getElementById(`pan-${t.key}`).oninput  = e => state.layers[t.key].pan  = +e.target.value;
    document.getElementById(`filt-${t.key}`).oninput = e => state.layers[t.key].filt = +e.target.value;
    document.getElementById(`rev-${t.key}`).oninput  = e => state.layers[t.key].rev  = +e.target.value/100;

    // VU (simulado)
    setInterval(()=>{ 
      const l=state.layers[t.key];
      const v=Math.max(8, Math.min(92, (l.vol*100) + (Math.random()*16-8)));
      const vu=document.getElementById(`vu-${t.key}`);
      if (vu) vu.style.width = v+'%';
    }, 120);
  });
}

function syncSliders(){
  TRACKS.forEach(t=>{
    const l=state.layers[t.key];
    const on  = document.getElementById(`on-${t.key}`);
    const vol = document.getElementById(`vol-${t.key}`);
    if (on)  on.checked = l.on;
    if (vol) vol.value  = Math.round(l.vol*100);
  });
}

/* ========== Perillas (knobs) ========== */
function attachKnob(el, key, initVal){
  if (!el) return;
  let v = initVal, dragging=false, startY=0, startV=initVal;
  const face = el.querySelector('.face');
  const set = (nv)=>{
    v = Math.min(1, Math.max(0, nv));
    const deg = (v*270 - 135);
    el.style.setProperty('--rot', deg+'deg');
    if (face) face.style.transform = `rotate(${deg}deg)`;
    const kv = document.getElementById(`k-${key}`);
    if (kv) kv.textContent = v.toFixed(2);
    state[key] = v;
  };
  set(v);
  const onDown = (e)=>{ dragging=true; startY = (e.touches? e.touches[0].clientY: e.clientY); startV=v; e.preventDefault(); };
  const onMove = (e)=>{ if(!dragging) return; const y = (e.touches? e.touches[0].clientY: e.clientY); const dy = (startY - y); set(startV + dy/320); };
  const onUp = ()=> dragging=false;
  el.addEventListener('mousedown',onDown); el.addEventListener('touchstart',onDown,{passive:false});
  window.addEventListener('mousemove',onMove); window.addEventListener('touchmove',onMove,{passive:false});
  window.addEventListener('mouseup',onUp); window.addEventListener('touchend',onUp);
}

attachKnob(document.querySelector('.knob[data-map="master"]'), 'master', state.master);
attachKnob(document.querySelector('.knob[data-map="cross"]'),  'cross',  state.cross);

/* ========== Export JSON ========== */
document.getElementById('saveJSON')?.addEventListener('click', ()=>{
  const payload = {
    sector: state.sector,
    master: state.master,
    cross:  state.cross,
    layers: state.layers,
    rate:   state.rate,
    A: state.A, B: state.B,
    time: vid?.currentTime || 0,
    videoQueue: state.videoQueue.map(v => v.name),
    currentVideo: state.currentVideoIndex
  };
  const blob = new Blob([JSON.stringify(payload,null,2)], {type:'application/json'});
  const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='suena-sinfonia.json'; a.click();
});

/* ========== Escalado del chasis ========== */
function ajustarEscala() {
  const wrap = document.querySelector('.wrap');
  if(!wrap) return;
  const h = window.innerHeight;
  const w = window.innerWidth;
  const scaleY = h / (wrap.offsetHeight + 40);
  const scaleX = w / (wrap.offsetWidth  + 40);
  let scale = Math.min(scaleX, scaleY);
  if (scale < 1) {
    wrap.style.transform = `scale(${scale})`;
    wrap.style.transformOrigin = 'top center';
  } else {
    wrap.style.transform = 'none';
    wrap.style.transformOrigin = 'top center';
  }
}
window.addEventListener('resize', ajustarEscala);
window.addEventListener('load', ajustarEscala);
// === Fallback robusto de hotspot: clic en #intro dentro del rectángulo del botón ===
document.addEventListener('DOMContentLoaded', () => {
  const intro   = document.getElementById('intro');
  const app     = document.getElementById('app');
  const hotspot = document.getElementById('goHotspot');

  // Usa tu misma función si existe, sino hace el cambio básico
  const showAppSafe = () => {
    try { 
      if (typeof showApp === 'function') { showApp(); return; }
    } catch(_) {}
    if (intro) intro.classList.add('fade');
    if (app)   app.style.display = 'block';
  };

  if (!intro || !hotspot) return;

  // Forzamos que el botón tenga caja (por si CSS no aplica aún)
  hotspot.style.position = hotspot.style.position || 'absolute';

  // Escuchamos el click en TODO el #intro
  intro.addEventListener('click', (e) => {
    // caja real del hotspot en pantalla (aunque no reciba eventos)
    const r = hotspot.getBoundingClientRect();
    const x = e.clientX, y = e.clientY;

    // ¿el click cayó dentro del rectángulo del hotspot?
    const inside = x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
    if (inside) {
      e.preventDefault();
      e.stopPropagation();
      showAppSafe();
    }
  }, { passive: false });
});
// ---------- Hotspot ultra-robusto (captura global) ----------
(function(){
  const intro   = document.getElementById('intro');
  const app     = document.getElementById('app');
  const hotspot = document.getElementById('goHotspot');

  if (!intro || !hotspot) return;

  // Función para pasar a la app sin depender de scopes
  const showAppSafe = () => {
    try {
      // si tu showApp() existe en otro scope, usalo
      if (typeof showApp === 'function') { showApp(); return; }
    } catch(_) {}
    intro.classList.add('fade');
    app && (app.style.display = 'block');
  };

  // helper: ¿intro visible?
  const introVisible = () => {
    const s = getComputedStyle(intro);
    return s.visibility !== 'hidden' && s.display !== 'none' && !intro.classList.contains('fade');
  };

  // Detección de click/touch dentro del rectángulo del hotspot
  const handler = (e) => {
    if (!introVisible()) return;

    // usar coordenadas del evento (soporta touch/pointer/mouse)
    const pt = ('clientX' in e) ? {x: e.clientX, y: e.clientY}
             : (e.touches && e.touches[0]) ? {x: e.touches[0].clientX, y: e.touches[0].clientY}
             : null;
    if (!pt) return;

    const r = hotspot.getBoundingClientRect();
    const inside = pt.x >= r.left && pt.x <= r.right && pt.y >= r.top && pt.y <= r.bottom;

    if (inside) {
      // frená TODO (aunque alguien haga stopPropagation en burbujeo)
      e.preventDefault();
      e.stopImmediatePropagation();
      showAppSafe();
    }
  };

  // Captura en la FASE DE CAPTURA para ganar prioridad
  document.addEventListener('pointerdown', handler, {capture: true, passive: false});
  document.addEventListener('click',       handler, {capture: true, passive: false});
  document.addEventListener('touchstart',  handler, {capture: true, passive: false});

  // Por si el layout cambia, recalcular en resize (getBoundingClientRect lo hace on-demand)
  window.addEventListener('resize', () => {});
})();
// ==================== FIX FINAL CLICK HOTSPOT ====================
window.addEventListener('click', (e) => {
  const intro = document.getElementById('intro');
  const app   = document.getElementById('app');
  const hotspot = document.getElementById('goHotspot');
  if (!intro || !app || !hotspot) return;

  // si el intro ya está oculto, no hacemos nada
  if (intro.classList.contains('fade')) return;

  // tomamos la caja visual del hotspot
  const r = hotspot.getBoundingClientRect();
  const x = e.clientX;
  const y = e.clientY;

  if (x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) {
    // clic dentro del área
    e.preventDefault();
    e.stopPropagation();
    intro.classList.add('fade');
    app.style.display = 'block';
    console.log('✅ Click detectado en zona naranja');
  }
});
