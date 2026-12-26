import { TRANSLATIONS } from "./data/translations.js";
import { state } from "./state.js";

const LANGS = ["en", "it", "nl", "de"];

export function T(s, ...a) {
  const i = LANGS.indexOf(state.lang) - 1,
    r = TRANSLATIONS[s];
  let v = i >= 0 && r ? r[i] : s;
  a.forEach((x, j) => (v = v.replace("{" + j + "}", x)));
  return v;
}
// Ritraduce i testi già in pagina. Le viste vengono ridisegnate da main.js.
export function translatePage() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll("[aria-label]").forEach(e => {
    e._a = e._a || e.getAttribute("aria-label");
    e.setAttribute("aria-label", T(e._a));
  });
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
    ns = [];
  let n;
  while ((n = w.nextNode())) ns.push(n);
  ns.forEach(n => {
    if (n.parentNode.closest("script,select")) return;
    const m = n.nodeValue.match(/^(\s*)([\s\S]*?)(\s*)$/);
    if (!m[2]) return;
    n._k = n._k || m[2];
    n.nodeValue = m[1] + T(n._k) + m[3];
  });
}
export function savedLang() {
  let l = null;
  try {
    l = localStorage.getItem("lang");
  } catch (e) {}
  if (!LANGS.includes(l)) {
    const b = (navigator.language || "en").slice(0, 2);
    l = LANGS.includes(b) ? b : "en";
  }
  return l;
}
export function saveLang(l) {
  state.lang = l;
  try {
    localStorage.setItem("lang", l);
  } catch (e) {}
}
