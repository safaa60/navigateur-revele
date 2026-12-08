# Ce que ton navigateur révèle de toi

Une page unique, style terminal, qui scanne en direct l'empreinte du navigateur du visiteur (canvas, WebGL, audio, polices, écran, matériel, fuite d'IP WebRTC…), calcule un score de traçabilité et génère une carte de score à partager.

- 100 % statique : HTML, CSS et JavaScript, aucune dépendance, aucun backend.
- Tout est calculé dans le navigateur. Rien n'est envoyé ni stocké. Seule exception : le test WebRTC interroge le serveur STUN public de Google pour voir quelle IP le navigateur dévoile.
- Français et anglais (bouton FR/EN, ou `#en` à la fin de l'URL).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page |
| `config.js` | **Le seul fichier à modifier** : tes liens Gumroad, l'URL du site |
| `assets/app.js` | Les 18 signaux, le score, la carte PNG |
| `assets/i18n.js` | Tous les textes FR et EN |
| `assets/style.css` | Le design |
| `og-image.png` | L'aperçu affiché quand le lien est partagé (LinkedIn, X, Discord) |



## Comment le score est calculé

Chaque signal reçoit une estimation de rareté en bits, inspirée des études publiques (EFF Panopticlick, AmIUnique). La somme est réduite de 38 % parce que les signaux se recoupent (une carte graphique et une empreinte canvas disent en partie la même chose). 33 bits suffisent en théorie à distinguer chaque humain sur Terre : le score sur 100 est le rapport entre tes bits et ces 33 bits. C'est une estimation pédagogique, pas une mesure statistique sur une vraie population.

L'identifiant affiché est un SHA-256 des signaux stables. Il reste le même en navigation privée, ce qui fait une très bonne démo.

## Licence

MIT. Fais-en ce que tu veux.
