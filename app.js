const $ = id => document.getElementById(id);
const el = (tag, texto, classe) => { const e = document.createElement(tag); if (texto) e.textContent = texto; if (classe) e.className = classe; return e; };
const ligacao = (texto, url) => { const a = el('a', texto); a.href = url; a.target = '_blank'; a.rel = 'noopener'; return a; };
const D = DADOS, P = D.pessoas;

for (const s of document.querySelectorAll('main section')) { const a = el('a', s.querySelector('h2').textContent); a.href = '#' + s.id; $('menu').append(a); }

// Numeração Sosa: 1 = Gonçalo, pai de n = 2n, mãe de n = 2n+1.
const grau = ['Eu', 'Pais', 'Avós', 'Bisavós', 'Trisavós', 'Tetravós', 'Pentavós', 'Hexavós', 'Heptavós', 'Octavós', 'Nonavós', 'Decavós', '11.ºs avós', '12.ºs avós', '13.ºs avós'];
const geracao = n => Math.floor(Math.log2(n));
function parente(n) { if (n === 1) return 'Eu'; const g = geracao(n); return (n % 2 ? ['', 'Mãe', 'Avó', 'Bisavó', 'Trisavó', 'Tetravó', 'Pentavó', 'Hexavó', 'Heptavó', 'Octavó', 'Nonavó', 'Decavó', '11.ª avó', '12.ª avó', '13.ª avó'] : ['', 'Pai', 'Avô', 'Bisavô', 'Trisavô', 'Tetravô', 'Pentavô', 'Hexavô', 'Heptavô', 'Octavô', 'Nonavô', 'Decavô', '11.º avô', '12.º avô', '13.º avô'])[g] || g + '.ª geração'; }

// ---------- Ficha ----------
function abrir(n) {
  const p = P[n], c = $('fichaCorpo'); c.replaceChildren(el('p', parente(n), 'etiqueta'), el('h2', p ? p.nome : 'Por descobrir'));
  if (p) {
    if (p.datas) c.append(el('p', p.datas, 'datas'));
    for (const t of p.notas || []) c.append(el('p', t));
    if (D.irmaos[n]) { const u = el('ul'); for (const i of D.irmaos[n]) u.append(el('li', i)); c.append(el('h3', 'Irmãos'), u); }
    const familia = [['Pai', 2 * n], ['Mãe', 2 * n + 1], ['Filho(a)', n >> 1]].filter(([, k]) => P[k]);
    if (familia.length) { const d = el('div', '', 'familia'); for (const [r, k] of familia) { const b = el('button'); b.type = 'button'; b.append(el('small', r), P[k].nome); b.onclick = () => { mostrar(k); abrir(k); }; d.append(b); } c.append(el('h3', 'Família'), d); }
    const f = el('p', 'Fonte: ', 'fonte'); f.append(p.url ? ligacao(p.fonte, p.url) : p.fonte); c.append(f);
    for (const d of p.doc || []) { const a = ligacao('', d), i = el('img'); i.src = d; i.alt = 'Documento de ' + p.nome; i.loading = 'lazy'; a.append(i); c.append(a); }
  } else c.append(el('p', 'O nome costuma vir no registo de nascimento de ' + (P[n >> 1]?.nome || 'quem descende desta pessoa') + '.'));
  if (!$('ficha').open) $('ficha').showModal(); $('fichaCorpo').scrollTop = 0;
}
$('fechar').onclick = () => $('ficha').close();
$('ficha').onclick = e => { if (e.target === $('ficha')) $('ficha').close(); };

