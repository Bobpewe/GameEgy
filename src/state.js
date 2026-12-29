// État partagé de la partie + sauvegarde locale.
export const W = { mode: 'title', room: null, hero: null, enemies: [], shots: [], zones: [], pickups: [], interacts: [], timers: [], t: 0, stop: 0, slow: 0, run: null, paused: false, cine: false };
export const later = (t, fn) => { W.timers.push({ t, fn }); };
const KEY = 'douat-save-v1';
const fresh = () => ({ ankhs: 0, lotus: 0, runs: 0, wins: 0, best: 0, kills: 0, up: {}, weapon: 'khepesh', weapons: { khepesh: 1 }, amulet: null, amulets: {}, gifts: {}, seen: {}, talk: {}, gods: {}, night: 0, nightMax: 0, bestTime: 0, opt: { music: .6, sfx: .8, shake: 1, q: 2, god: 0 }, last: null, tuto: 0 });
export let SAVE = fresh();
export function load() { try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { const f = fresh(); SAVE = { ...f, ...s, opt: { ...f.opt, ...s.opt } }; } } catch { /* stockage indisponible : on joue sans sauvegarde */ } return SAVE; }
export function save() { try { localStorage.setItem(KEY, JSON.stringify(SAVE)); } catch { /* idem */ } }
export function wipe() { const o = SAVE.opt; SAVE = fresh(); SAVE.opt = o; save(); }
