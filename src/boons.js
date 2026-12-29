// Dieux, bénédictions, marteaux de Ptah, Livre des Morts, amulettes.
import { rand, shuffle, weighted, chance, pick } from './core.js';
import { W, SAVE } from './state.js';

// side : +1 Maât (ordre), -1 Isfet (chaos)
export const GODS = {
  isis: { name: 'Isis', title: 'la Grande Magicienne', color: 0xff6aa8, icon: 'knot', side: 1, st: 'Envoûtement', stDesc: 'l’ennemi inflige 30 % de dégâts en moins' },
  thot: { name: 'Thot', title: 'le Scribe du Temps', color: 0x6fd8ff, icon: 'book', side: 1, st: 'Glyphe', stDesc: 'explose après un court délai' },
  horus: { name: 'Horus', title: 'le Faucon céleste', color: 0xffd23a, icon: 'eye', side: 1, st: 'Marque', stDesc: 'le prochain coup est critique plus souvent' },
  sekhmet: { name: 'Sekhmet', title: 'la Lionne écarlate', color: 0xff4a1c, icon: 'flame', side: -1, st: 'Brûlure', stDesc: 'dégâts continus cumulables' },
  seth: { name: 'Seth', title: 'le Seigneur des tempêtes', color: 0xb46aff, icon: 'bolt', side: -1, st: 'Foudre', stDesc: 'rebondit d’ennemi en ennemi' },
  sobek: { name: 'Sobek', title: 'le Seigneur du Nil', color: 0x3ae08a, icon: 'jaw', side: -1, st: 'Crue', stDesc: 'repousse ; heurter un mur blesse' },
};
export const GK = Object.keys(GODS);
export const SLOTS = { atk: { name: 'Attaque', icon: 'sword' }, spe: { name: 'Spécial', icon: 'spin' }, dash: { name: 'Esquive', icon: 'dash' }, heka: { name: 'Heka', icon: 'vase' }, ult: { name: 'Colère', icon: 'sun' } };
export const RARITY = [{ n: 'Commune', c: '#cfc3b0', m: 1 }, { n: 'Rare', c: '#4fb4ff', m: 1.4 }, { n: 'Épique', c: '#c876ff', m: 1.8 }, { n: 'Légendaire', c: '#ffb429', m: 2.4 }];
const b = v => `<b>${v}</b>`;
const slotB = (god, a) => Object.entries(a).map(([slot, [name, v, desc]]) => ({ id: god + '_' + slot, god, slot, name, v, desc }));
export const BOONS = [
  ...slotB('sekhmet', { atk: ['Griffe ardente', 11, v => `Ton attaque inflige ${b(v)} de Brûlure.`], spe: ['Morsure du soleil', 22, v => `Ton spécial inflige ${b(v)} de Brûlure.`], dash: ['Sillage de braise', 16, v => `Ton esquive laisse une traînée de feu (${b(v)} de Brûlure).`], heka: ['Vase de sang', 17, v => `Ton Heka laisse un brasier : ${b(v)} de Brûlure par seconde.`], ult: ['Colère de Sekhmet', 200, v => `Une éruption inflige ${b(v)} dégâts tout autour de toi et embrase tout.`] }),
  ...slotB('seth', { atk: ['Frappe de l’orage', 9, v => `Ton attaque libère un éclair qui rebondit 3 fois (${b(v)} dégâts).`], spe: ['Lance de tempête', 19, v => `Ton spécial libère un éclair qui rebondit 3 fois (${b(v)} dégâts).`], dash: ['Pas de foudre', 24, v => `La foudre frappe au départ et à l’arrivée de ton esquive (${b(v)} dégâts).`], heka: ['Vase d’orage', 21, v => `Ton Heka appelle un nuage qui foudroie sans cesse (${b(v)} dégâts).`], ult: ['Colère de Seth', 48, v => `Dix éclairs s’abattent sur tes ennemis (${b(v)} dégâts chacun).`] }),
  ...slotB('sobek', { atk: ['Coup de la crue', 32, v => `Ton attaque inflige ${b('+' + v + ' %')} et repousse violemment.`], spe: ['Ressac', 45, v => `Ton spécial inflige ${b('+' + v + ' %')} et repousse violemment.`], dash: ['Charge du crocodile', 28, v => `Ton esquive soulève une vague : ${b(v)} dégâts et repousse.`], heka: ['Vase du tourbillon', 14, v => `Ton Heka aspire les ennemis et les broie (${b(v)} dégâts, 3 fois par seconde).`], ult: ['Colère de Sobek', 170, v => `Une déferlante balaie la salle : ${b(v)} dégâts et repousse contre les murs.`] }),
  ...slotB('isis', { atk: ['Lame envoûtée', 28, v => `Ton attaque inflige ${b('+' + v + ' %')} et Envoûte.`], spe: ['Nœud sacré', 38, v => `Ton spécial inflige ${b('+' + v + ' %')} et Envoûte.`], dash: ['Voile d’Isis', 22, v => `Ton esquive Envoûte autour de toi, inflige ${b(v)} et détruit les projectiles.`], heka: ['Vase de vie', 1.5, v => `Ton Heka crée un cercle qui Envoûte et te rend ${b(v)} PV par seconde.`], ult: ['Colère d’Isis', 90, v => `Tous les ennemis sont Envoûtés et subissent ${b(v)}. Tu récupères 20 PV.`] }),
  ...slotB('thot', { atk: ['Trait du scribe', 30, v => `Ton attaque grave un Glyphe qui explose pour ${b(v)} dégâts de zone.`], spe: ['Sentence écrite', 48, v => `Ton spécial grave un Glyphe qui explose pour ${b(v)} dégâts de zone.`], dash: ['Pas suspendu', 40, v => `Ton esquive laisse un Glyphe au sol (${b(v)} dégâts).`], heka: ['Vase des heures', 60, v => `Ton Heka fige le temps dans une zone, qui éclate ensuite (${b(v)} dégâts).`], ult: ['Colère de Thot', 110, v => `Le temps s’arrête 3,5 s et chaque ennemi reçoit un Glyphe de ${b(v)}.`] }),
  ...slotB('horus', { atk: ['Serres du faucon', 14, v => `Ton attaque a ${b('+' + v + ' %')} de chances critiques et Marque.`], spe: ['Piqué céleste', 22, v => `Ton spécial a ${b('+' + v + ' %')} de chances critiques et Marque.`], dash: ['Battement d’ailes', 45, v => `Après une esquive, ton prochain coup inflige ${b('+' + v + ' %')} et Marque.`], heka: ['Vase aux faucons', 24, v => `Ton Heka libère 4 faucons chasseurs (${b(v)} dégâts chacun).`], ult: ['Colère d’Horus', 34, v => `Pendant 5 s, tu es invulnérable, rapide, et des plumes jaillissent (${b(v)} dégâts).`] }),
  // passives
  { id: 'sek_sang', god: 'sekhmet', name: 'Soif de sang', v: 9, icon: 'heart', desc: v => `Chaque ennemi tué a ${b(v + ' %')} de chances de te rendre 5 PV.` },
  { id: 'sek_rage', god: 'sekhmet', name: 'Rage de la lionne', v: 28, icon: 'paw', desc: v => `Sous 40 % de tes PV, tu infliges ${b('+' + v + ' %')} de dégâts.` },
  { id: 'sek_chair', god: 'sekhmet', name: 'Chair consumée', v: 45, icon: 'flame', desc: v => `Tes Brûlures infligent ${b('+' + v + ' %')} de dégâts.`, need: 'burn' },
  { id: 'seth_chaine', god: 'seth', name: 'Tempête sans fin', v: 40, icon: 'bolt', desc: v => `Tes éclairs rebondissent 2 fois de plus et infligent ${b('+' + v + ' %')}.`, need: 'bolt' },
  { id: 'seth_vent', god: 'seth', name: 'Vent du désert', v: 12, icon: 'wing', desc: v => `Tes attaques et spéciaux sont ${b(v + ' %')} plus rapides.` },
  { id: 'seth_retour', god: 'seth', name: 'Choc en retour', v: 55, icon: 'shield', desc: v => `Quand tu es touchée, la foudre frappe ton agresseur (${b(v)} dégâts).` },
  { id: 'sob_cuir', god: 'sobek', name: 'Cuir du Nil', v: 9, icon: 'shield', desc: v => `Tu subis ${b(v + ' %')} de dégâts en moins.` },
  { id: 'sob_machoire', god: 'sobek', name: 'Mâchoires closes', v: 30, icon: 'jaw', desc: v => `Tu infliges ${b('+' + v + ' %')} aux ennemis sous 35 % de PV.` },
  { id: 'sob_crue', god: 'sobek', name: 'Grande crue', v: 32, icon: 'water', desc: v => `Projeter un ennemi contre un mur inflige ${b(v)} dégâts de plus.`, need: 'push' },
  { id: 'isi_souffle', god: 'isis', name: 'Souffle de vie', v: 4, icon: 'heart', desc: v => `Tu récupères ${b(v)} PV à la fin de chaque heure.` },
  { id: 'isi_voile', god: 'isis', name: 'Égide de lin', v: 1, flat: [1, 1, 2, 3], icon: 'shield', desc: v => `Au début de chaque heure, tu ignores ${b(v)} coup${v > 1 ? 's' : ''}.` },
  { id: 'isi_magie', god: 'isis', name: 'Nom secret de Rê', v: 1, flat: [1, 1, 1, 2], icon: 'vase', desc: v => `Tu portes ${b('+' + v)} vase de Heka.` },
  { id: 'tho_savoir', god: 'thot', name: 'Savoir interdit', v: 14, icon: 'book', desc: v => `Les bénédictions ont ${b('+' + v + ' %')} de chances d’être plus rares.` },
  { id: 'tho_sablier', god: 'thot', name: 'Calendrier lunaire', v: 28, icon: 'spin', desc: v => `Tes vases de Heka se rechargent ${b(v + ' %')} plus vite.` },
  { id: 'tho_colere', god: 'thot', name: 'Traité de colère', v: 25, icon: 'sun', desc: v => `Ta jauge de Colère se remplit ${b(v + ' %')} plus vite.` },
  { id: 'hor_oeil', god: 'horus', name: 'Œil oudjat', v: 7, icon: 'eye', desc: v => `Tous tes coups ont ${b('+' + v + ' %')} de chances critiques.` },
  { id: 'hor_ailes', god: 'horus', name: 'Ailes de lumière', v: 10, icon: 'wing', desc: v => `Tu te déplaces ${b(v + ' %')} plus vite.` },
  { id: 'hor_bec', god: 'horus', name: 'Bec d’or', v: 35, icon: 'feather', desc: v => `Tes coups critiques infligent ${b('+' + v + ' %')} de dégâts.` },
  // pactes : un dieu de Maât et un dieu d'Isfet
  { id: 'duo_re', duo: ['sekhmet', 'horus'], god: 'horus', name: 'Œil de Rê', v: 26, icon: 'sun', desc: v => `Tes coups critiques infligent aussi ${b(v)} de Brûlure.` },
  { id: 'duo_larmes', duo: ['sekhmet', 'isis'], god: 'isis', name: 'Larmes de la Lointaine', v: 12, icon: 'heart', desc: v => `Un ennemi qui meurt en brûlant te rend ${b(2)} PV et enflamme ses voisins (${b(v)}).` },
  { id: 'duo_paix', duo: ['seth', 'horus'], god: 'seth', name: 'Réconciliation', v: 30, icon: 'scale', desc: v => `Tes éclairs peuvent être critiques (${b(v + ' %')} de chances).` },
  { id: 'duo_heures', duo: ['seth', 'thot'], god: 'thot', name: 'Heures orageuses', v: 22, icon: 'bolt', desc: v => `Chaque Glyphe qui explose libère un éclair en chaîne (${b(v)}).` },
  { id: 'duo_maree', duo: ['sobek', 'thot'], god: 'sobek', name: 'Marée du mois', v: 45, icon: 'water', desc: v => `Projeter un ennemi contre un mur y grave un Glyphe (${b(v)}).` },
  { id: 'duo_delta', duo: ['sobek', 'isis'], god: 'isis', name: 'Roseaux du Delta', v: 25, icon: 'lotus', desc: v => `Les ennemis Envoûtés subissent ${b('+' + v + ' %')} de dégâts.` },
];
export const BY = Object.fromEntries(BOONS.map(x => [x.id, x]));
export function val(def, inst) { const r = inst.r ?? 0, l = inst.l ?? 1; if (def.flat) return def.flat[r] + (l > 1 ? Math.floor((l - 1) / 2) : 0); const v = def.v * RARITY[r].m * (1 + .3 * (l - 1)); return def.v < 5 ? Math.round(v * 10) / 10 : Math.round(v); }
export const has = id => W.hero?.boons[id];
export const bv = id => { const i = W.hero?.boons[id]; return i ? val(BY[id], i) : 0; };
export const slotOf = s => { const h = W.hero; for (const id in h.boons) if (BY[id].slot === s) return { ...BY[id], val: val(BY[id], h.boons[id]) }; return null; };
const needOk = (d, h) => { if (!d.need) return true; const g = { burn: 'sekhmet', bolt: 'seth', push: 'sobek' }[d.need]; return Object.keys(h.boons).some(i => BY[i].god === g && BY[i].slot); };
export function rollRarity(bonus = 0, min = 0) { const p = (SAVE.up.faveur || 0) * .06 + bvSafe('tho_savoir') / 100 + bonus, x = Math.random(); let r = x < .02 + p * .16 ? 3 : x < .09 + p * .4 ? 2 : x < .32 + p * .9 ? 1 : 0; return Math.max(min, r); }
const bvSafe = id => (W.hero ? bv(id) : 0);
export function offer(god, min = 0) { // trois propositions d'un dieu
  const h = W.hero, taken = {}; for (const id in h.boons) if (BY[id].slot) taken[BY[id].slot] = id; let pool = BOONS.filter(d => d.god === god && !d.duo && !h.boons[d.id] && needOk(d, h)); const out = [];
  const duo = shuffle(BOONS.filter(d => d.duo && d.duo.includes(god) && !h.boons[d.id] && d.duo.every(g => Object.keys(h.boons).some(i => BY[i].god === g)))); if (duo.length && chance(.4)) out.push({ d: duo[0], r: 3 });
  while (out.length < 3 && pool.length) { const d = weighted(pool, d => (d.slot ? (taken[d.slot] ? .35 : d.slot === 'ult' || d.slot === 'heka' ? 1.5 : 2.6) : Object.keys(h.boons).length < 2 ? .35 : 1.2)); pool = pool.filter(p => p !== d); const old = d.slot && taken[d.slot]; let r = rollRarity(0, min); if (old) r = Math.min(3, Math.max(r, h.boons[old].r + 1)); out.push({ d, r, swap: old ? BY[old].name : null }); }
  return out;
}
export function giveBoon(d, r) { const h = W.hero; if (d.slot) for (const id in h.boons) if (BY[id].slot === d.slot) delete h.boons[id]; h.boons[d.id] = { r, l: 1 }; SAVE.gods[d.god] = (SAVE.gods[d.god] || 0) + 1; recalc(); }
export const levelUp = (id, n = 1) => { W.hero.boons[id].l += n; recalc(); };
export function balance() { let s = 0; for (const id in W.hero.boons) { if (!BY[id].duo) s += GODS[BY[id].god].side; } return s + (W.run?.tilt || 0); }

