# Relier l'iPhone du parent et celui de l'enfant (Supabase)

Supabase garde, pour chaque famille, le temps d'écran du jour, les tâches, les réglages et la dernière
position (si le parent l'a activée). Aucun e-mail, aucun nom de famille : chaque iPhone a un compte anonyme.

## À faire une seule fois (10 minutes, depuis le navigateur du PC)

1. Va sur **supabase.com** › **Start your project** et crée un compte (gratuit).
2. **New project** :
   - Name : `temps-gagne`
   - Database Password : clique sur **Generate a password** (tu n'en auras pas besoin ensuite)
   - Region : **Europe (Paris)**, ou une autre région en Europe
   - puis **Create new project** et attends 1 à 2 minutes.
3. Menu de gauche › **SQL Editor** › **New query**. Colle tout le contenu du fichier `installation.sql`
   (ce dossier), puis clique sur **Run**. Le message « Success. No rows returned » veut dire que c'est bon.
4. Menu de gauche › **Authentication** › **Sign In / Providers** (ou **Settings**) : active
   **Allow anonymous sign-ins**, puis **Save**.
5. Menu de gauche › **Project Settings** › **API** (ou **Data API** / **API Keys**). Recopie et envoie à Claude :
   - **Project URL** (elle ressemble à `https://abcdefgh.supabase.co`)
   - la clé publique : **anon public** (longue, commence par `eyJ`) ou **publishable** (commence par `sb_publishable_`).

   ⚠️ N'envoie **jamais** la clé `service_role` ni `secret` : elle donne tous les droits.

Claude les met dans `src/etat/synchro/config.ts` et te donne un nouveau lien Snack.

## Ensuite, dans l'app

- **iPhone du parent** : « Je suis le parent » › **Créer ma famille** › onglet **Ajouter** › **Obtenir un code**.
- **iPhone de l'enfant** : onglet **Moi** › **Espace parent** (code parent) › **Réglages** › **Liaison avec ton iPhone** :
  tape le code.
- L'enfant apparaît dans l'onglet **Enfants** du parent : temps du jour, roue du temps (+ / − 15 min), blocage,
  tâches à valider, réglages, position.
- Un **autre parent** : onglet **Ajouter** › **Obtenir un code pour un autre parent**, puis sur son iPhone
  « Un autre parent m'a donné un code ».

## Limites du mode démo (Expo Go)

L'iPhone de l'enfant n'échange avec le serveur que lorsque Temps Gagné est **ouvert** (toutes les 15 secondes).
Les demandes du parent attendent jusque-là (« 2 demandes en attente »). L'envoi app fermée demande le
development build.
