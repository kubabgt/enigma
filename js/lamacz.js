import { ROTORS, REFLECTORS, A, num, step, run, settings } from './enigma.js';

export const ORDERS = (() => {
  const n = Object.keys(ROTORS), out = [];
  for (const a of n) for (const b of n) for (const c of n) if (a !== b && b !== c && a !== c) out.push([a, b, c]);
  return out;
})();
// Enigma nigdy nie szyfruje litery na nią samą, więc zgodna litera wyklucza to miejsce.
export const clash = (cipher, crib, at = 0) => [...crib].findIndex((c, i) => cipher[at + i] === c);

// Kolejność sprawdzania połączeń: od litery, z której najszybciej dojdzie się do sprzeczności.
function menu(cipher, crib) {
  const n = Math.min(cipher.length, crib.length), deg = new Array(26).fill(0), adj = Array.from({ length: 26 }, () => []);
  for (let i = 0; i < n; i++) { const p = num(crib[i]), c = num(cipher[i]); deg[p]++; deg[c]++; adj[p].push([i, c]); adj[c].push([i, p]); }
  return { n, adj, root: deg.indexOf(Math.max(...deg)) };
}

/* Zasada bomby Turinga i Welchmana. Dla każdego położenia wirników zakładamy, z czym łącznica
   łączy najczęstszą literę, i wyciągamy wnioski ze znanego fragmentu. Sprzeczność odrzuca założenie. */
export function crack(cipher, crib, order, reflector = 'B', onHit = () => {}) {
  const { n, adj, root } = menu(cipher, crib);
  // Podwojone tablice, żeby nie liczyć reszty z dzielenia w środku pętli.
  const wide = t => { const w = new Uint8Array(26 * 78); for (let o = 0; o < 26; o++) for (let x = 0; x < 78; x++) w[o * 78 + x] = (t[(x + o) % 26] - o + 26) % 26; return w; };
  const R = order.map(r => ({ f: wide(ROTORS[r].f), b: wide(ROTORS[r].b) })), U = REFLECTORS[reflector];
  const left = Uint8Array.from({ length: 676 }), pos = Array.from({ length: n }, () => [0, 0, 0]);
  for (let o = 0; o < 26; o++) for (let x = 0; x < 26; x++) left[o * 26 + x] = R[0].b[o * 78 + U[R[0].f[o * 78 + x]]];
  const [, M, Q] = R, plug = new Int8Array(26), queue = new Uint8Array(26);
  let hits = 0;
  for (let l = 0; l < 26; l++) for (let m = 0; m < 26; m++) for (let r = 0; r < 26; r++) {
    let p = [l, m, r];
    for (let i = 0; i < n; i++) pos[i] = p = step(order, p);
    guess: for (let g = 0; g < 26; g++) {
      plug.fill(-1); plug[root] = g; plug[g] = root;
      let head = 0, tail = 0;
      queue[tail++] = root; if (g !== root) queue[tail++] = g;
      while (head < tail) {
        const a = queue[head++], x = plug[a];
        for (const [i, b] of adj[a]) {
          const q = pos[i], qr = q[2] * 78, qm = q[1] * 78;
          const y = Q.b[qr + M.b[qm + left[q[0] * 26 + M.f[qm + Q.f[qr + x]]]]];
          if (plug[b] === -1 && plug[y] === -1) {
            plug[b] = y; plug[y] = b; queue[tail++] = b; if (y !== b) queue[tail++] = y;
          } else if (plug[b] !== y) continue guess;
        }
      }
      const pairs = [], sure = [];
      for (let k = 0; k < 26; k++) if (plug[k] >= 0) { sure.push(k); if (plug[k] > k) pairs.push(A[k] + A[plug[k]]); }
      if (pairs.length > 13) continue;
      // Wnioski obejmują tylko połączoną część liter, więc sprawdzamy cały znany fragment.
      const s = settings({ rotors: order, reflector, pos: [l, m, r], plugs: pairs }), text = run(s, cipher).text;
      let ok = 0; for (let i = 0; i < n; i++) if (text[i] === crib[i]) ok++;
      hits++; onHit({ ...s, sure: sure.map(k => A[k]).join(''), text, ok: ok / n, score: ok / n + ioc(text) });
    }
  }
  return hits;
}
export function ioc(t) {
  const c = {}; for (const x of t) c[x] = (c[x] || 0) + 1;
  return Object.values(c).reduce((a, v) => a + v * (v - 1), 0) / Math.max(1, t.length * (t.length - 1));
}