// ---------------------------------------------------------------- marteaux
export const HAMMERS = {
  khepesh: [{ id: 'k1', name: 'Lame d’onde', icon: 'water', desc: 'Le troisième coup projette une lame d’eau.' }, { id: 'k2', name: 'Double tour', icon: 'spin', desc: 'Ton spécial frappe deux fois.' }, { id: 'k3', name: 'Tranchant de Ptah', icon: 'hammer', desc: 'Le troisième coup inflige +80 % et étourdit.' }, { id: 'k4', name: 'Danse du khépesh', icon: 'wing', desc: 'Tes attaques sont 25 % plus rapides.' }],
  bow: [{ id: 'b1', name: 'Triple corde', icon: 'bow', desc: 'Tu tires 3 flèches à la fois (−40 % de dégâts par flèche).' }, { id: 'b2', name: 'Pointe d’obsidienne', icon: 'sword', desc: 'Tes flèches chargées infligent +50 %.' }, { id: 'b3', name: 'Corde de nerf', icon: 'wing', desc: 'Tu bandes ton arc 45 % plus vite.' }, { id: 'b4', name: 'Pluie de Neith', icon: 'star', desc: 'Ton spécial tire 5 flèches de plus.' }],
  was: [{ id: 'w1', name: 'Onde sismique', icon: 'hammer', desc: 'L’écrasement couvre une zone 45 % plus grande.' }, { id: 'w2', name: 'Triple rayon', icon: 'bolt', desc: 'Ton spécial lance trois rayons.' }, { id: 'w3', name: 'Bois de cèdre', icon: 'wing', desc: 'Tes attaques sont 25 % plus rapides.' }, { id: 'w4', name: 'Jugement', icon: 'scale', desc: '+80 % de dégâts aux ennemis au-dessus de 80 % de PV.' }],
  claws: [{ id: 'c1', name: 'Cinquième griffe', icon: 'claw', desc: 'Le dernier coup inflige +120 % autour de toi.' }, { id: 'c2', name: 'Bond sanglant', icon: 'heart', desc: 'Ton bond te rend 1 PV par ennemi touché.' }, { id: 'c3', name: 'Frénésie', icon: 'wing', desc: 'Tes attaques sont 25 % plus rapides.' }, { id: 'c4', name: 'Ouragan', icon: 'spin', desc: 'Ton bond frappe plus large et une seconde fois.' }],
};
export const WEAPON = {
  khepesh: { name: 'Khépesh', icon: 'sword', cost: 0, desc: 'Épée-faucille équilibrée. Trois coups rapides, puis un tour sur soi-même.' },
  bow: { name: 'Arc de Neith', icon: 'bow', cost: 40, desc: 'Maintiens l’attaque pour bander, relâche sur l’éclat pour un tir parfait. Spécial en éventail.' },
  was: { name: 'Sceptre Ouas', icon: 'staff', cost: 70, desc: 'Lent et dévastateur. Large balayage, écrasement, et un rayon qui traverse tout.' },
  claws: { name: 'Griffes de Bastet', icon: 'claw', cost: 110, desc: 'Rafales au corps à corps. Le bond te jette sur ta proie.' },
};
export const UPGRADES = [
  { id: 'vie', name: 'Vigueur de l’embaumée', icon: 'heart', max: 5, cost: l => 8 + l * 8, desc: '+10 PV maximum par rang.' },
  { id: 'fureur', name: 'Souffle d’Anubis', icon: 'sword', max: 5, cost: l => 10 + l * 9, desc: '+6 % de dégâts par rang.' },
  { id: 'scarabee', name: 'Scarabée de cœur', icon: 'scarab', max: 2, cost: l => 25 + l * 45, desc: 'Une fois par nuit et par rang, tu renais avec la moitié de tes PV.' },
  { id: 'elan', name: 'Pas de l’ombre', icon: 'dash', max: 1, cost: () => 35, desc: 'Une esquive supplémentaire avant de devoir souffler.' },
  { id: 'heka', name: 'Vase canope', icon: 'vase', max: 1, cost: () => 45, desc: '+1 vase de Heka.' },
  { id: 'repos', name: 'Eau lustrale', icon: 'water', max: 3, cost: l => 12 + l * 12, desc: '+2 PV rendus à la fin de chaque heure, par rang.' },
  { id: 'faveur', name: 'Offrandes', icon: 'lotus', max: 4, cost: l => 14 + l * 12, desc: 'Les bénédictions sont plus souvent rares.' },
  { id: 'colere', name: 'Nom de colère', icon: 'sun', max: 2, cost: l => 15 + l * 15, desc: 'La jauge de Colère commence remplie de 25 % par rang.' },
  { id: 'or', name: 'Obole du passeur', icon: 'coin', max: 3, cost: l => 8 + l * 8, desc: '+40 débens au départ, par rang.' },
  { id: 'destin', name: 'Dés de Khonsou', icon: 'star', max: 3, cost: l => 20 + l * 15, desc: 'Une fois par nuit et par rang, relance les faveurs proposées.' },
];
export const AMULETS = {
  anubis: { name: 'Bandelette d’Anubis', icon: 'heart', desc: '+25 PV maximum.', how: 'Offre un lotus à Anubis' }, thot: { name: 'Calame de Thot', icon: 'book', desc: 'Ta première bénédiction est au moins Épique.', how: 'Offre un lotus à Thot' }, ptah: { name: 'Ciseau de Ptah', icon: 'hammer', desc: 'Tu commences la nuit avec un marteau de Ptah.', how: 'Offre 2 lotus à Ptah' }, bes: { name: 'Tambourin de Bès', icon: 'coin', desc: '+100 débens au départ, prix réduits de 20 %.', how: 'Offre un lotus à Bès' }, ammout: { name: 'Collier d’Ammout', icon: 'jaw', desc: '+20 % de dégâts contre les gardiens, qui t’en infligent 15 % de moins.', how: 'Offre un lotus à Ammout' },
  ...Object.fromEntries(GK.map(g => ['sceau_' + g, { name: 'Sceau ' + ({ isis: 'd’Isis', horus: 'd’Horus' }[g] || 'de ' + GODS[g].name), icon: GODS[g].icon, desc: `La première bénédiction de la nuit vient ${{ isis: 'd’Isis', horus: 'd’Horus' }[g] || 'de ' + GODS[g].name}.`, how: `Accepte 4 faveurs ${{ isis: 'd’Isis', horus: 'd’Horus' }[g] || 'de ' + GODS[g].name}`, god: g }])), };

