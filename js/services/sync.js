// Dati condivisi tra le schede dello stesso browser e conservati al ricaricamento.
// Non arrivano ad altri dispositivi: per quello serve il backend.
const KEY = "yd_shared3";
const parts = {};

// Ogni servizio registra la propria parte: get la legge, set la sostituisce.
export function share(name, get, set) {
  parts[name] = { get, set };
}
export function loadShared() {
  let data = null;
  try {
    data = JSON.parse(localStorage.getItem(KEY));
  } catch (e) {}
  if (data) for (const n in parts) if (n in data) parts[n].set(data[n]);
}
// Ogni modifica parte dai dati più recenti, così due schede non si sovrascrivono.
export function mutate(change) {
  loadShared();
  const result = change();
  try {
    localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(Object.keys(parts).map(n => [n, parts[n].get()]))));
  } catch (e) {}
  return result;
}
// before() viene letto prima di applicare i dati nuovi e passato a after(), per capire cosa è cambiato.
export function onRemoteChange(before, after) {
  const refresh = () => {
    const previous = before();
    loadShared();
    after(previous);
  };
  addEventListener("storage", e => {
    if (e.key != KEY) return;
    if (e.newValue === null) location.reload();
    else refresh();
  });
  // Sul telefono una scheda in secondo piano viene sospesa: al ritorno rilegge i dati.
  document.addEventListener("visibilitychange", () => document.hidden || refresh());
}
export function resetDemo() {
  try {
    ["yd_shared", "yd_shared2", "yd_shared3", "yd_fav", "yd_users", "yd_session"].forEach(k =>
      localStorage.removeItem(k),
    );
    sessionStorage.removeItem("yd_session");
  } catch (e) {}
  location.reload();
}
