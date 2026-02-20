# Memo & Task Sharing App (Multi-User) 💕

A cross-platform (iOS & Android) collaborative app for shared notes, to-dos, memos, shopping lists, and image collections with real-time multi-user sync. Supports "Spaces" for families, couples, and friends.

## Tech Stack

- **Frontend**: React Native (Expo), TypeScript, React Navigation, Zustand
- **Backend**: PocketBase (self-hosted or automated)
- **Sharing**: Real-time sync via PocketBase SDK subscriptions

## Setup

### 1. Install dependencies

```bash
cd couples-app
npm install
```

### 2. PocketBase backend

**Option A – Automated (Recommended)**

1. [Download PocketBase](https://pocketbase.io/docs/) and run it: `./pocketbase serve`.
2. Open `http://127.0.0.1:8090/_/` and create your initial **Admin** account.
3. Run the automatic initializer script:
   ```bash
   node scripts/setup_pocketbase.mjs <admin_email> <admin_password>
   ```
   *This will automatically create all collections, fields, and API rules.*

**Option B – Manual**
1. Open `http://127.0.0.1:8090/_/` and follow the schema in `pocketbase_schema.md`.

**Option B – Fly.io**

1. Install [Fly CLI](https://fly.io/docs/hands-on/install-flyctl/).
2. Run `fly launch` in the project root (use the included `fly.toml` as reference).
3. Deploy: `fly deploy`.
4. Set `EXPO_PUBLIC_POCKETBASE_URL` to your Fly app URL (e.g. `https://couples-pb.fly.dev`).

### 3. Set backend URL in env (do not commit)

The backend URL is read from an env variable so it stays out of source control:

```bash
cp .env.example .env
```

Edit `.env` and set your PocketBase URL:

```env
EXPO_PUBLIC_POCKETBASE_URL=http://127.0.0.1:8090
```

`.env` is in `.gitignore`; only `.env.example` is committed. See **docs/BACKEND.md** for full backend setup and how to run PocketBase.

### 4. Run the app

```bash
npx expo start
```

Then press `a` for Android or `i` for iOS (or scan QR with Expo Go).

## Features

- **Auth**: Sign up, login, and robust **Spaces** management (create or join shared spaces).
- **Home**: Real-time context switching between **Personal** and various collaborative **Spaces**.
- **Notes**: Shared notes with categories, search, find, and **item-level collaboration** via email.
- **To-Dos**: Shared tasks with due date, priority, and multi-user tracking.
- **Memos**: Short messages, reactions, and real-time chat-like feed.
- **Shopping & Wishlist**: Shopping list management and a dedicated **Wishlist Detail** screen for tracking prices and links.
- **Gallery**: Photo sharing with compression and categorization.
- **Settings**: Space membership management, profile, and theme toggle.

## Project structure

```
src/
  config/     # constants, PocketBase URL
  theme/       # colors, ThemeProvider
  lib/         # PocketBase client
  stores/      # Zustand (auth, notes, todos, memos, shopping, wishlist, uploads)
  components/  # Card, Button, Input, Avatar, FAB, etc.
  screens/     # Splash, Login, Pairing, Home, Notes, ToDo, Memos, Shopping, Gallery, Settings
  navigation/  # Root navigator, tabs, stacks
  types/       # TypeScript types
```

## Building for production

- **Android**: `eas build --platform android --profile preview` (with EAS configured)
- **iOS**: `eas build --platform ios --profile preview`

## License

MIT
