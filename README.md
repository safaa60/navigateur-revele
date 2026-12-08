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

## Mettre en ligne sur GitHub Pages (5 minutes, gratuit)

1. Sur GitHub, clique sur **New repository**. Nom conseillé : `navigateur-revele`. Coche **Public**, puis **Create repository**.
2. Clique sur **uploading an existing file**, glisse **le contenu** de ce dossier (pas le dossier lui-même : `index.html` doit être à la racine), puis **Commit changes**.
   Le fichier `.nojekyll` est caché sur certains systèmes : il n'est pas indispensable.
3. Va dans **Settings → Pages**. Sous *Build and deployment*, choisis **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
4. Attends une à deux minutes : ton site est en ligne sur `https://safaa60.github.io/navigateur-revele/`.

En ligne de commande, si tu préfères :

```bash
cd navigateur-revele
git init && git add . && git commit -m "Premier déploiement"
git branch -M main
git remote add origin https://github.com/safaa60/navigateur-revele.git
git push -u origin main
```

## Avant de partager le lien

1. **`config.js`** : tes liens Gumroad (pack pentest et fiche gratuite) et l'adresse du site sont déjà remplis. Modifie-les ici si tu changes de produit.
2. Le bas de la page met en avant tes deux produits 0xSheets : la fiche gratuite pour attirer, le pack à 9 € comme offre principale.
3. Teste ton lien avec le [Post Inspector de LinkedIn](https://www.linkedin.com/post-inspector/) pour voir l'aperçu.

## Comment le score est calculé

Chaque signal reçoit une estimation de rareté en bits, inspirée des études publiques (EFF Panopticlick, AmIUnique). La somme est réduite de 38 % parce que les signaux se recoupent (une carte graphique et une empreinte canvas disent en partie la même chose). 33 bits suffisent en théorie à distinguer chaque humain sur Terre : le score sur 100 est le rapport entre tes bits et ces 33 bits. C'est une estimation pédagogique, pas une mesure statistique sur une vraie population.

L'identifiant affiché est un SHA-256 des signaux stables. Il reste le même en navigation privée, ce qui fait une très bonne démo.

## Licence

MIT. Fais-en ce que tu veux.