// Pary liter z krótkiego polskiego tekstu. Pomagają odgadnąć kable, o których znany fragment milczy.
const SAMPLE = `KOMENDANT POSTERUNKU DONOSI ZE W NOCY NAD RZEKA SLYCHAC BYLO SILNIKI CIEZAROWEK KOLUMNA PRZEJECHALA PRZEZ WIES I STANELA NA SKRAJU LASU
ZOLNIERZE ROZBILI OBOZ ALE NIE ROZPALILI OGNISK PROSIMY O DALSZE ROZKAZY I ZAPAS PALIWA NA TRZY DNI DROGI SA ZABLOCONE MOST KOLEJOWY JEST CALY LECZ DROGOWY ZOSTAL ZNISZCZONY
JUTRO RANO WYSLEMY DWOCH LUDZI DO MIASTA ABY SPRAWDZILI CZY DWORZEC DZIALA POCIAG Z CHLEBEM I LEKARSTWAMI MIAL PRZYJECHAC WCZORAJ WIECZOREM LEKARZ MOWI ZE CHORYCH JEST CORAZ WIECEJ
STARY MLYNARZ POKAZAL NAM SCIEZKE PRZEZ BAGNA KTORA MOZNA DOJSC DO DRUGIEGO BRZEGU BEZ LODZI WODA OPADA POWOLI WIATR ZMIENIL KIERUNEK I WIEJE TERAZ ZE WSCHODU NIEBO JEST CZYSTE
LOTNISKO POZOSTAJE ZAMKNIETE DO ODWOLANIA WSZYSCY PILOCI MAJA CZEKAC NA SYGNAL TELEFON W SZTABIE NIE ODPOWIADA DLATEGO WYSYLAMY GONCA NA KONIU POWINIEN DOTRZEC PRZED POLUDNIEM
PROSZE POTWIERDZIC ODBIOR TEJ WIADOMOSCI I SPALIC KARTKE STATEK WYPLYNIE O SWICIE ZALOGA ZOSTALA UPRZEDZONA LADUNEK UKRYTO POD WEGLEM KAPITAN ZNA HASLO I BEDZIE CZEKAL PRZY LATARNI MORSKIEJ`.replace(/\s+/g, 'X');
const BI = new Float64Array(676).fill(.12);
for (let i = 1; i < SAMPLE.length; i++) BI[num(SAMPLE[i - 1]) * 26 + num(SAMPLE[i])]++;
for (let a = 0; a < 26; a++) { let sum = 0; for (let b = 0; b < 26; b++) sum += BI[a * 26 + b]; for (let b = 0; b < 26; b++) BI[a * 26 + b] = Math.log(BI[a * 26 + b] / sum * 26); }
export const polish = t => { let v = 0; for (let i = 1; i < t.length; i++) v += BI[num(t[i - 1]) * 26 + num(t[i])]; return v / Math.max(1, t.length - 1); };

// Uzupełnia łącznicę: znany fragment musi się zgadzać, a z pozostałych możliwości wygrywa tekst najbardziej podobny do polskiego.
export function complete(hit, cipher, crib) {
  const known = new Set([...hit.sure]), free = [...A].filter(c => !known.has(c)), base = hit.plugs.slice();
  const test = plugs => { const text = run({ ...hit, plugs }, cipher).text; let ok = 0; for (let i = 0; i < crib.length; i++) if (text[i] === crib[i]) ok++; return { plugs, text, ok: ok / crib.length, v: ok * 3 + polish(text) * text.length }; };
  let best = test(base);
  for (let round = 0; round < 4; round++) {
    let better = null;
    const extra = best.plugs.slice(base.length);
    for (let i = 0; i < free.length; i++) for (let j = i + 1; j < free.length; j++) {
      const a = free[i], b = free[j], same = extra.includes(a + b);
      const plugs = [...base, ...extra.filter(p => !p.includes(a) && !p.includes(b)), ...(same ? [] : [a + b])], t = test(plugs);
      if (t.v > (better || best).v + 1e-9) better = t;
    }
    if (!better) break;
    best = better;
  }
  return { ...hit, ...best, guessed: best.plugs.slice(base.length) };
}
