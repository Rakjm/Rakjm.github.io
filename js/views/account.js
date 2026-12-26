import { state } from "../state.js";
import { $, show } from "../ui.js";
import { renderHistory } from "./history.js";
import { renderHome } from "./home.js";

export function setNav(name) {
  document.querySelectorAll("#nav button").forEach(b => {
    b.dataset.nav == name ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  });
}
function renderAccount() {
  $("#acname").textContent = state.user.n;
  $("#acmail").textContent = state.user.e;
  $("#avatar").textContent = state.user.n[0].toUpperCase();
}
function go(name) {
  show("mine", false);
  show("account", false);
  if (name == "orders") {
    renderHistory();
    show("mine", true);
  } else if (name == "account") {
    renderAccount();
    show("account", true);
  } else {
    renderHome();
    scrollTo(0, 0);
  }
  setNav(name);
}
export const accountClicks = { nav: t => go(t.dataset.nav) };
