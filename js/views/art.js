// Illustrazioni al posto delle foto, che dovranno arrivare dai ristoranti.
import { EMOJI } from "../data/demo.js";

const dishes = s =>
  Object.values(s.m)
    .flat()
    .map(d => EMOJI[d[0]])
    .filter((e, i, all) => e && all.indexOf(e) == i);
export function cover(s) {
  const [a, b = a, c = b] = dishes(s);
  return `<div class="cover" style="--c:${s.g}" aria-hidden="true"><i>${b}</i><i>${s.e}</i><i>${c}</i></div>`;
}
