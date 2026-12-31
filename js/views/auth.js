import { resetDemo } from "../services/sync.js";
import { STORES } from "../data/demo.js";
import { T } from "../i18n.js";
import { demoUser, loadSession, saveSession, signIn, signUp } from "../services/auth.js";
import { dropStaleGps, ensureRider, stopTracking } from "../services/fleet.js";
import { followedOrders, isFinal, orders, setOnline } from "../services/orders.js";
import { state } from "../state.js";
import { $, setPressed, show } from "../ui.js";
import { clearCart } from "./cart.js";
import { showHome } from "./home.js";
import { renderManager } from "./manager.js";
import { renderRestaurant } from "./restaurant.js";
import { renderRider } from "./rider.js";
import { renderTracking } from "./tracking.js";

let authMode = "login",
  authRole = "customer",
  ready = null;
export function authLabel() {
  $("#asubmit span").textContent = T(authMode == "login" ? "Log in" : "Create account");
}
export function startAuth() {
  ready = loadSession().then(u => {
    if (u) enter(u);
  });
}
export function greet() {
  $("#whoami").textContent = T("Hi") + ", " + state.user.n.split(" ")[0];
}
export async function authSubmit() {
  await ready;
  const email = $("#ae").value.trim().toLowerCase(),
    password = $("#ap").value;
  const r = !/^\S+@\S+\.\S+$/.test(email)
    ? { error: "Enter a valid email address." }
    : authMode == "login"
      ? await signIn(email, password)
      : await signUp({ name: $("#an").value.trim(), email, password, role: authRole, code: $("#ac").value });
  if (r.error) $("#aerr").textContent = T(r.error);
  else enter(r.user);
}
function hideAll() {
  document.querySelectorAll(".sheet").forEach(s => {
    if (s.id != "auth") s.hidden = true;
  });
  $(".app").hidden = true;
  $(".bar").hidden = true;
  $("#home").hidden = true;
  $("#nav").hidden = true;
}
// Barra di prova: cambia ruolo nella stessa scheda, senza login. Da togliere prima del lancio.
const lastUser = {};
async function switchRole(role) {
  await ready;
  let u = lastUser[role] || demoUser(role);
  // Il ristorante demo segue il locale dell'ultimo ordine in attesa.
  const waiting = role == "restaurant" && orders.find(o => o.status == "new" && !o.sim);
  if (waiting) u = { ...u, st: waiting.s };
  // Il rider demo è quello a cui la centrale ha assegnato l'ultimo ordine fatto a mano.
  if (role == "rider") {
    const mine = () => orders.find(o => o.rider && !o.sim && !isFinal(o))?.rider;
    if (!mine()) setOnline(ensureRider(u), true);
    enter(u, mine());
  } else enter(u);
}
function enter(u, riderId) {
  if (state.role == "rider") stopTracking();
  lastUser[u.r] = u;
  state.user = u;
  state.role = u.r;
  saveSession(u.e);
  $("#ap").value = "";
  $("#aerr").textContent = "";
  $("#auth").hidden = true;
  hideAll();
  setPressed("as", u.r);
  document.body.style.overflow = "";
  if (state.role == "customer") {
    greet();
    state.order = followedOrders().find(o => !isFinal(o)) || null;
    showHome();
    if (state.order) {
      show("done", true);
      renderTracking();
    }
  } else if (state.role == "restaurant") {
    state.store = STORES[u.st || 0];
    state.menu = state.store.m;
    renderRestaurant();
    show("rest", true);
  } else if (state.role == "manager") {
    show("manager", true);
    renderManager();
  } else {
    state.rider = riderId || ensureRider(u);
    dropStaleGps(state.rider);
    renderRider();
    show("rider", true);
  }
}
function logout() {
  if (state.role == "rider") {
    stopTracking();
    setOnline(state.rider, false);
  }
  state.user = null;
  state.role = null;
  state.order = null;
  clearCart();
  for (const r in lastUser) delete lastUser[r];
  saveSession(null);
  authMode = "login";
  authRole = "customer";
  setPressed("atab", authMode);
  setPressed("role", authRole);
  $("#fn").hidden = $("#fr").hidden = $("#fc").hidden = true;
  ["an", "ae", "ap", "ac"].forEach(i => ($("#" + i).value = ""));
  $("#aerr").textContent = "";
  authLabel();
  hideAll();
  setPressed("as", "");
  $("#auth").hidden = false;
  document.body.style.overflow = "hidden";
}
export const authClicks = {
  atab: t => {
    authMode = t.dataset.atab;
    setPressed("atab", authMode);
    $("#fn").hidden = $("#fr").hidden = authMode == "login";
    $("#fc").hidden = authMode == "login" || authRole == "customer";
    authLabel();
    $("#aerr").textContent = "";
  },
  role: t => {
    authRole = t.dataset.role;
    setPressed("role", authRole);
    $("#fc").hidden = authRole == "customer";
  },
  "#asubmit": authSubmit,
  "#reset": resetDemo,
  logout,
  as: t => switchRole(t.dataset.as),
};
