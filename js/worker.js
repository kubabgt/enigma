import { crack } from './lamacz.js';
onmessage = ({ data: { cipher, crib, order, reflector } }) => {
  const hits = [];
  crack(cipher, crib, order, reflector, h => { if (hits.length < 400) hits.push(h); });
  postMessage({ order, hits });
};
