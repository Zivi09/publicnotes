# Running the backend (PocketBase)

The app talks to a PocketBase instance. Run it locally for development or use a hosted URL in production.

## 1. Install PocketBase

**Option A – Direct download (simplest)**

1. Go to [pocketbase.io/docs](https://pocketbase.io/docs/) and download the build for your OS.
2. Unzip and put the `pocketbase` executable somewhere (e.g. a `backend` folder in the project or your PATH).

**Option B – With Docker**

```bash
docker run -d --name pocketbase -p 8090:8090 ghcr.io/muchobien/pocketbase:latest
```

## 2. Run PocketBase

From the folder that contains the `pocketbase` binary:

```bash
./pocketbase serve
```

- Backend: **http://127.0.0.1:8090**
- Admin UI: **http://127.0.0.1:8090/_/**

On first run, create an admin account in the Admin UI.

## 3. Create collections

In the Admin UI, create the collections and fields described in the project root file **`pocketbase_schema.md`**.

- Set the **users** collection as the **Auth** collection.
- Add all fields listed for each collection (users, couples, notes, todos, memos, shoppingItems, wishlistItems, uploads).

## 4. Set the URL in the app (env, not in code)

So the URL is not committed and can differ per environment:

1. Copy the example env file:
   ```bash
   cp .env.example .env
   ```
2. Edit **`.env`** and set your backend URL:
   ```env
   EXPO_PUBLIC_POCKETBASE_URL=http://127.0.0.1:8090
   ```
   For a hosted backend (e.g. Fly.io), use that URL:
   ```env
   EXPO_PUBLIC_POCKETBASE_URL=https://your-app.fly.dev
   ```
3. **Do not commit `.env`** — it is listed in `.gitignore`. Only `.env.example` (without real URLs) should be committed.

The app reads the URL from `EXPO_PUBLIC_POCKETBASE_URL` in `src/config/constants.ts`. No need to put the URL in source code.

## 5. Start the app

With PocketBase running and `.env` set:

```bash
npx expo start
```

The app will use the URL from `.env`. If the variable is missing, it falls back to `http://127.0.0.1:8090`.

## Production (e.g. Fly.io)

1. Install [Fly CLI](https://fly.io/docs/hands-on/install-flyctl/).
2. In the project root (see `fly.toml`): `fly launch` then `fly deploy`.
3. Set `EXPO_PUBLIC_POCKETBASE_URL` in your CI/build env or in EAS secrets to your Fly app URL (e.g. `https://couples-pb.fly.dev`).
