# TogetherSpace — Multi-Space Notes, Memos, Reminders & Gallery

A cross-platform (iOS, Android & Web) **offline-first** collaborative app where you have your own **Personal Space** (works immediately without login) and can create or join **Shared Spaces** (Family, Friends, Work/Office, Couple, etc.) backed by **Supabase** real-time sync.

## Features

- **Offline-First & No Forced Login**: Start immediately in Personal Mode. Notes, reminders, memos, shopping items, wishlists, and photos save locally and sync automatically to Supabase when signed in and online.
- **Multi-Space Collaboration (Teams-style)**: Switch effortlessly between your **Personal Space** and multiple **Shared Spaces** (`Family`, `Friends`, `Work`, `Couple`, `Other`) using 6-digit invite codes.
- **Thumb-Reachable Safari-Style Navigation**: Bottom dock with navigation tabs, active space switcher, universal search sheet, and quick-add controls within easy thumb reach.
- **Notes**: Long-form notes with pinning, categories, emoji tags, and search.
- **Reminders & Tasks**: To-dos with priority levels, due dates/times, and local offline reminder notifications via `expo-notifications`.
- **Quick Memos**: Real-time chat-style memo stream with emoji reactions.
- **Memories Gallery**: Photo sharing with image compression, categories, full-screen detail viewer, and favorites.
- **Shopping & Wishlist**: Accessible from Space Tools / More with quantity tracking and product link auto-fill.

## Tech Stack

- **Frontend**: React Native (Expo SDK 54), TypeScript, React Navigation, Zustand
- **Backend**: Supabase (Auth, PostgreSQL + RLS, Storage, Realtime)
- **Offline Persistence**: AsyncStorage cache + offline mutation queue + local notification scheduling

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Configure `.env` from `.env.example` with your Supabase project URL and anon key.
3. Run `supabase_schema.sql` in your Supabase SQL Editor.
4. Start the app:
   ```bash
   npx expo start
   ```
