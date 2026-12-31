# REM Visuels

Page qui pose un texte sur une image selon la charte de REM, 98.4 FM : bandeau bleu, ligne or, pastille de signature.

Tout se fait sur l'appareil : l'image n'est envoyée nulle part. Couleurs, signature, formats et modèles se changent en haut de `visuels.js`.

## Signature mail

`signature.html` crée une signature mail en PNG à fond transparent : photo dans un rond, nom, fonction, coordonnées, logo. Aucune photo ni coordonnée n'est gardée dans ce dépôt.

Le décor de la photo est retiré sur l'appareil par `detourage.js`, avec le modèle MODNet du dossier `detourage`. La règle « Content-Security-Policy » en haut de `signature.html` empêche tout envoi vers un autre site.

Après chaque changement d'un fichier `.js` ou `.css`, augmenter le numéro `?v=` dans `index.html` et `signature.html` : sinon les navigateurs gardent l'ancien fichier en mémoire.

## Icône d'écran d'accueil

`apple-touch-icon.png` sert à l'iPhone, `icone-192.png` et `icone-512.png` à Android et à l'onglet du navigateur. L'icône reprend le gabarit des visuels, sans le logo de REM.
