# Running the backend (Supabase)

TogetherSpace uses **Supabase** for optional cloud authentication, shared spaces, PostgreSQL storage, file uploads, and real-time sync. The app also runs **fully offline in Personal/Guest Mode** without signing in.

## 1. Create a Supabase Project

1. Create a project at [supabase.com](https://supabase.com).
2. In the **SQL Editor**, run the full contents of `supabase_schema.sql` from the repository root. This sets up:
   - Tables (`users`, `spaces`, `space_members`, `notes`, `todos`, `memos`, `shopping_items`, `wishlist_items`, `uploads`)
   - Row Level Security (RLS) policies and the `join_space_by_code` RPC
   - Storage buckets (`uploads`, `shopping`, `wishlist`, `avatars`) and storage policies
   - Realtime publication for live multi-user sync

## 2. Configure Environment Variables

Copy `.env.example` to `.env` and fill in your project URL and anon/publishable key:

```env
EXPO_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-or-publishable-key
```

## 3. Start the App

```bash
npm install
npx expo start
```
