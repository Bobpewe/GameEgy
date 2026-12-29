# Douât

Un rogue-lite d'action en 3D dans la mythologie égyptienne, dans l'esprit d'*Hades*, jouable dans le navigateur. Moteur : [three.js](https://threejs.org).

![Combat contre Sokar](docs/sokar.jpg)

Apophis a avalé le soleil. Kebhout, fille d'Anubis, descend dans la Douât pour aller le rechercher. Il y a douze heures de nuit, trois gardiens, et une balance qui pèse chacun de ses choix.

## Jouer

- **Le plus simple :** télécharge `dist/douat.html` et ouvre-le dans un navigateur récent. Tout est dans ce fichier.
- **Depuis les sources :** `npm start`, puis <http://localhost:8080>. Aucune installation n'est nécessaire, seulement Node.js.
- **En ligne :** dans les réglages du dépôt, *Pages*, choisis la branche `main` et le dossier racine.

La partie est sauvegardée dans le navigateur.

| Action | Clavier et souris (AZERTY) | Manette Switch | Manette Xbox |
| --- | --- | --- | --- |
| Bouger | ZQSD ou flèches | Stick gauche | Stick gauche |
| Viser | Souris | Stick droit, sinon visée assistée | Stick droit, sinon visée assistée |
| Attaque | Clic gauche ou J | Y | X |
| Spécial | Clic droit ou K | X | Y |
| Esquive | Espace ou Maj | B | A |
| Vase de Heka | A ou L | A | B |
| Colère divine | R | L | LB |
| Interagir | E | R | RB |
| Voir ses faveurs | Tab | − | Select |

## Le jeu

- **La balance.** Isis, Thot et Horus tirent vers Maât (protection). Sekhmet, Seth et Sobek tirent vers Isfet (puissance et danger). L'équilibre exact donne un peu de tout.
- **54 bénédictions**, dont 6 pactes entre dieux opposés, et 16 marteaux de Ptah qui transforment les armes.
- **4 armes :** khépesh, arc de Neith, sceptre Ouas, griffes de Bastet.
- **3 régions, 11 monstres, 3 gardiens :** Ammout, Sokar, Apophis.
- **Un refuge** où les dieux parlent, vendent, et acceptent des lotus.
- **Le Pacte des Nuits**, une difficulté croissante, après la première victoire.
- Dans les options, la *Protection d'Isis* réduit les dégâts subis de 60 %.

Images, modèles, musique et sons sont entièrement générés par le code.

## Développer

| Fichier | Rôle |
| --- | --- |
| `src/main.js` | Boucle, refuge, enchaînement des heures, récompenses |
| `src/hero.js`, `src/combat.js` | Armes, esquive, dégâts, projectiles, effets divins |
| `src/enemies.js`, `src/bosses.js` | Bestiaire, vagues, gardiens |
| `src/boons.js` | Dieux, bénédictions, améliorations, équilibrage |
| `src/world.js`, `src/models.js`, `src/gfx.js`, `src/fx.js` | Salles, personnages, rendu, effets |
| `src/story.js`, `src/portraits.js`, `src/ui.js`, `src/audio.js` | Dialogues, portraits, interface, son |

`npm run build` régénère `dist/douat.html` (après `npm install`). `npm test` fait jouer une nuit à un robot et signale toute erreur ; il lui faut Playwright. Exemple : `node tools/test.mjs bow 2 1 1` pour deux nuits à l'arc, invincible.

Licences : three.js (MIT, `vendor/three/LICENSE`), polices sous SIL OFL 1.1 (`assets/fonts/LICENCE.txt`).
