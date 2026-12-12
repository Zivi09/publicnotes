-- TogetherSpace Supabase Schema (Idempotent & Multi-Space Ready)
-- Run this in your Supabase SQL Editor.

-- 1. Users Profile Table (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.users (
  id UUID REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  space_id UUID, -- Current active space (NULL = Personal Space)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Spaces Table (Couple, Family, Friends, Work/Office, Other)
CREATE TABLE IF NOT EXISTS public.spaces (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  owner_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  type TEXT DEFAULT 'Other' CHECK (type IN ('Couple', 'Family', 'Friends', 'Work', 'Other')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Link users to spaces (Many-to-Many)
CREATE TABLE IF NOT EXISTS public.space_members (
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  role TEXT DEFAULT 'member',
  joined_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (space_id, user_id)
);

-- Active space foreign key (safe if already added)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'fk_user_active_space'
  ) THEN
    ALTER TABLE public.users
      ADD CONSTRAINT fk_user_active_space
      FOREIGN KEY (space_id) REFERENCES public.spaces(id) ON DELETE SET NULL;
  END IF;
END $$;

-- 3. Content Tables
CREATE TABLE IF NOT EXISTS public.notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL DEFAULT '',
  category TEXT DEFAULT 'Personal',
  emoji TEXT,
  is_pinned BOOLEAN DEFAULT FALSE,
  last_edited_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT FALSE,
  due_date TEXT,
  due_time TEXT,
  reminder_time TEXT,
  priority TEXT DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
  category TEXT,
  assigned_to UUID[],
  completed_by UUID REFERENCES public.users(id) ON DELETE SET NULL,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.memos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  reactions JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.shopping_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  unit TEXT DEFAULT 'pcs',
  checked BOOLEAN DEFAULT FALSE,
  category TEXT DEFAULT 'Other',
  notes TEXT,
  image_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.wishlist_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  image_url TEXT,
  price DECIMAL,
  url TEXT,
  description TEXT,
  category TEXT DEFAULT 'Other',
  favorited BOOLEAN DEFAULT FALSE,
  purchased BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.uploads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  author_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  image_url TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT DEFAULT 'Other',
  favorited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Additive migrations for existing installations
ALTER TABLE public.notes ADD COLUMN IF NOT EXISTS emoji TEXT;
ALTER TABLE public.todos ADD COLUMN IF NOT EXISTS reminder_time TEXT;
ALTER TABLE public.shopping_items ADD COLUMN IF NOT EXISTS unit TEXT DEFAULT 'pcs';
ALTER TABLE public.shopping_items ADD COLUMN IF NOT EXISTS image_url TEXT;
ALTER TABLE public.wishlist_items ADD COLUMN IF NOT EXISTS purchased BOOLEAN DEFAULT FALSE;
ALTER TABLE public.uploads ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();
ALTER TABLE public.space_members ADD COLUMN IF NOT EXISTS role TEXT DEFAULT 'member';
ALTER TABLE public.space_members ADD COLUMN IF NOT EXISTS joined_at TIMESTAMPTZ DEFAULT NOW();

-- Relax uploads category constraint if an older stricter constraint exists
ALTER TABLE public.uploads DROP CONSTRAINT IF EXISTS uploads_category_check;

-- 4. Helper Functions (SECURITY DEFINER)
CREATE OR REPLACE FUNCTION public.is_space_member(test_space_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.space_members
    WHERE space_id = test_space_id AND user_id = auth.uid()
  ) OR EXISTS (
    SELECT 1 FROM public.spaces
    WHERE id = test_space_id AND owner_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.shares_space_with(target_user_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1
    FROM public.space_members sm1
    JOIN public.space_members sm2 ON sm1.space_id = sm2.space_id
    WHERE sm1.user_id = auth.uid() AND sm2.user_id = target_user_id
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Allow joining any space by valid 6-digit invite code
CREATE OR REPLACE FUNCTION public.join_space_by_code(code TEXT)
RETURNS public.spaces AS $$
DECLARE
  target_space public.spaces;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Authentication required';
  END IF;

  SELECT * INTO target_space
  FROM public.spaces
  WHERE invite_code = TRIM(code)
  LIMIT 1;

  IF target_space.id IS NULL THEN
    RAISE EXCEPTION 'Invalid or expired invite code';
  END IF;

  INSERT INTO public.space_members (space_id, user_id)
  VALUES (target_space.id, auth.uid())
  ON CONFLICT (space_id, user_id) DO NOTHING;

  UPDATE public.users
  SET space_id = target_space.id
  WHERE id = auth.uid();

  RETURN target_space;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 5. Enable Row Level Security (RLS)
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.space_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;

-- Drop and recreate policies cleanly so script is re-runnable
DROP POLICY IF EXISTS "Users can view their own profile and their space mates" ON public.users;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.users;
CREATE POLICY "Users can view their own profile and their space mates"
  ON public.users FOR SELECT USING (id = auth.uid() OR public.shares_space_with(id));
CREATE POLICY "Users can insert their own profile"
  ON public.users FOR INSERT WITH CHECK (auth.uid() = id);
CREATE POLICY "Users can update their own profile"
  ON public.users FOR UPDATE USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can view spaces they are members of" ON public.spaces;
DROP POLICY IF EXISTS "Users can create spaces" ON public.spaces;
DROP POLICY IF EXISTS "Owners can update spaces" ON public.spaces;
DROP POLICY IF EXISTS "Owners can delete spaces" ON public.spaces;
CREATE POLICY "Users can view spaces they are members of"
  ON public.spaces FOR SELECT USING (owner_id = auth.uid() OR public.is_space_member(id));
CREATE POLICY "Users can create spaces"
  ON public.spaces FOR INSERT WITH CHECK (owner_id = auth.uid());
CREATE POLICY "Owners can update spaces"
  ON public.spaces FOR UPDATE USING (owner_id = auth.uid());
CREATE POLICY "Owners can delete spaces"
  ON public.spaces FOR DELETE USING (owner_id = auth.uid());

DROP POLICY IF EXISTS "Members can view space members" ON public.space_members;
DROP POLICY IF EXISTS "Owners can add members" ON public.space_members;
DROP POLICY IF EXISTS "Users can join or owners add members" ON public.space_members;
DROP POLICY IF EXISTS "Users can leave or owners remove members" ON public.space_members;
CREATE POLICY "Members can view space members"
  ON public.space_members FOR SELECT USING (public.is_space_member(space_id));
CREATE POLICY "Users can join or owners add members"
  ON public.space_members FOR INSERT WITH CHECK (
    user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.spaces WHERE id = space_id AND owner_id = auth.uid())
  );
CREATE POLICY "Users can leave or owners remove members"
  ON public.space_members FOR DELETE USING (
    user_id = auth.uid() OR EXISTS (SELECT 1 FROM public.spaces WHERE id = space_id AND owner_id = auth.uid())
  );

-- NOTES
DROP POLICY IF EXISTS "Notes View Policy" ON public.notes;
DROP POLICY IF EXISTS "Notes Insert Policy" ON public.notes;
DROP POLICY IF EXISTS "Notes Update Policy" ON public.notes;
DROP POLICY IF EXISTS "Notes Delete Policy" ON public.notes;
CREATE POLICY "Notes View Policy" ON public.notes FOR SELECT USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Notes Insert Policy" ON public.notes FOR INSERT WITH CHECK (
  auth.uid() = author_id AND (space_id IS NULL OR public.is_space_member(space_id))
);
CREATE POLICY "Notes Update Policy" ON public.notes FOR UPDATE USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Notes Delete Policy" ON public.notes FOR DELETE USING (
  author_id = auth.uid() OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);

-- TODOS
DROP POLICY IF EXISTS "Todos View Policy" ON public.todos;
DROP POLICY IF EXISTS "Todos Insert Policy" ON public.todos;
DROP POLICY IF EXISTS "Todos Update Policy" ON public.todos;
DROP POLICY IF EXISTS "Todos Delete Policy" ON public.todos;
CREATE POLICY "Todos View Policy" ON public.todos FOR SELECT USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Todos Insert Policy" ON public.todos FOR INSERT WITH CHECK (
  auth.uid() = author_id AND (space_id IS NULL OR public.is_space_member(space_id))
);
CREATE POLICY "Todos Update Policy" ON public.todos FOR UPDATE USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Todos Delete Policy" ON public.todos FOR DELETE USING (
  author_id = auth.uid() OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);

