// Enigma I / M3: trzy wirniki, bęben odwracający i łącznica kablowa.
export const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const num = c => c.charCodeAt(0) - 65;
const table = s => [...s].map(num);
const inverse = t => { const r = []; t.forEach((v, i) => r[v] = i); return r; };
export const ROTORS = Object.fromEntries(Object.entries({
  I: ['EKMFLGDQVZNTOWYHXUSPAIBRCJ', 'Q'], II: ['AJDKSIRUXBLHWTMCQGZNPYFVOE', 'E'], III: ['BDFHJLCPRTXVZNYEIWGAKMUSQO', 'V'],
  IV: ['ESOVPZJAYQUIRHXLNFTGKDCMWB', 'J'], V: ['VZBRGITYUPSDNHLXAWMJQOFECK', 'Z'],
}).map(([k, [w, n]]) => [k, { f: table(w), b: inverse(table(w)), notch: num(n) }]));
export const REFLECTORS = { B: table('YRUHQSLDPXNGOKMIEBFZCWVJAT'), C: table('FVPJIAOYEDRZXWGCTKUQSBNMHL') };

export const settings = (o = {}) => ({ rotors: ['I', 'II', 'III'], reflector: 'B', rings: [0, 0, 0], pos: [0, 0, 0], plugs: [], ...o });
export function plugTable(plugs) {
  const t = Array.from({ length: 26 }, (_, i) => i);
  for (const p of plugs) { const a = num(p[0]), b = num(p[1]); t[a] = b; t[b] = a; }
  return t;
}

// Obrót przed każdym znakiem, razem z podwójnym krokiem środkowego wirnika.
export function step(rotors, pos) {
  const [l, m, r] = pos, nm = ROTORS[rotors[1]].notch, nr = ROTORS[rotors[2]].notch;
  const mid = r === nr || m === nm;
  return [m === nm ? (l + 1) % 26 : l, mid ? (m + 1) % 26 : m, (r + 1) % 26];
}
const mod = n => (n % 26 + 26) % 26;
const thru = (t, off, x) => mod(t[mod(x + off)] - off);

// Droga prądu: kolejne litery na wejściu i wyjściu każdego elementu.
export function trace(s, pos, x) {
  const plug = plugTable(s.plugs), off = pos.map((p, i) => p - s.rings[i]), R = s.rotors.map(r => ROTORS[r]);
  const path = [x]; let v = plug[x]; path.push(v);
  for (const i of [2, 1, 0]) path.push(v = thru(R[i].f, off[i], v));
  path.push(v = REFLECTORS[s.reflector][v]);
  for (const i of [0, 1, 2]) path.push(v = thru(R[i].b, off[i], v));
  path.push(plug[v]);
  return path;
}
export function press(s, x) {
  const pos = step(s.rotors, s.pos), path = trace(s, pos, x);
  return { out: path[path.length - 1], pos, path };
}
export function run(s, text) {
  let cur = { ...s }, out = '';
  for (const c of text) { const r = press(cur, num(c)); cur = { ...cur, pos: r.pos }; out += A[r.out]; }
  return { text: out, pos: cur.pos };
}

// Zamiana zwykłego tekstu na litery dostępne na klawiaturze.
const PL = { Ą: 'A', Ć: 'C', Ę: 'E', Ł: 'L', Ń: 'N', Ó: 'O', Ś: 'S', Ź: 'Z', Ż: 'Z', Ä: 'AE', Ö: 'OE', Ü: 'UE', ß: 'SS' };
// Szyfrogram zapisany grupami po pięć liter traci tylko odstępy, w zwykłym tekście odstęp staje się literą X.
const CIPHER = /^\s*([A-Z]{5}\s+)+[A-Z]{1,5}\s*$/;
export const clean = t => CIPHER.test(t) ? t.replace(/\s/g, '') : t.toUpperCase().replace(/[ĄĆĘŁŃÓŚŹŻÄÖÜß]/g, c => PL[c]).trim().replace(/[^A-Z]+/g, 'X').replace(/^X+(?=[A-Z])|X+$/g, m => t.trim().toUpperCase().startsWith('X') ? m : '');
export const groups = (t, n = 5) => t.replace(new RegExp(`(.{${n}})(?=.)`, 'g'), '$1 ');
