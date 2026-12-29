# 🎬 Media Bingo

A shared, live-syncing bingo board of media tropes for you and your friends.
Watch something, spot a trope, tick the square with your name and what you
watched — everyone sees updates instantly.

## Features

- 5x5 board with an always-ticked free centre square
- Click a square to tick it off with your name + what you watched
- Any square's text is editable by anyone (click a square → "Edit square text"),
  so the group can add or change tropes — including the free square and the
  final placeholder square — at any time
- Bingo lines (rows, columns, diagonals) light up green when completed
- Full history of who ticked what, newest first
- Real-time sync for the whole group via Firebase Firestore

## Setup

### 1. Create a free Firebase project

1. Go to https://console.firebase.google.com and click **Add project**
   (a Google account is all you need; the free Spark plan is enough).
2. Name it (e.g. `media-bingo`) and continue. Google Analytics is optional.
3. In the left menu go to **Build → Firestore Database** → **Create database**.
4. Choose a location, start in **production mode**, and once created open the
   **Rules** tab and replace the contents with:

   ```
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       match /squares/{square} {
         allow read, write: if true;
       }
     }
   }
   ```

   Click **Publish**. (These rules are open on purpose: this is a casual,
   shared game board with no accounts. Anyone with the link can read and
   tick squares.)

5. Go to **Project Overview** → the **</>** (Web) icon → register a web app
   (no hosting needed) → Firebase shows you a `firebaseConfig` object.
6. Copy those values into `firebase-config.js` in this folder, replacing the
   `PASTE_YOUR_...` placeholders.

### 2. Put it online (GitHub Pages)

1. Push this folder's contents to a GitHub repository.
2. In the repo: **Settings → Pages → Source: Deploy from a branch** →
   pick `main` and `/ (root)` → Save.
3. After a minute, the site is live at
   `https://<your-username>.github.io/<repo-name>/`.
4. Share that link with your friends. That's it — no build step, no server.

## Notes

- `firebase-config.js` is public when hosted — that is normal and safe for
  client-side Firebase apps; the Firestore rules are what protect your data.
- Until Firebase is configured, the board runs in local-only mode so you can
  preview it (ticks are saved in that browser only).
- To change the default tropes, edit the `DEFAULT_TEXTS` list at the top of
  `app.js`. In-game edits made through the UI override these defaults and are
  stored in Firebase.