-- MEMOS
DROP POLICY IF EXISTS "Memos View Policy" ON public.memos;
DROP POLICY IF EXISTS "Memos Insert Policy" ON public.memos;
DROP POLICY IF EXISTS "Memos Update Policy" ON public.memos;
DROP POLICY IF EXISTS "Memos Delete Policy" ON public.memos;
CREATE POLICY "Memos View Policy" ON public.memos FOR SELECT USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Memos Insert Policy" ON public.memos FOR INSERT WITH CHECK (
  auth.uid() = author_id AND (space_id IS NULL OR public.is_space_member(space_id))
);
CREATE POLICY "Memos Update Policy" ON public.memos FOR UPDATE USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Memos Delete Policy" ON public.memos FOR DELETE USING (
  author_id = auth.uid() OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);

-- SHOPPING ITEMS
DROP POLICY IF EXISTS "Shopping View Policy" ON public.shopping_items;
DROP POLICY IF EXISTS "Shopping Insert Policy" ON public.shopping_items;
DROP POLICY IF EXISTS "Shopping Update Policy" ON public.shopping_items;
DROP POLICY IF EXISTS "Shopping Delete Policy" ON public.shopping_items;
CREATE POLICY "Shopping View Policy" ON public.shopping_items FOR SELECT USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Shopping Insert Policy" ON public.shopping_items FOR INSERT WITH CHECK (
  auth.uid() = author_id AND (space_id IS NULL OR public.is_space_member(space_id))
);
CREATE POLICY "Shopping Update Policy" ON public.shopping_items FOR UPDATE USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Shopping Delete Policy" ON public.shopping_items FOR DELETE USING (
  author_id = auth.uid() OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);

