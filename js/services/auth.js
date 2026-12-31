// Account salvati nel browser: solo per la demo, nessuna sicurezza reale.
import { DEMO_PASSWORD, DEMO_USERS, INVITES } from "../data/demo.js";

export const storage = {
  get(k, d) {
    try {
      return JSON.parse(localStorage.getItem(k)) || d;
    } catch (e) {
      return d;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};

async function hashPw(p, salt) {
  const s = salt + p;
  if (window.crypto && crypto.subtle) {
    const b = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s));
    return [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, "0")).join("");
  }
  let x = 5381;
  for (const c of s) x = ((x * 33) ^ c.charCodeAt(0)) >>> 0;
  return "d" + x;
}
let users = null;
const makeSalt = () => Math.random().toString(36).slice(2);
async function makeUser(n, e, r, st, password) {
  const salt = makeSalt();
  return { n, e, r, st, salt, h: await hashPw(password, salt) };
}
// Restituisce l'utente della sessione salvata, se c'è.
export async function loadSession() {
  users = storage.get("yd_users", null);
  // Gli account demo aggiunti in una versione nuova devono comparire anche a chi aveva già aperto l'app.
  users ||= [];
  const missing = DEMO_USERS.filter(d => !users.some(u => u.e == d[1]));
  for (const [n, e, r, st] of missing) users.push(await makeUser(n, e, r, st, DEMO_PASSWORD));
  if (missing.length) storage.set("yd_users", users);
  // La sessione della scheda ha la precedenza: due schede possono avere ruoli diversi.
  let s = null;
  try {
    s = sessionStorage.getItem("yd_session");
  } catch (e) {}
  s ??= storage.get("yd_session", null);
  return s && users.find(x => x.e == s);
}
// Account demo di un ruolo, per la barra di prova.
export const demoUser = role => users.find(u => u.e == DEMO_USERS.find(d => d[2] == role)[1]);
export function saveSession(email) {
  try {
    sessionStorage.setItem("yd_session", email || "");
  } catch (e) {}
  storage.set("yd_session", email);
}
// signIn e signUp restituiscono {user} oppure {error}, con il testo inglese da tradurre.
export async function signIn(email, password) {
  users = storage.get("yd_users", users);
  const u = users.find(x => x.e == email);
  return !u || u.h !== (await hashPw(password, u.salt)) ? { error: "Wrong email or password." } : { user: u };
}
export async function signUp({ name, email, password, role, code }) {
  if (!name) return { error: "Enter your name." };
  if (password.length < 8) return { error: "Use a password of at least 8 characters." };
  users = storage.get("yd_users", users);
  if (users.some(x => x.e == email)) return { error: "This email is already registered." };
  let st;
  if (role != "customer") {
    const c = INVITES[code.trim().toUpperCase()];
    if (!c || c[0] != role) return { error: "Invalid invitation code." };
    st = c[1];
  }
  const user = await makeUser(name, email, role, st, password);
  users.push(user);
  storage.set("yd_users", users);
  return { user };
}
