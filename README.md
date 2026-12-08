# Ce que ton navigateur révèle de toi

Une page unique, style terminal, qui scanne en direct l'empreinte du navigateur du visiteur (canvas, WebGL, audio, polices, écran, matériel, fuite d'IP WebRTC…), calcule un score de traçabilité et génère une carte de score à partager.

- 100 % statique : HTML, CSS et JavaScript, aucune dépendance, aucun backend.
- Tout est calculé dans le navigateur. Rien n'est envoyé ni stocké. Seule exception : le test WebRTC interroge le serveur STUN public de Google pour voir quelle IP le navigateur dévoile.
- Français et anglais (bouton FR/EN, ou `#en` à la fin de l'URL).

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | La page |
| `config.js` | **Le seul fichier à modifier** : tes liens affiliés, ta boutique, l'URL du site |
| `assets/app.js` | Les 18 signaux, le score, la carte PNG |
| `assets/i18n.js` | Tous les textes FR et EN |
| `assets/style.css` | Le design |
| `og-image.png` | L'aperçu affiché quand le lien est partagé (LinkedIn, X, Discord) |

## Mettre en ligne sur GitHub Pages (5 minutes, gratuit)

1. Sur GitHub, clique sur **New repository**. Nom conseillé : `navigateur-revele`. Coche **Public**, puis **Create repository**.
2. Clique sur **uploading an existing file**, glisse **le contenu** de ce dossier (pas le dossier lui-même : `index.html` doit être à la racine), puis **Commit changes**.
   Le fichier `.nojekyll` est caché sur certains systèmes : il n'est pas indispensable.
3. Va dans **Settings → Pages**. Sous *Build and deployment*, choisis **Deploy from a branch**, branche **main**, dossier **/ (root)**, puis **Save**.
4. Attends une à deux minutes : ton site est en ligne sur `https://TON-PSEUDO.github.io/navigateur-revele/`.

En ligne de commande, si tu préfères :

```bash
cd navigateur-revele
git init && git add . && git commit -m "Premier déploiement"
git branch -M main
git remote add origin https://github.com/TON-PSEUDO/navigateur-revele.git
git push -u origin main
```

## Avant de partager le lien

1. **`config.js`** : remplace `siteUrl`, `sourceUrl`, `authorUrl` par tes vraies adresses. Vérifie que les liens Gumroad ouvrent bien tes produits (sinon remplace-les par l'URL de ta boutique, par exemple `https://TON-PSEUDO.gumroad.com/l/dauesd`).
2. **Liens affiliés** : mets tes liens dans `affiliates.vpn` et `affiliates.passwords`. Un `url` vide (`""`) masque la carte, donc rien de cassé ne s'affiche si tu n'as pas encore de lien.
   Pistes de programmes à comparer (conditions et commissions à vérifier sur leurs sites) : Proton (VPN et Pass), NordVPN et NordPass, Surfshark, 1Password. Tu peux aussi passer par une plateforme comme Awin ou Impact, qui regroupe beaucoup de marques.
3. **`index.html`** : dans la balise `og:image`, remplace `TON-PSEUDO` par ton pseudo GitHub, sinon l'aperçu ne s'affichera pas sur LinkedIn.
4. Teste ton lien avec le [Post Inspector de LinkedIn](https://www.linkedin.com/post-inspector/) pour voir l'aperçu.

La mention « liens affiliés » est déjà en bas de la section des offres : en France, elle est obligatoire. Garde-la.

## Comment le score est calculé

Chaque signal reçoit une estimation de rareté en bits, inspirée des études publiques (EFF Panopticlick, AmIUnique). La somme est réduite de 38 % parce que les signaux se recoupent (une carte graphique et une empreinte canvas disent en partie la même chose). 33 bits suffisent en théorie à distinguer chaque humain sur Terre : le score sur 100 est le rapport entre tes bits et ces 33 bits. C'est une estimation pédagogique, pas une mesure statistique sur une vraie population.

L'identifiant affiché est un SHA-256 des signaux stables. Il reste le même en navigation privée, ce qui fait une très bonne démo.

## Licence

MIT. Fais-en ce que tu veux.