-- WISHLIST ITEMS
DROP POLICY IF EXISTS "Wishlist View Policy" ON public.wishlist_items;
DROP POLICY IF EXISTS "Wishlist Insert Policy" ON public.wishlist_items;
DROP POLICY IF EXISTS "Wishlist Update Policy" ON public.wishlist_items;
DROP POLICY IF EXISTS "Wishlist Delete Policy" ON public.wishlist_items;
CREATE POLICY "Wishlist View Policy" ON public.wishlist_items FOR SELECT USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Wishlist Insert Policy" ON public.wishlist_items FOR INSERT WITH CHECK (
  auth.uid() = author_id AND (space_id IS NULL OR public.is_space_member(space_id))
);
CREATE POLICY "Wishlist Update Policy" ON public.wishlist_items FOR UPDATE USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Wishlist Delete Policy" ON public.wishlist_items FOR DELETE USING (
  author_id = auth.uid() OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);

-- UPLOADS
DROP POLICY IF EXISTS "Uploads View Policy" ON public.uploads;
DROP POLICY IF EXISTS "Uploads Insert Policy" ON public.uploads;
DROP POLICY IF EXISTS "Uploads Update Policy" ON public.uploads;
DROP POLICY IF EXISTS "Uploads Delete Policy" ON public.uploads;
CREATE POLICY "Uploads View Policy" ON public.uploads FOR SELECT USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Uploads Insert Policy" ON public.uploads FOR INSERT WITH CHECK (
  auth.uid() = author_id AND (space_id IS NULL OR public.is_space_member(space_id))
);
CREATE POLICY "Uploads Update Policy" ON public.uploads FOR UPDATE USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Uploads Delete Policy" ON public.uploads FOR DELETE USING (
  author_id = auth.uid() OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);

-- 6. Automate updated_at timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS update_users_updated_at ON public.users;
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_notes_updated_at ON public.notes;
CREATE TRIGGER update_notes_updated_at BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_todos_updated_at ON public.todos;
CREATE TRIGGER update_todos_updated_at BEFORE UPDATE ON public.todos FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_shopping_updated_at ON public.shopping_items;
CREATE TRIGGER update_shopping_updated_at BEFORE UPDATE ON public.shopping_items FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_wishlist_updated_at ON public.wishlist_items;
CREATE TRIGGER update_wishlist_updated_at BEFORE UPDATE ON public.wishlist_items FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_uploads_updated_at ON public.uploads;
CREATE TRIGGER update_uploads_updated_at BEFORE UPDATE ON public.uploads FOR EACH ROW EXECUTE PROCEDURE public.update_updated_at_column();

-- 7. Storage Buckets & Policies
INSERT INTO storage.buckets (id, name, public)
VALUES
  ('uploads', 'uploads', true),
  ('shopping', 'shopping', true),
  ('wishlist', 'wishlist', true),
  ('avatars', 'avatars', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read media buckets" ON storage.objects;
CREATE POLICY "Public read media buckets"
  ON storage.objects FOR SELECT
  USING (bucket_id IN ('uploads', 'shopping', 'wishlist', 'avatars'));

DROP POLICY IF EXISTS "Authenticated users upload media" ON storage.objects;
CREATE POLICY "Authenticated users upload media"
  ON storage.objects FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND bucket_id IN ('uploads', 'shopping', 'wishlist', 'avatars'));

DROP POLICY IF EXISTS "Users delete own media" ON storage.objects;
CREATE POLICY "Users delete own media"
  ON storage.objects FOR DELETE
  USING (auth.uid()::text = (storage.foldername(name))[1]);

-- 8. Realtime Publication
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notes;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.todos;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.memos;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.shopping_items;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.wishlist_items;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.uploads;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