// ---------------------------------------------------------------- statistiques calculées
export function recalc() {
  const h = W.hero, u = SAVE.up, s = h.s = {}, A = W.run ? W.run.amulet : null, bal = W.run ? balance() : 0; s.bal = bal;
  const max = 100 + (u.vie || 0) * 10 + (A === 'anubis' ? 25 : 0) + (W.run?.hpBonus || 0); if (h.maxHp && max > h.maxHp) h.hp += max - h.maxHp; h.maxHp = max;
  s.dmg = 1 + (u.fureur || 0) * .06; s.taken = 1 - bv('sob_cuir') / 100; s.speed = 6.7 * (1 + bv('hor_ailes') / 100); s.as = 1 + bv('seth_vent') / 100; s.crit = .03 + bv('hor_oeil') / 100; s.critMul = 2 + bv('hor_bec') / 100; s.roomHeal = (u.repos || 0) * 2 + bv('isi_souffle'); s.dashes = 1 + (u.elan || 0); s.heka = 1 + (u.heka || 0) + bv('isi_magie'); s.hekaRate = 1 + bv('tho_sablier') / 100; s.ultRate = 1 + bv('tho_colere') / 100;
  s.nb = Object.keys(h.boons).length; s.poise = ''; if (bal >= 2) { const k = Math.min(5, bal - 1); s.taken *= 1 - .05 * k; s.roomHeal += k; s.poise = 'maat'; s.k = k; } else if (bal <= -2) { const k = Math.min(5, -bal - 1); s.dmg *= 1 + .08 * k; s.taken *= 1 + .05 * k; s.poise = 'isfet'; s.k = k; } else if (s.nb >= 2) { s.poise = 'plume'; s.dmg *= 1.12; s.speed *= 1.08; s.crit += .05; }
  if (['k4', 'w3', 'c3'].some(i => h.ham.includes(i))) s.as *= 1.25; h.hp = Math.min(h.hp, h.maxHp); h.hekaN = Math.min(h.hekaN ?? s.heka, s.heka);
}
export const POISE = { plume: { n: 'Équilibre', c: '#ffe9a8', t: '+12 % de dégâts, +8 % de vitesse, +5 % de critique' }, maat: { n: 'Maât', c: '#8fdcff', t: k => `−${5 * k} % de dégâts subis, +${k} PV par heure` }, isfet: { n: 'Isfet', c: '#ff7a5a', t: k => `+${8 * k} % de dégâts infligés, +${5 * k} % de dégâts subis` } };
