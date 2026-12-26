// Una voce del carrello è una stringa: "Piatto" oppure "Piatto|opzione|opzione".
// Così lo stesso piatto con opzioni diverse occupa righe diverse.
import { T } from "./i18n.js";
import { esc } from "./ui.js";

export const itemKey = (name, options) => [name, ...options].join("|");
export function parseItem(key) {
  const [name, ...options] = key.split("|");
  return { name, options };
}
export const optionsText = key =>
  parseItem(key)
    .options.map(o => T(o))
    .join(", ");
export const itemsHtml = items =>
  Object.keys(items)
    .map(k => {
      const o = optionsText(k);
      return `${items[k]}× ${esc(parseItem(k).name)}${o ? ` <b>(${esc(o)})</b>` : ""}`;
    })
    .join(", ");
