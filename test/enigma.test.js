import test from 'node:test';
import assert from 'node:assert/strict';
import { settings, run, step, trace, clean, groups, num, A } from '../js/enigma.js';
import { crack, clash, complete, ORDERS } from '../js/lamacz.js';

test('znany wynik: AAAAA daje BDZGO', () => assert.equal(run(settings(), 'AAAAA').text, 'BDZGO'));
test('prawdziwy meldunek z 1941 roku', () => {
  const s = settings({ rotors: ['II', 'IV', 'V'], rings: [1, 20, 11], pos: [1, 11, 0], plugs: 'AV BS CG DL FU HZ IN KM OW RX'.split(' ') });
  const c = 'EDPUDNRGYSZRCXNUYTPOMRMBOFKTBZREZKMLXLVEFGUEYSIOZVEQMIKUBPMMYLKLTTDEISMDICAGYKUACTCDOMOHWXMUUIAUBSTSLRNBZSZWNRFXWFYSSXJZVIJHIDISHPRKLKAYUPADTXQSPINQMATLPIFSVKDASCTACDPBOPVHJK';
  assert.ok(run(s, c).text.startsWith('AUFKLXABTEILUNGXVONXKURTINOWAXKURTINOWAXNORDWESTLXSEBEZ'), run(s, c).text);
});
test('ta sama maszyna odszyfrowuje, a litera nigdy nie przechodzi na siebie', () => {
  const s = settings({ rotors: ['V', 'I', 'IV'], rings: [3, 7, 25], pos: [4, 9, 25], plugs: ['AZ', 'KP', 'EN'] });
  const t = 'NATARCIEXOXSWICIE'.repeat(20), c = run(s, t).text;
  assert.equal(run(s, c).text, t);
  assert.equal(clash(c, t), -1);
});
test('podwójny krok środkowego wirnika', () => {
  let p = [num('A'), num('D'), num('U')]; const seen = [];
  for (let i = 0; i < 4; i++) { p = step(['I', 'II', 'III'], p); seen.push(p.map(x => A[x]).join('')); }
  assert.deepEqual(seen, ['ADV', 'AEW', 'BFX', 'BFY']);
});
test('droga prądu ma dziesięć punktów i jest symetryczna', () => {
  const s = settings({ plugs: ['AB'] }), f = trace(s, [1, 2, 3], 0), b = trace(s, [1, 2, 3], f[9]);
  assert.equal(f.length, 10); assert.deepEqual(b, f.slice().reverse());
});
test('czyszczenie tekstu', () => {
  assert.equal(clean(' Zażółć gęślą jaźń! '), 'ZAZOLCXGESLAXJAZN');
  assert.equal(clean('HGNJN HHQNG AB'), 'HGNJNHHQNGAB');
  assert.equal(groups('ABCDEFG'), 'ABCDE FG');
});
test('łamanie odnajduje wirniki, położenie i kable', () => {
  const s = settings({ rotors: ['III', 'V', 'I'], pos: [7, 2, 19], plugs: 'AM FI NV PS TU WZ BE CK DR GO'.split(' ') });
  const plain = 'MELDUNEKXPOGODOWYXZXGDANSKAXWIATRXPOLNOCNYXSILNYXDESZCZ', c = run(s, plain).text;
  assert.equal(ORDERS.length, 60);
  const hits = []; crack(c, plain.slice(0, 26), s.rotors, 'B', h => hits.push(h));
  hits.sort((a, b) => b.score - a.score);
  assert.deepEqual(hits[0].pos, s.pos);
  assert.ok(hits[0].plugs.length >= 8 && hits[0].plugs.every(p => s.plugs.includes(p) || s.plugs.includes(p[1] + p[0])));
});
test('brakujące kable odgadnięte po podobieństwie do polskiego', () => {
  const plain = 'DOXDOWODCYXTRZECIEGOXPULKUXWYRUSZACXOXSWICIEXDROGAXPRZEZXLASXBEZXSWIATEL';
  let good = 0;
  for (let k = 0; k < 8; k++) {
    const s = settings({ rotors: ORDERS[k * 7], pos: [k * 3, 25 - k, k * 5 % 26], plugs: ['BP', 'CM', 'DR', 'EO', 'GK', 'NY', 'SX', 'UZ', 'LF', 'HV'] });
    const c = run(s, plain).text, hits = []; crack(c, plain.slice(0, 20), s.rotors, 'B', h => hits.push(h));
    const best = hits.map(h => complete(h, c, plain.slice(0, 20))).sort((a, b) => b.v - a.v)[0];
    good += [...best.text].filter((x, i) => x === plain[i]).length / plain.length;
  }
  console.log('zgodność tekstu: ' + (good / 8 * 100).toFixed(0) + '%');
  assert.ok(good / 8 > .9);
});
