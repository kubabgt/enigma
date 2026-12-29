import { A, num, ROTORS, REFLECTORS, settings, plugTable, trace, press, run, clean, groups } from './enigma.js';
import { ORDERS, clash, complete, polish } from './lamacz.js';

const $ = s => document.querySelector(s), KEYS = ['QWERTZUIO', 'ASDFGHJK', 'PYXCVBNML'];
const store = { get(k) { try { return JSON.parse(localStorage.getItem('enigma.' + k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem('enigma.' + k, JSON.stringify(v)); } catch { /* tryb prywatny */ } } };
const EXAMPLE = settings({ rotors: ['II', 'V', 'III'], pos: [10, 4, 21], plugs: ['AQ', 'EJ', 'HW', 'LT', 'NR'] });
const valid = s => s && s.rotors?.length === 3 && s.rotors.every(r => ROTORS[r]) && REFLECTORS[s.reflector] && Array.isArray(s.plugs);
let s = valid(store.get('maszyna')) ? store.get('maszyna') : EXAMPLE, start = [...s.pos], typed = '', coded = '', held = null, half = null, last = null;
const COLORS = ['#d8452e', '#e8a13a', '#6fa8a0', '#d9d2b8', '#8f6bb0', '#5b8fd0', '#a5b84a', '#d77fa0', '#b98a5a', '#7fc0d8', '#e0d050', '#90a090', '#c05070'];

// ---------- budowa ----------
$('#rotors').innerHTML = [0, 1, 2].map(i => `<div class="rotor">
  <button data-turn="${i},1" aria-label="Wirnik ${i + 1}: następna litera">▲</button>
  <div class="win" aria-live="off"><i></i><b></b><i></i></div>
  <button data-turn="${i},-1" aria-label="Wirnik ${i + 1}: poprzednia litera">▼</button>
  <label>Wirnik<select data-rotor="${i}">${Object.keys(ROTORS).map(r => `<option>${r}</option>`).join('')}</select></label>
  <label>Pierścień<select data-ring="${i}">${[...A].map((c, k) => `<option value="${k}">${c}</option>`).join('')}</select></label></div>`).join('');
$('#lamps').innerHTML = KEYS.map(r => `<div>${[...r].map(c => `<span data-lamp="${c}">${c}</span>`).join('')}</div>`).join('');
$('#keys').innerHTML = KEYS.map(r => `<div>${[...r].map(c => `<button data-key="${c}">${c}</button>`).join('')}</div>`).join('');
$('#sockets').innerHTML = KEYS.map(r => `<div>${[...r].map(c => `<button data-plug="${c}"><b>${c}</b><i></i><i></i></button>`).join('')}</div>`).join('');

function draw() {
  document.querySelectorAll('.rotor').forEach((e, i) => {
    const [a, b, c] = e.querySelector('.win').children, p = s.pos[i];
    a.textContent = A[(p + 1) % 26]; b.textContent = A[p]; c.textContent = A[(p + 25) % 26];
    e.querySelector('[data-rotor]').value = s.rotors[i]; e.querySelector('[data-ring]').value = s.rings[i];
  });
  $('#reflector').value = s.reflector;
  document.querySelectorAll('[data-lamp]').forEach(e => e.classList.toggle('on', held !== null && last && e.dataset.lamp === A[last.out]));
  document.querySelectorAll('[data-key]').forEach(e => e.classList.toggle('down', e.dataset.key === held));
  $('#in').textContent = groups(typed.slice(-120)) || ' '; $('#out').textContent = groups(coded.slice(-120)) || ' ';
  $('#start').textContent = start.map(p => A[p]).join(' ');
  drawPlugs(); drawPath();
  store.set('maszyna', s);
}
function drawPlugs() {
  const box = $('#plugs').getBoundingClientRect(), at = c => { const r = $(`[data-plug="${c}"]`).getBoundingClientRect(); return [r.left - box.left + r.width / 2, r.top - box.top + r.height * .66]; };
  document.querySelectorAll('[data-plug]').forEach(e => {
    const c = e.dataset.plug, k = s.plugs.findIndex(p => p.includes(c));
    e.classList.toggle('used', k >= 0); e.classList.toggle('half', c === half); e.style.setProperty('--c', COLORS[k] || 'transparent');
    const other = k >= 0 && s.plugs[k].replace(c, '');
    e.setAttribute('aria-label', other ? `${c} połączone z ${other}. Kliknij, żeby wyjąć kabel` : `Gniazdo ${c}`);
  });
  $('#cords').innerHTML = s.plugs.map((p, i) => {
    const [x1, y1] = at(p[0]), [x2, y2] = at(p[1]), sag = 26 + Math.abs(x2 - x1) * .16, d = `M${x1} ${y1}C${x1} ${y1 + sag} ${x2} ${y2 + sag} ${x2} ${y2}`;
    return `<path d="${d}" stroke="#0b0c0a" stroke-width="7"/><path d="${d}" stroke="${COLORS[i]}" stroke-width="4"/>`;
  }).join('');
  $('#plugcount').textContent = s.plugs.length ? `${s.plugs.length} z 13` : 'brak kabli';
}

// ---------- droga prądu ----------
function drawPath() {
  const cols = [['Łącznica', 40, 110], ['Wirnik ' + s.rotors[2], 170, 240], ['Wirnik ' + s.rotors[1], 300, 370], ['Wirnik ' + s.rotors[0], 430, 500], ['Bęben ' + s.reflector, 560, 610]];
  const y = i => 40 + i * 14.6, pos = last && last.pos ? last.pos : s.pos, off = pos.map((p, i) => p - s.rings[i]), plug = plugTable(s.plugs);
  const mod = n => (n % 26 + 26) % 26;
  let g = '';
  cols.forEach(([n, a, b], k) => {
    g += `<rect x="${a}" y="30" width="${b - a}" height="386" rx="3" class="block"/><text x="${(a + b) / 2}" y="19" text-anchor="middle" class="cap">${n}</text>`;
    let w = '';
    for (let i = 0; i < 26; i++) {
      if (k < 4) { const j = k ? mod(ROTORS[s.rotors[3 - k]].f[mod(i + off[3 - k])] - off[3 - k]) : plug[i]; w += `M${a} ${y(i)}L${b} ${y(j)}`; }
      else if (REFLECTORS[s.reflector][i] > i) { const j = REFLECTORS[s.reflector][i]; w += `M${a} ${y(i)}C${b + 8} ${y(i)} ${b + 8} ${y(j)} ${a} ${y(j)}`; }
    }
    g += `<path d="${w}" class="wire"/>`;
  });
  for (let i = 0; i < 26; i++) g += `<text x="22" y="${y(i) + 4.5}" text-anchor="middle" class="let${last && last.path && (last.path[0] === i ? ' go' : last.out === i ? ' back' : '')}">${A[i]}</text>`;
  if (last) {
    const p = last.path, X = [40, 110, 170, 240, 300, 370, 430, 500, 560];
    const go = `M30 ${y(p[0])}` + [0, 1, 2, 3, 4].map(k => `L${X[k * 2]} ${y(p[k])}` + (k < 4 ? `L${X[k * 2 + 1]} ${y(p[k + 1])}` : '')).join('');
    const bend = `M560 ${y(p[4])}C618 ${y(p[4])} 618 ${y(p[5])} 560 ${y(p[5])}`;
    const back = `M560 ${y(p[5])}` + [3, 2, 1, 0].map((k, n) => `L${X[k * 2 + 1]} ${y(p[5 + n])}L${X[k * 2]} ${y(p[6 + n])}`).join('') + `L30 ${y(p[9])}`;
    g += `<path d="${go}" class="sig go"/><path d="${bend}" class="sig go"/><path d="${back}" class="sig back"/>`;
    $('#pathnote').textContent = `${A[p[0]]} wchodzi, po dziewięciu zamianach zapala się ${A[p[9]]}.`;
  } else $('#pathnote').textContent = 'Naciśnij literę, a zobaczysz drogę prądu.';
  $('#path').innerHTML = g;
}

// ---------- obsługa ----------
function down(c) {
  if (held) return;
  const r = press(s, num(c)); held = c; last = r; s = { ...s, pos: r.pos }; typed += c; coded += A[r.out]; draw();
}
function up() { if (held) { held = null; draw(); } }
function change(o) { s = { ...s, ...o }; start = [...s.pos]; typed = coded = ''; last = null; held = null; draw(); }
$('#keys').addEventListener('pointerdown', e => { const c = e.target.dataset.key; if (c) { e.preventDefault(); down(c); } });
$('#keys').addEventListener('click', e => { if (e.detail === 0 && e.target.dataset.key) { down(e.target.dataset.key); setTimeout(up, 250); } });
addEventListener('pointerup', up); addEventListener('pointercancel', up);
const typing = e => e.target.closest('input,textarea,select') || document.body.dataset.view !== 'maszyna' || e.ctrlKey || e.metaKey || e.altKey;
addEventListener('keydown', e => { const c = e.key.toUpperCase(); if (!typing(e) && !e.repeat && /^[A-Z]$/.test(c)) { if (held) up(); down(c); } });
addEventListener('keyup', e => { if (held && e.key.toUpperCase() === held) up(); });
$('#rotors').addEventListener('click', e => { const t = e.target.dataset.turn; if (!t) return; const [i, d] = t.split(',').map(Number), pos = [...s.pos]; pos[i] = (pos[i] + d + 26) % 26; change({ pos }); });
$('#rotors').addEventListener('change', e => {
  const d = e.target.dataset;
  if (d.ring) { const rings = [...s.rings]; rings[+d.ring] = +e.target.value; change({ rings }); }
  if (d.rotor) { // Każdy wirnik był jeden, więc wybór zajętego zamienia je miejscami.
    const rotors = [...s.rotors], i = +d.rotor, j = rotors.indexOf(e.target.value); if (j >= 0) rotors[j] = rotors[i]; rotors[i] = e.target.value; change({ rotors });
  }
});
$('#reflector').onchange = e => change({ reflector: e.target.value });
$('#sockets').addEventListener('click', e => {
  const c = e.target.closest('[data-plug]')?.dataset.plug; if (!c) return;
  const k = s.plugs.findIndex(p => p.includes(c));
  if (k >= 0) { half = null; return change({ plugs: s.plugs.filter((_, i) => i !== k) }); }
  if (half === c) half = null; else if (half) { const p = half + c; half = null; return change({ plugs: [...s.plugs, p] }); } else half = c;
  drawPlugs();
});
$('#unplug').onclick = () => { half = null; change({ plugs: [] }); };
$('#rewind').onclick = () => change({ pos: [...start] });
const pick = n => Math.floor(Math.random() * n);
function random(rings) {
  const l = [...A].sort(() => Math.random() - .5);
  return settings({ rotors: ORDERS[pick(60)], reflector: 'B', rings: rings ? [pick(26), pick(26), pick(26)] : [0, 0, 0], pos: [pick(26), pick(26), pick(26)], plugs: Array.from({ length: 10 }, (_, i) => l[i * 2] + l[i * 2 + 1]) });
}
$('#shuffle').onclick = () => { half = null; change(random(true)); };
$('#whole').onclick = () => {
  const t = clean($('#text').value); if (!t) return $('#text').focus();
  const r = run({ ...s, pos: [...start] }, t); const from = [...start];
  typed = t; coded = r.text; s = { ...s, pos: r.pos }; last = null; held = null; start = from;
  $('#result').textContent = groups(r.text); $('#resultbox').hidden = false; draw();
};
$('#copy').onclick = async () => { try { await navigator.clipboard.writeText($('#result').textContent); $('#copy').textContent = 'Skopiowane'; } catch { getSelection().selectAllChildren($('#result')); $('#copy').textContent = 'Zaznaczone, użyj Ctrl+C'; } setTimeout(() => $('#copy').textContent = 'Kopiuj', 1800); };

// ---------- łamanie ----------
const MSG = [['MELDUNEKXPOGODOWY', 'XZXGDANSKAXWIATRXPOLNOCNYXSILNYXDESZCZXDOXWIECZORA'], ['DOXDOWODCYXTRZECIEGO', 'XPULKUXWYRUSZACXOXSWICIEXDROGAXPRZEZXLASXBEZXSWIATEL'],
  ['RAPORTXDZIENNYXBAZA', 'XPOLNOCXWSZYSTKIEXOKRETYXWXPORCIEXZAPASYXNAXTYDZIEN'], ['TAJNEXSPOTKANIEXODBEDZIE', 'XSIEXNAXDWORCUXWXPOZNANIUXPOCIAGXOXDZIEWIATEJ']];
let secret = null, workers = [], job = 0;
$('#cells').innerHTML = ORDERS.map(o => `<i title="${o.join(' ')}"></i>`).join('');
function challenge() {
  stop(); const [a, b] = MSG[pick(MSG.length)]; secret = { s: random(false), plain: a + b };
  $('#cipher').value = groups(run(secret.s, secret.plain).text); $('#crib').value = a; report(); check();
}
function report(html = '') { $('#found').innerHTML = html; }
function check() {
  const k = clean($('#crib').value), box = $('#align');
  const cc = $('#cipher').value.toUpperCase().replace(/[^A-Z]/g, ''), bad = clash(cc, k);
  box.innerHTML = [...k].slice(0, 40).map((x, i) => `<span class="${cc[i] === x ? 'bad' : ''}"><b>${cc[i] || '·'}</b>${x}</span>`).join('');
  let m = '';
  if (k.length < 12) m = 'Podaj co najmniej 12 liter znanego początku.';
  else if (cc.length < k.length) m = 'Szyfrogram jest krótszy niż znany początek.';
  else if (bad >= 0) m = `Na pozycji ${bad + 1} obie litery to ${k[bad]}. Enigma nigdy nie szyfruje litery na nią samą, więc ten początek jest błędny.`;
  else if (k.length < 17) m = 'Przy tak krótkim początku może się pojawić wiele fałszywych trafień.';
  $('#checknote').textContent = m; $('#go').disabled = k.length < 12 || cc.length < k.length || bad >= 0;
  return { cc, k };
}
function stop() { job++; workers.forEach(w => w.terminate()); workers = []; $('#go').textContent = 'Złam szyfr'; document.querySelectorAll('#cells i').forEach(e => e.className = ''); $('#progress').textContent = '1 054 560 położeń do sprawdzenia'; }
$('#go').onclick = () => {
  if (workers.length) return stop();
  const { cc, k } = check(); stop(); report();
  const mine = job, t0 = performance.now(), cells = document.querySelectorAll('#cells i'), hits = [], reflector = $('#ref2').value;
  let next = 0, done = 0;
  $('#go').textContent = 'Przerwij';
  const feed = w => { if (next < 60) { const n = next++; cells[n].className = 'busy'; w.n = n; w.postMessage({ cipher: cc, crib: k, order: ORDERS[n], reflector }); } };
  for (let i = 0; i < Math.max(2, Math.min(6, (navigator.hardwareConcurrency || 4) - 1)); i++) {
    const w = new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }); workers.push(w);
    w.onerror = () => { if (mine === job) { stop(); report('<p>Przeglądarka nie uruchomiła obliczeń w tle.</p>'); } };
    w.onmessage = ({ data }) => {
      if (mine !== job) return;
      hits.push(...data.hits); done++; cells[w.n].className = data.hits.length ? 'hit' : 'done';
      $('#progress').textContent = `Sprawdzone: ${(done * 17576).toLocaleString('pl')} z 1 054 560 położeń`;
      if (done === 60) { const t = (performance.now() - t0) / 1000; workers.forEach(w => w.terminate()); workers = []; $('#go').textContent = 'Złam szyfr'; show(hits, t, k); } else feed(w);
    };
    feed(w);
  }
};
function show(hits, t, k) {
  $('#progress').textContent += `, czas ${t.toLocaleString('pl', { maximumFractionDigits: 1 })} s`;
  if (!hits.length) return report('<h3>Nic nie pasuje</h3><p>Sprawdź znany początek i bęben. Program zakłada pierścienie A A A. Przy innych pierścieniach środkowy wirnik może obrócić się w trakcie znanego fragmentu i wtedy łamanie się nie uda.</p>');
  // Najpierw odsiew po zgodności, potem uzupełnienie brakujących kabli w kilkunastu najlepszych.
  const c = $('#cipher').value.toUpperCase().replace(/[^A-Z]/g, '');
  const best = hits.sort((a, b) => b.ok + polish(b.text) * .3 - a.ok - polish(a.text) * .3).slice(0, 12).map(h => complete(h, c, k)).sort((a, b) => b.v - a.v)[0], text = [...best.text].map((c, i) => `<span class="${i < k.length ? 'crib' : ''}">${c}</span>`).join('');
  const sure = best.plugs.slice(0, best.plugs.length - best.guessed.length);
  report(`<h3>${best.rotors.join(' ')}, położenie ${best.pos.map(p => A[p]).join(' ')}</h3><p class="dec">${text}</p>
    <p>Pewne kable: ${sure.join(' ') || 'brak'}.${best.guessed.length ? ` Odgadnięte po podobieństwie do polskiego tekstu: ${best.guessed.join(' ')}.` : ''}${hits.length > 1 ? ` Pasujących ustawień było ${hits.length >= 400 ? 'bardzo dużo' : hits.length}, to wygląda najbardziej jak tekst.` : ''}</p>
    <button id="load">Ustaw tak maszynę</button>${secret ? '<button id="reveal">Pokaż prawdziwą treść</button>' : ''}<p id="truth" class="dec"></p>`);
  $('#load').onclick = () => { half = null; change(settings({ rotors: best.rotors, reflector: best.reflector, pos: best.pos, plugs: best.plugs })); $('#text').value = $('#cipher').value.replace(/\s/g, ''); $('#resultbox').hidden = true; location.hash = 'maszyna'; };
  if (secret) $('#reveal').onclick = () => { $('#truth').textContent = secret.plain; };
}
$('#example').onclick = challenge;
$('#fromMachine').onclick = () => {
  stop(); secret = null; const t = typed.length >= 12 ? typed : clean($('#text').value);
  if (t.length < 12) { $('#checknote').textContent = 'Najpierw zaszyfruj w maszynie tekst dłuższy niż 12 liter.'; return; }
  $('#cipher').value = groups(run({ ...s, pos: [...start] }, t).text); $('#crib').value = t.slice(0, 22); $('#ref2').value = s.reflector; report(); check();
};
$('#cipher').oninput = $('#crib').oninput = () => { secret = null; stop(); report(); check(); };
$('#ref2').onchange = () => { stop(); report(); };

function route() {
  const v = location.hash === '#lamanie' ? 'lamanie' : 'maszyna'; document.body.dataset.view = v;
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + v ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  scrollTo(0, 0); if (v === 'maszyna') draw(); else if (!$('#cipher').value) challenge();
}
addEventListener('hashchange', route); addEventListener('resize', drawPlugs);
document.fonts?.ready.then(drawPlugs);
route(); stop();
