const N = 20, MAX_FALLOS = 2, LETRAS = 'ABCD';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
let P = [], test = [], pos = 0, resp = [];

const iconos = () => window.lucide && lucide.createIcons();

function barajar(a){ a = [...a]; for (let i = a.length - 1; i > 0; i--){ const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }

/* ---------- Vistas ---------- */
function mostrar(){
  const v = (location.hash || '#inicio').slice(1);
  const vista = ['test', 'repasar'].includes(v) ? v : 'inicio';
  document.querySelectorAll('.vista').forEach(s => s.hidden = s.id !== 'vista-' + vista);
  document.querySelectorAll('nav a').forEach(a => a.classList.toggle('activo', a.hash === '#' + vista));
  if (vista === 'test') nuevoTest();
  if (vista === 'repasar') pintarLista();
  if (v !== 'fuentes') scrollTo(0, 0);
}

/* ---------- Test ---------- */
function nuevoTest(){
  test = barajar(P).slice(0, N); pos = 0; resp = [];
  $('#t-res').hidden = true; $('#t-preg').hidden = false;
  $('.test-cab').hidden = false; $('#t-prog').hidden = false;
  pintarPregunta();
}

function pintarPregunta(){
  const p = test[pos];
  $('#t-num').textContent = `Pregunta ${pos + 1} de ${N}`;
  const bien = resp.filter((r, i) => r === test[i].a).length;
  $('#t-marc').textContent = `${bien} bien · ${resp.length - bien} mal`;
  $('#t-prog').innerHTML = test.map((q, i) =>
    `<li class="${i < resp.length ? (resp[i] === q.a ? 'ok' : 'ko') : i === pos ? 'ahora' : ''}"></li>`).join('');

  $('#t-preg').classList.toggle('sin-img', !p.img);
  $('#t-imgbox').hidden = !p.img;
  if (p.img) { $('#t-img').src = p.img; $('#t-img').alt = 'Imagen de la pregunta'; }
  $('#t-enun').textContent = p.q;
  $('#t-opts').innerHTML = p.o.map((t, i) =>
    `<button class="op" data-i="${i}"><span class="l">${LETRAS[i]}</span><span>${esc(t)}</span></button>`).join('');
  $('#t-det').hidden = true;
  $('#t-sig').hidden = true;
  $('#t-origen').textContent = `Revista DGT nº ${p.n} · ${p.f}`;
}

$('#t-opts').addEventListener('click', e => {
  const b = e.target.closest('.op'); if (!b || b.disabled) return;
  const p = test[pos], elegida = +b.dataset.i;
  resp.push(elegida);
  document.querySelectorAll('#t-opts .op').forEach((o, i) => {
    o.disabled = true;
    if (i === p.a) o.classList.add('ok');
    else if (i === elegida) o.classList.add('ko');
  });
  if (p.d) { $('#t-det').textContent = p.d; $('#t-det').hidden = false; }
  $('#t-sig').innerHTML = (pos === N - 1 ? 'Ver resultado' : 'Siguiente') + '<i data-lucide="arrow-right"></i>';
  $('#t-sig').hidden = false; iconos(); $('#t-sig').focus({preventScroll: true});
  const bien = resp.filter((r, i) => r === test[i].a).length;
  $('#t-marc').textContent = `${bien} bien · ${resp.length - bien} mal`;
  document.querySelectorAll('#t-prog li')[pos].className = elegida === p.a ? 'ok' : 'ko';
});

$('#t-sig').addEventListener('click', () => {
  if (pos < N - 1) { pos++; pintarPregunta(); $('#vista-test').scrollIntoView({behavior: 'smooth'}); }
  else resultado();
});

function resultado(){
  const fallos = test.map((p, i) => ({p, r: resp[i]})).filter(x => x.r !== x.p.a);
  const apto = fallos.length <= MAX_FALLOS;
  $('#t-preg').hidden = true; $('.test-cab').hidden = true; $('#t-prog').hidden = true;
  $('#t-res').hidden = false;
  const t = $('#r-tit'); t.textContent = apto ? 'Apto' : 'No apto'; t.className = apto ? 'apto' : 'noapto';
  $('#r-sub').textContent = `${N - fallos.length} de ${N} bien, ${fallos.length} ${fallos.length === 1 ? 'fallo' : 'fallos'}. Para aprobar hace falta un 90 %: como mucho ${MAX_FALLOS} fallos.`;
  $('#r-fallos').innerHTML = fallos.length ? `<h3 class="fallos-tit">Tus fallos</h3>` + fallos.map(({p, r}) => `
    <div class="fallo${p.img ? '' : ' sin-img'}">
      ${p.img ? `<img src="${p.img}" alt="" loading="lazy">` : ''}
      <div>
        <h3>${esc(p.q)}</h3>
        <p class="tu">Tu respuesta: ${LETRAS[r]}. ${esc(p.o[r])}</p>
        <p class="bien">Correcta: ${LETRAS[p.a]}. ${esc(p.o[p.a])}</p>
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
        <small>Revista DGT nº ${p.n} · ${esc(p.f)}</small>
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
  P = d; $('#n-total').textContent = P.length;
  addEventListener('hashchange', mostrar); mostrar(); iconos();
});
