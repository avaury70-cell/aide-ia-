# KARSÉO Studio

Outil privé : importer des photos de voitures prises en extérieur et les intégrer de façon réaliste dans le showroom officiel KARSÉO (détourage, cache-plaques, ombres, reflet, exports HD 3:2, 4:3, 1:1, 9:16).
La voiture n'est jamais redessinée : seuls ses pixels réels sont déplacés dans le décor photographié.

## Lancer
```
npm install
npm start            # http://localhost:3000
```
Au premier lancement, /connexion crée le compte propriétaire.

## Showroom sur mesure (IA)
Pour chaque photo, un showroom KARSÉO est créé autour de la voiture, sous le même angle et la même lumière.
La voiture de l'image générée n'est jamais gardée : la vraie voiture (pixels d'origine + cache-plaques) est recalée
exactement sur elle puis recollée par-dessus.

Sans clé API (abonnement ChatGPT) : dans « Finaliser la photo » → Showroom sur mesure :
1. télécharger « la photo préparée » (cache-plaques déjà posés) et « le showroom de référence » ;
2. dans ChatGPT, joindre les 2 images et coller le texte (bouton « Copier le texte ») ;
3. « Importer l'image » obtenue. Paysage = 3:2, 4:3, 1:1 ; Portrait = 9:16 (demande séparée).

Avec une clé API, le décor est créé automatiquement :
- `OPENAI_API_KEY=` (+ `OPENAI_IMAGE_MODEL=gpt-image-1`) — clé créée sur platform.openai.com, facturée à part de ChatGPT ;
- ou `GEMINI_API_KEY=` (+ `GEMINI_IMAGE_MODEL=gemini-2.5-flash-image`).

## Options (.env)
- `PORT=3000`
- `SEGMENT_PROVIDER=local` (par défaut, hors ligne) ou `removebg` / `photoroom`
- `REMOVEBG_API_KEY=`, `PHOTOROOM_API_KEY=`
- `PLATE_RECOGNIZER_API_KEY=` : pose automatique des cache-plaques (sinon placement manuel)

Le fond officiel est `assets/showroom/face.png` ; il peut être remplacé dans Réglages → Showroom.
Les originaux sont conservés intacts dans `storage/originals`.