// ---------- Árvore ----------
// A árvore já tem centenas de pessoas. Só existem no ecrã os cartões que se veem; ao longe, tudo é pintado numa tela.
const L = 196, A = 112, dx = 28, LONGE = .3; // abaixo de 30% os nomes já não se leem
const mapa = $('mapa'), camada = $('camada'), tela = $('tela'), pincel = tela.getContext('2d');
const nos = Object.keys(P).map(Number), temPais = n => P[2 * n] || P[2 * n + 1];
const estreito = () => mapa.clientWidth < 700;
const abertosDeInicio = () => new Set(nos.filter(n => geracao(n) < (estreito() ? 1 : 3) && temPais(n)));
let abertos = abertosDeInicio(), pos = {}, lista = [], dy = 190, cam = { x: 0, y: 0, z: 1 };
const acima = n => [2 * n, 2 * n + 1].reduce((s, k) => s + (P[k] ? 1 + acima(k) : 0), 0);
const ramo = n => { while (n > 7) n >>= 1; return 'r' + n; };
const estiloRaiz = getComputedStyle(document.documentElement), cor = {}; for (let i = 1; i < 8; i++) cor['r' + i] = estiloRaiz.getPropertyValue('--r' + i).trim();

// Cada ramo encosta ao vizinho sem se sobrepor, geração a geração, para a árvore ficar o mais estreita possível.
function dispor() {
  pos = {}; const desvio = {};
  const por = n => {
    if (!P[n] || !abertos.has(n)) return { e: [0], d: [0] };
    const p = por(2 * n), m = por(2 * n + 1); let s = L + dx;
    for (let i = 0; i < Math.min(p.d.length, m.e.length); i++) s = Math.max(s, p.d[i] - m.e[i] + L + dx);
    desvio[2 * n] = -s / 2; desvio[2 * n + 1] = s / 2;
    const e = [0], d = [0];
    for (let i = 0; i < Math.max(p.e.length, m.e.length); i++) { e.push(Math.min((p.e[i] ?? Infinity) - s / 2, (m.e[i] ?? Infinity) + s / 2)); d.push(Math.max((p.d[i] ?? -Infinity) - s / 2, (m.d[i] ?? -Infinity) + s / 2)); }
    return { e, d };
  };
  const c = por(1), largura = Math.max(...c.d) - Math.min(...c.e) + L;
  dy = entre(largura / c.e.length / 2.6, 190, 420);
  const assentar = (n, x) => { pos[n] = { x, y: -geracao(n) * dy }; if (P[n] && abertos.has(n)) { assentar(2 * n, x + desvio[2 * n]); assentar(2 * n + 1, x + desvio[2 * n + 1]); } };
  assentar(1, 0);
  lista = Object.keys(pos).map(k => { const n = +k; return { n, x: pos[n].x, y: pos[n].y, f: pos[n >> 1], r: ramo(n), falta: !P[n] }; });
}
const cartoes = new Map();
function cartao(n) {
  const p = P[n], caixa = el('div', '', `no ${ramo(n)} ${p ? '' : 'falta'}`), b = el('button', '', 'pessoa'); b.type = 'button';
  b.append(el('small', parente(n)), el('strong', p ? p.nome : 'Por descobrir')); if (p?.datas) b.append(el('span', p.datas));
  b.onclick = () => abrir(n); b.onfocus = () => { mapa.scrollLeft = mapa.scrollTop = 0; if (b.matches(':focus-visible')) garantir(n); };
  caixa.append(b);
  if (p && temPais(n)) {
    const s = el('button', '', 'abre'), sim = abertos.has(n); s.type = 'button'; s.onclick = () => alternar(n);
    s.textContent = sim ? '−' : '+' + acima(n); s.setAttribute('aria-expanded', sim); s.setAttribute('aria-label', (sim ? 'Recolher' : 'Abrir') + ' os antepassados de ' + p.nome); s.title = sim ? 'Recolher' : 'Abrir antepassados';
    caixa.append(s);
  } else if (p) caixa.append(el('span', 'pais por descobrir', 'semPais'));
  caixa.style.transform = `translate(${pos[n].x - L / 2}px,${pos[n].y - A / 2}px)`;
  return caixa;
}
function pintar() {
  const w = mapa.clientWidth, h = mapa.clientHeight, q = Math.min(devicePixelRatio || 1, 2), z = cam.z;
  if (tela.width !== Math.round(w * q) || tela.height !== Math.round(h * q)) { tela.width = Math.round(w * q); tela.height = Math.round(h * q); }
  pincel.setTransform(q, 0, 0, q, 0, 0); pincel.clearRect(0, 0, w, h);
  const perto = z >= LONGE, lw = L * z, lh = A * z, visiveis = new Set();
  pincel.lineCap = 'round'; pincel.lineWidth = Math.max(3 * z, .8); pincel.globalAlpha = .75;
  for (const falta of [false, true]) {
    pincel.setLineDash(falta && perto ? [2 * z, 9 * z] : []);
    for (const r in cor) {
      pincel.strokeStyle = cor[r]; pincel.beginPath();
      for (const i of lista) {
        if (!i.f || i.r !== r || i.falta !== falta) continue;
        const x = i.x * z + cam.x, y1 = i.y * z + cam.y + lh / 2, fx = i.f.x * z + cam.x, y2 = i.f.y * z + cam.y - lh / 2;
        if (Math.max(x, fx) < 0 || Math.min(x, fx) > w || y2 < 0 || y1 > h) continue;
        const m = (y1 + y2) / 2; pincel.moveTo(x, y1); pincel.bezierCurveTo(x, m, fx, m, fx, y2);
      }
      pincel.stroke();
    }
  }
  pincel.setLineDash([]); pincel.globalAlpha = 1;
  for (const i of lista) {
    const x = i.x * z + cam.x - lw / 2, y = i.y * z + cam.y - lh / 2;
    if (x > w || x + lw < 0 || y > h + 40 || y + lh < 0) continue;
    if (perto) { visiveis.add(i.n); continue; }
    pincel.globalAlpha = i.falta ? .3 : 1; pincel.fillStyle = cor[i.r]; pincel.fillRect(x, y, Math.max(lw - 1, 1.5), Math.max(lh, 3));
  }
  pincel.globalAlpha = 1;
  for (const [n, c] of cartoes) if (!visiveis.has(n) && !c.contains(document.activeElement)) { c.remove(); cartoes.delete(n); }
  const novos = document.createDocumentFragment();
  for (const n of visiveis) if (!cartoes.has(n)) { const c = cartao(n); cartoes.set(n, c); novos.append(c); }
  camada.append(novos); camada.style.visibility = perto ? '' : 'hidden';
  camada.style.transform = `translate(${cam.x}px,${cam.y}px) scale(${z})`; $('zoom').textContent = (z < .1 ? (z * 100).toFixed(1).replace('.', ',') : Math.round(z * 100)) + '%';
}
let quadro = 0, viagem = 0;
const pedir = () => { quadro ||= requestAnimationFrame(() => { quadro = 0; pintar(); }); };
let desenhar = function () { dispor(); for (const c of cartoes.values()) c.remove(); cartoes.clear(); pedir(); };
const MIN = .01, MAX = 2.5, entre = (v, a, b) => Math.min(b, Math.max(a, v)), semMovimento = matchMedia('(prefers-reduced-motion:reduce)');
let mostrada = { ...cam };
function aplicar(suave) {
  cancelAnimationFrame(viagem);
  if (!suave || semMovimento.matches) { mostrada = { ...cam }; pedir(); return; }
  const de = mostrada, para = { ...cam }, t0 = performance.now(), w = mapa.clientWidth / 2, h = mapa.clientHeight / 2;
  const centro = c => ({ x: (w - c.x) / c.z, y: (h - c.y) / c.z }), a = centro(de), b = centro(para);
  const passo = t => {
    const k = Math.min(1, Math.max(0, (t - t0) / 320)), s = 1 - (1 - k) ** 3, z = de.z * (para.z / de.z) ** s;
    const u = Math.abs(para.z / de.z - 1) < .001 ? s : (1 / z - 1 / de.z) / (1 / para.z - 1 / de.z);
    mostrada = k === 1 ? para : { z, x: w - (a.x + (b.x - a.x) * u) * z, y: h - (a.y + (b.y - a.y) * u) * z };
    cam = { ...mostrada }; pintar(); if (k < 1) viagem = requestAnimationFrame(passo);
  };
  viagem = requestAnimationFrame(passo);
}
function enquadrar(quais, foco) {
  const min = foco && estreito() ? .55 : MIN; let x1 = Infinity, x2 = -Infinity, y1 = Infinity, y2 = -Infinity;
  for (const n of quais) { const q = pos[n]; x1 = Math.min(x1, q.x); x2 = Math.max(x2, q.x); y1 = Math.min(y1, q.y); y2 = Math.max(y2, q.y); }
  x1 -= L / 2 + 24; x2 += L / 2 + 24; y1 -= A / 2 + 40; y2 += A / 2 + 30;
  const w = mapa.clientWidth, h = mapa.clientHeight - 72, z = entre(Math.min(w / (x2 - x1), h / (y2 - y1)), min, 1.1), cabe = (x2 - x1) * z <= w + 1;
  cam = { z, x: w / 2 - (cabe ? (x1 + x2) / 2 : pos[foco].x) * z, y: h / 2 - (y1 + y2) / 2 * z }; aplicar(true);
}
const verTudo = () => enquadrar(Object.keys(pos).map(Number));
const doRamo = n => Object.keys(pos).map(Number).filter(k => { while (k > n) k >>= 1; return k === n; });
function aproximar(f, px = mapa.clientWidth / 2, py = mapa.clientHeight / 2, suave) { const z = entre(cam.z * f, MIN, MAX), r = z / cam.z; cam = { z, x: px - (px - cam.x) * r, y: py - (py - cam.y) * r }; aplicar(suave); }
// Ao abrir ou recolher, a pessoa carregada fica no mesmo sítio e só depois a vista se ajusta.
function alternar(n) {
  const X = pos[n].x * cam.z + cam.x, Y = pos[n].y * cam.z + cam.y; abertos.has(n) ? abertos.delete(n) : abertos.add(n); desenhar();
  cam = { z: cam.z, x: X - pos[n].x * cam.z, y: Y - pos[n].y * cam.z }; aplicar(); pintar(); cartoes.get(n)?.querySelector('.abre')?.focus({ preventScroll: true });
  enquadrar(doRamo(n).concat(n > 1 && !estreito() ? [n >> 1] : []), n);
}
function irPara(n, z) { cam = { z, x: mapa.clientWidth / 2 - pos[n].x * z, y: mapa.clientHeight / 2 - pos[n].y * z }; aplicar(true); }
function garantir(n) { const X = pos[n].x * cam.z + cam.x, Y = pos[n].y * cam.z + cam.y, mx = L / 2 * cam.z + 10, my = A / 2 * cam.z + 30, w = mapa.clientWidth, h = mapa.clientHeight; if (cam.z < LONGE || X < mx || X > w - mx || Y < my || Y > h - my) irPara(n, cam.z < LONGE ? .8 : cam.z); }
function mostrar(n) { for (let k = n >> 1; k; k >>= 1) abertos.add(k); desenhar(); garantir(n); }
// Ao longe, um toque aproxima da pessoa mais próxima.
mapa.addEventListener('click', e => {
  if (cam.z >= LONGE || e.target.closest('.barra')) return; const p = local(e), x = (p.x - cam.x) / cam.z, y = (p.y - cam.y) / cam.z;
  let perto = null, dist = (30 / cam.z) ** 2; for (const i of lista) { const d = (i.x - x) ** 2 + (i.y - y) ** 2; if (d < dist) { dist = d; perto = i.n; } }
  if (perto) irPara(perto, .8);
});

