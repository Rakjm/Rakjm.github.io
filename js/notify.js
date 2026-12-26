// Avvisi dentro l'app. Funzionano solo ad app aperta: per il resto serviranno le notifiche push.
import { $ } from "./ui.js";

let audio = null,
  timer = null;
export function toast(text) {
  const t = $("#toast");
  t.textContent = text;
  t.hidden = false;
  clearTimeout(timer);
  timer = setTimeout(() => (t.hidden = true), 5000);
}
export function alertUser(text) {
  toast(text);
  try {
    navigator.vibrate?.([200, 100, 200]);
    audio ??= new AudioContext();
    audio.resume();
    [0, 0.2, 0.4].forEach((at, i) => {
      const o = audio.createOscillator(),
        g = audio.createGain();
      o.frequency.value = [660, 880, 1100][i];
      g.gain.setValueAtTime(0.25, audio.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + at + 0.18);
      o.connect(g).connect(audio.destination);
      o.start(audio.currentTime + at);
      o.stop(audio.currentTime + at + 0.2);
    });
  } catch (e) {}
}
