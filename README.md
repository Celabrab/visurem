# REM Visuels

Page qui pose un texte sur une image selon la charte de REM, 98.4 FM : bandeau bleu, ligne or, pastille de signature.

Tout se fait sur l'appareil : l'image n'est envoyée nulle part. Couleurs, signature, formats et modèles se changent en haut de `visuels.js`.

## Signature mail

`signature.html` crée une signature mail en PNG à fond transparent : photo dans un rond, nom, fonction, coordonnées, logo. Aucune photo ni coordonnée n'est gardée dans ce dépôt.

Le décor de la photo est retiré sur l'appareil par `detourage.js`. MediaPipe essaie d'envoyer des statistiques à Google : la règle « Content-Security-Policy » en haut de `signature.html` l'en empêche. Ne pas la retirer.

Après chaque changement d'un fichier `.js` ou `.css`, augmenter le numéro `?v=` dans `index.html` et `signature.html` : sinon les navigateurs gardent l'ancien fichier en mémoire.