// Arrastar, beliscar e roda do rato
const dedos = new Map(); let arrastou = false, inicio = null;
const local = e => { const r = mapa.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
mapa.addEventListener('pointerdown', e => { if (e.button || e.target.closest('.barra')) return; if (!dedos.size) { arrastou = false; inicio = local(e); } dedos.set(e.pointerId, local(e)); });
addEventListener('pointermove', e => {
  const antes = dedos.get(e.pointerId); if (!antes) return; const agora = local(e);
  if (!arrastou && dedos.size === 1 && Math.hypot(agora.x - inicio.x, agora.y - inicio.y) < 6) return;
  arrastou = true; mapa.classList.add('arrasta');
  if (dedos.size === 1) { cam.x += agora.x - antes.x; cam.y += agora.y - antes.y; aplicar(); }
  else if (dedos.size === 2) {
    const outro = [...dedos].find(([i]) => i !== e.pointerId)[1], d1 = Math.hypot(antes.x - outro.x, antes.y - outro.y), d2 = Math.hypot(agora.x - outro.x, agora.y - outro.y);
    const m1 = { x: (antes.x + outro.x) / 2, y: (antes.y + outro.y) / 2 }, m2 = { x: (agora.x + outro.x) / 2, y: (agora.y + outro.y) / 2 };
    cam.x += m2.x - m1.x; cam.y += m2.y - m1.y; aproximar(d2 / (d1 || 1), m2.x, m2.y);
  }
  dedos.set(e.pointerId, agora);
});
for (const t of ['pointerup', 'pointercancel']) addEventListener(t, e => { dedos.delete(e.pointerId); if (!dedos.size) mapa.classList.remove('arrasta'); });
mapa.addEventListener('click', e => { if (arrastou) { e.stopPropagation(); e.preventDefault(); arrastou = false; } }, true);
mapa.addEventListener('dragstart', e => e.preventDefault());
mapa.addEventListener('dblclick', e => { if (e.target.closest('button') || cam.z < LONGE) return; const p = local(e); aproximar(1.5, p.x, p.y, true); });
mapa.addEventListener('wheel', e => {
  const inteiro = document.body.classList.contains('inteiro'), p = local(e);
  if (e.ctrlKey || e.metaKey) { e.preventDefault(); aproximar(Math.exp(-e.deltaY * (Math.abs(e.deltaY) < 40 ? .01 : .003)), p.x, p.y); }
  else if (inteiro || Math.abs(e.deltaX) > Math.abs(e.deltaY)) { e.preventDefault(); cam.x -= e.deltaX; cam.y -= inteiro ? e.deltaY : 0; aplicar(); }
}, { passive: false });
// Safari no Mac usa eventos próprios para beliscar no trackpad
let gesto = 1; mapa.addEventListener('gesturestart', e => { e.preventDefault(); gesto = 1; }); mapa.addEventListener('gesturechange', e => { e.preventDefault(); if (dedos.size) return; const p = local(e); aproximar(e.scale / gesto, p.x, p.y); gesto = e.scale; });

$('mais').onclick = () => aproximar(1.3, undefined, undefined, true); $('menos').onclick = () => aproximar(1 / 1.3, undefined, undefined, true); $('tudo').onclick = verTudo;
const todos = () => new Set(nos.filter(temPais));
$('expandir').onclick = () => { const cheio = abertos.size === todos().size; abertos = cheio ? abertosDeInicio() : todos(); desenhar(); rotulo(); verTudo(); };
const rotulo = () => { $('expandir').textContent = abertos.size === todos().size ? 'Recolher' : 'Abrir tudo'; };
const antigoDesenhar = desenhar; desenhar = function () { antigoDesenhar(); rotulo(); };
function ecra(sim) { document.body.classList.toggle('inteiro', sim); $('inteiro').textContent = sim ? 'Sair' : 'Ecrã inteiro'; verTudo(); }
$('inteiro').onclick = () => ecra(!document.body.classList.contains('inteiro'));
addEventListener('keydown', e => { if ($('ficha').open || /INPUT|TEXTAREA/.test(e.target.tagName)) return; if (e.key === 'Escape' && document.body.classList.contains('inteiro')) ecra(false); if (document.activeElement?.closest('#mapa') || document.body.classList.contains('inteiro')) { if (e.key === '+' || e.key === '=') aproximar(1.3); if (e.key === '-') aproximar(1 / 1.3); if (e.key === '0') verTudo(); } });
for (const [texto, n] of [['Avô Manuel', 4], ['Avó Maria', 5], ['Avô António', 6], ['Avó Arminda', 7]]) { const b = el('button', texto, 'r' + n); b.type = 'button'; b.onclick = () => { for (const k of [1, n >> 1]) abertos.add(k); abertos.add(n); if (!estreito()) for (const k of nos) if (temPais(k)) { let j = k; while (j > n) j >>= 1; if (j === n) abertos.add(k); } desenhar(); enquadrar(doRamo(n), n); }; $('saltos').append(b); }
desenhar(); verTudo();
let largura = mapa.clientWidth; addEventListener('resize', () => { if (mapa.clientWidth !== largura) { largura = mapa.clientWidth; verTudo(); } else pedir(); });

function artigos(id, lista) { for (const i of lista) { const a = el('article'); a.append(el('h3', i.titulo), el('p', i.grau, 'grau'), el('p', i.texto)); if (i.url) { const f = el('p', '', 'fonte'); f.append(ligacao(i.fonte, i.url)); a.append(f); } $(id).append(a); } }
artigos('listaPistas', D.pistas); artigos('listaHistorias', D.historias);
for (const f of D.factos) $('listaFactos').append(el('li', f));
for (const f of D.fontes) { const li = el('li'); li.append(f.url ? ligacao(f.nome, f.url) : el('strong', f.nome), ': ' + f.texto); $('listaFontes').append(li); }

const tabela = () => { const q = $('filtro').value.toLocaleLowerCase('pt'); $('passaportes').replaceChildren(...PASSAPORTES.filter(r => r.join(' ').toLocaleLowerCase('pt').includes(q)).map(r => { const tr = el('tr'), td = el('td'); td.append(ligacao(r[1], 'https://digitarq.arquivos.pt/documentDetails/' + r[3])); tr.append(el('td', r[0]), td, el('td', r[2])); return tr; })); };
$('filtro').oninput = tabela; tabela();

const DOCS = [["Família do avô António",[["cardoso-moniz-filhos","António Cardoso da Cunha Moniz e Joaquina, com os filhos"],["padres-familia-oliveira","Padres da família Oliveira"]]],["Família da avó Arminda",[["cedula-maria-amelia-1929","Cédula de Maria Amélia, 1929"]]]];

const chaves = Object.keys(P).map(Number), irmaos = Object.values(D.irmaos).flat().length, geracoes = Math.max(...chaves.map(geracao)) + 1;
const quantos = g => chaves.filter(n => geracao(n) === g).length + ' de ' + 2 ** g;
$('resumo').textContent = `${chaves.length + irmaos} pessoas em ${geracoes} gerações. Atualizado em ${D.atualizado}.`;
const numeros = [['Pessoas', chaves.length + irmaos], ['Gerações', geracoes], ['Bisavós encontrados', quantos(3)], ['Trisavós encontrados', quantos(4)], ['Tetravós encontrados', quantos(5)], ['Documentos da família', DOCS.reduce((s, [, l]) => s + l.length, 0)]];
$('afastada').textContent = D.afastada;
for (const [k, v] of numeros) { const d = el('div'); d.append(el('dt', k), el('dd', String(v))); $('listaNumeros').append(d); }

for (const [titulo, lista] of DOCS) {
  const g = el('div', '', 'fotos');
  for (const [f, t] of lista) { const a = ligacao('', `documentos/${f}.jpg`), i = el('img'); i.src = a.href; i.alt = ''; i.loading = 'lazy'; a.append(i, t); g.append(a); }
  const d = el('details'); d.append(el('summary', `${titulo} (${lista.length})`), g); $('listaDocumentos').append(d);
}
$('listaDocumentos').querySelector('details').open = true;
