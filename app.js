const N = 30, MAX_FALLOS = 3, MINUTOS = 30, LETRAS = 'ABCD';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let P = [], test = [], pos = 0, resp = [], corregidas = [], terminado = false, fin = 0, reloj = null;

const iconos = () => window.lucide && lucide.createIcons();
let modoCorregir = false;
const corregirAlMomento = () => modoCorregir;

/* Procedencia: revista de la DGT (con número) o simulador oficial de examen */
const origen = p => p.n ? `Revista DGT nº ${p.n}${p.f ? ` · ${p.f}` : ``}` : p.f;
function barajar(a){ a = [...a]; for (let i = a.length - 1; i > 0; i--){ const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* Preferencia guardada en este navegador */
try { $('#corregir').checked = localStorage.getItem('corregir') === '1'; } catch (e) {}
$('#corregir').addEventListener('change', e => { try { localStorage.setItem('corregir', e.target.checked ? '1' : '0'); } catch (err) {} });

/* ---------- Vistas ---------- */
function mostrar(){
  const v = (location.hash || '#inicio').slice(1);
  const vista = ['test', 'repasar'].includes(v) ? v : 'inicio';
  document.querySelectorAll('.vista').forEach(s => s.hidden = s.id !== 'vista-' + vista);
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('activo', a.hash === '#' + vista));
  if (vista === 'test') nuevoTest(); else pararReloj();
  if (vista === 'repasar') pintarLista();
  if (v !== 'fuentes') scrollTo(0, 0);
}

/* ---------- Reloj de 30 minutos ---------- */
function pararReloj(){ clearInterval(reloj); reloj = null; }
function tic(){
  const s = Math.max(0, Math.round((fin - Date.now()) / 1000));
  const t = $('#t-reloj');
  t.textContent = `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  t.classList.toggle('poco', s <= 300);
  if (s === 0) resultado(true);
}

/* ---------- Test ---------- */
function nuevoTest(){
  modoCorregir = $('#corregir').checked;
  test = barajar(P).slice(0, N); pos = 0;
  resp = Array(N).fill(null); corregidas = Array(N).fill(false); terminado = false;
  delete $('#t-sig').dataset.aviso; $('#t-aviso').hidden = true;
  $('#t-res').hidden = true; $('#t-preg').hidden = false;
  $('.test-cab').hidden = false; $('#t-prog').hidden = false;
  $('#t-modo').textContent = corregirAlMomento() ? 'Corrección al responder' : 'Corrección al final';
  pararReloj(); fin = Date.now() + MINUTOS * 60000; tic(); reloj = setInterval(tic, 1000);
  pintarPregunta();
}

function pintarProgreso(){
  $('#t-prog').innerHTML = test.map((q, i) => {
    let c = '';
    if (corregidas[i]) c = resp[i] === q.a ? 'ok' : 'ko';
    else if (resp[i] !== null) c = 'hecha';
    if (i === pos) c += ' ahora';
    return `<li class="${c}"></li>`;
  }).join('');
  const hechas = resp.filter(r => r !== null).length;
  $('#t-marc').textContent = `${hechas} de ${N} respondidas`;
}

function pintarPregunta(){
  const p = test[pos], r = resp[pos], ver = corregidas[pos];
  $('#t-num').textContent = `Pregunta ${pos + 1} de ${N}`;
  $('#t-preg').classList.toggle('sin-img', !p.img);
  $('#t-imgbox').hidden = !p.img;
  if (p.img) { $('#t-img').src = p.img; $('#t-img').alt = 'Imagen de la pregunta'; }
  $('#t-enun').textContent = p.q;
  $('#t-opts').innerHTML = p.o.map((t, i) => {
    let c = 'op';
    if (ver) { if (i === p.a) c += ' ok'; else if (i === r) c += ' ko'; }
    else if (i === r) c += ' elegida';
    return `<button class="${c}" data-i="${i}" ${ver ? 'disabled' : ''}><span class="l">${LETRAS[i]}</span><span>${esc(t)}</span></button>`;
  }).join('');
  $('#t-det').hidden = !(ver && p.d);
  if (ver && p.d) $('#t-det').textContent = p.d;
  $('#t-ant').hidden = pos === 0;
  $('#t-sig').innerHTML = (pos === N - 1 ? 'Terminar test' : 'Siguiente') + '<i data-lucide="arrow-right"></i>';
  $('#t-origen').textContent = origen(p);
  pintarProgreso(); iconos();
}

$('#t-opts').addEventListener('click', e => {
  const b = e.target.closest('.op'); if (!b || b.disabled || terminado) return;
  resp[pos] = +b.dataset.i;
  if (corregirAlMomento()) corregidas[pos] = true;
  pintarPregunta();
});

$('#t-ant').addEventListener('click', () => { if (pos > 0) { pos--; pintarPregunta(); } });
$('#t-sig').addEventListener('click', () => {
  if (pos < N - 1) { pos++; pintarPregunta(); $('#vista-test').scrollIntoView({behavior: 'smooth'}); return; }
  const sin = resp.filter(r => r === null).length;
  if (sin && !$('#t-sig').dataset.aviso) {
    $('#t-aviso').textContent = `Te quedan ${sin} sin responder; cuentan como fallo. Pulsa otra vez para terminar.`;
    $('#t-aviso').hidden = false; $('#t-sig').dataset.aviso = 1; return;
  }
  resultado(false);
});
$('#t-prog').addEventListener('click', e => {
  const li = e.target.closest('li'); if (!li) return;
  pos = [...li.parentNode.children].indexOf(li); pintarPregunta();
});

function resultado(porTiempo){
  if (terminado) return;
  terminado = true; pararReloj();
  delete $('#t-sig').dataset.aviso; $('#t-aviso').hidden = true;
  const fallos = test.map((p, i) => ({p, r: resp[i]})).filter(x => x.r !== x.p.a);
  const apto = fallos.length <= MAX_FALLOS;
  $('#t-preg').hidden = true; $('.test-cab').hidden = true; $('#t-prog').hidden = true;
  $('#t-res').hidden = false;
  const t = $('#r-tit'); t.textContent = apto ? 'Apto' : 'No apto'; t.className = apto ? 'apto' : 'noapto';
  $('#r-sub').textContent = (porTiempo ? 'Se acabaron los 30 minutos. ' : '') +
    `${N - fallos.length} de ${N} bien, ${fallos.length} ${fallos.length === 1 ? 'fallo' : 'fallos'}. Para aprobar hace falta un mínimo de ${N - MAX_FALLOS} aciertos (como mucho ${MAX_FALLOS} fallos).`;
  $('#r-fallos').innerHTML = fallos.length ? `<h3 class="fallos-tit">Tus fallos</h3>` + fallos.map(({p, r}) => `
    <div class="fallo${p.img ? '' : ' sin-img'}">
      ${p.img ? `<img src="${p.img}" alt="" loading="lazy">` : ''}
      <div>
        <h3>${esc(p.q)}</h3>
        <p class="tu">${r === null ? 'Sin responder' : `Tu respuesta: ${LETRAS[r]}. ${esc(p.o[r])}`}</p>
        <p class="bien">Correcta: ${LETRAS[p.a]}. ${esc(p.o[p.a])}</p>
        ${p.d ? `<p class="nota">${esc(p.d)}</p>` : ''}
      </div>
    </div>`).join('') : '';
  iconos(); scrollTo(0, 0);
}
$('#r-otro').addEventListener('click', () => { nuevoTest(); scrollTo(0, 0); });

/* ---------- Repasar ---------- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
function pintarLista(){
  const q = norm($('#buscar').value.trim());
  const lista = q ? P.filter(p => norm(p.q + ' ' + p.o.join(' ')).includes(q)) : P;
  $('#rep-n').textContent = q ? `${lista.length} de ${P.length} preguntas` : `${P.length} preguntas`;
  $('#lista').innerHTML = lista.map(p => `
    <article class="ficha${p.img ? '' : ' sin-img'}" data-id="${p.id}">
      ${p.img ? `<img src="${p.img}" alt="" loading="lazy">` : ''}
      <div>
        <h3>${esc(p.q)}</h3>
        <ol>${p.o.map((t, i) => `<li class="${i === p.a ? 'ok' : ''}"><b>${LETRAS[i]}.</b><span>${esc(t)}</span></li>`).join('')}</ol>
        <button class="ver">Ver respuesta</button>
        ${p.d ? `<p class="detalle" hidden>${esc(p.d)}</p>` : ''}
        <small>${esc(origen(p))}</small>
      </div>
    </article>`).join('');
}
$('#lista').addEventListener('click', e => {
  const b = e.target.closest('.ver'); if (!b) return;
  const f = b.closest('.ficha'), abierta = f.classList.toggle('abierta');
  b.textContent = abierta ? 'Ocultar respuesta' : 'Ver respuesta';
  const d = f.querySelector('.detalle'); if (d) d.hidden = !abierta;
});
let tBus; $('#buscar').addEventListener('input', () => { clearTimeout(tBus); tBus = setTimeout(pintarLista, 150); });

/* ---------- Arranque ---------- */
fetch('preguntas.json').then(r => r.json()).then(d => {
  P = d; document.querySelectorAll('.n-total').forEach(e => e.textContent = P.length);
  addEventListener('hashchange', mostrar); mostrar(); iconos();
});
