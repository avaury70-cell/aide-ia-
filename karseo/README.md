# KARSÉO Studio

Outil privé : importer des photos de voitures prises en extérieur et les intégrer de façon réaliste dans le showroom officiel KARSÉO (détourage, cache-plaques, ombres, reflet, exports HD 3:2, 4:3, 1:1, 9:16).
La voiture n'est jamais redessinée : seuls ses pixels réels sont déplacés dans le décor photographié.

## Lancer
```
npm install
npm start            # http://localhost:3000
```
Au premier lancement, /connexion crée le compte propriétaire.

## Options (.env)
- `PORT=3000`
- `SEGMENT_PROVIDER=local` (par défaut, hors ligne) ou `removebg` / `photoroom`
- `REMOVEBG_API_KEY=`, `PHOTOROOM_API_KEY=`
- `PLATE_RECOGNIZER_API_KEY=` : pose automatique des cache-plaques (sinon placement manuel)

Le fond officiel est `assets/showroom/face.png` ; il peut être remplacé dans Réglages → Showroom.
Les originaux sont conservés intacts dans `storage/originals`.
