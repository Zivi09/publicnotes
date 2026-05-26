-- 1. Create Users Profile Table (linked to auth.users)
CREATE TABLE public.users (
  id UUID REFERENCES auth.users NOT NULL PRIMARY KEY,
  name TEXT,
  email TEXT NOT NULL,
  avatar_url TEXT,
  space_id UUID, -- Current active space
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Create Spaces Table
CREATE TABLE public.spaces (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  owner_id UUID REFERENCES public.users(id) NOT NULL,
  type TEXT CHECK (type IN ('Couple', 'Family', 'Friends', 'Work', 'Other')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Link users to spaces (Many-to-Many)
CREATE TABLE public.space_members (
  space_id UUID REFERENCES public.spaces(id) ON DELETE CASCADE,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE,
  PRIMARY KEY (space_id, user_id)
);

-- Add foreign key for active space in users
ALTER TABLE public.users ADD CONSTRAINT fk_user_active_space FOREIGN KEY (space_id) REFERENCES public.spaces(id);

-- 3. Content Tables
CREATE TABLE public.notes (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id),
  author_id UUID REFERENCES public.users(id) NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  category TEXT,
  is_pinned BOOLEAN DEFAULT FALSE,
  last_edited_by UUID REFERENCES public.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.todos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id),
  author_id UUID REFERENCES public.users(id) NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  completed BOOLEAN DEFAULT FALSE,
  due_date DATE,
  due_time TEXT,
  priority TEXT DEFAULT 'Medium' CHECK (priority IN ('Low', 'Medium', 'High')),
  category TEXT,
  assigned_to UUID[], -- Array of user IDs
  completed_by UUID REFERENCES public.users(id),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.memos (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id),
  author_id UUID REFERENCES public.users(id) NOT NULL,
  content TEXT NOT NULL,
  reactions JSONB DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.shopping_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id),
  author_id UUID REFERENCES public.users(id) NOT NULL,
  name TEXT NOT NULL,
  quantity INTEGER DEFAULT 1,
  checked BOOLEAN DEFAULT FALSE,
  category TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.wishlist_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id),
  author_id UUID REFERENCES public.users(id) NOT NULL,
  title TEXT NOT NULL,
  image_url TEXT,
  price DECIMAL,
  url TEXT,
  description TEXT,
  category TEXT,
  favorited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE public.uploads (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  space_id UUID REFERENCES public.spaces(id),
  author_id UUID REFERENCES public.users(id) NOT NULL,
  image_url TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT CHECK (category IN ('House', 'Fashion', 'Food', 'Travel', 'Places', 'Other')),
  favorited BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Set up Row Level Security (RLS)

-- Enable RLS on all tables
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.spaces ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.space_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.todos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.memos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shopping_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.wishlist_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.uploads ENABLE ROW LEVEL SECURITY;

-- Helper function to check space membership
CREATE OR REPLACE FUNCTION public.is_space_member(test_space_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM public.space_members
    WHERE space_id = test_space_id AND user_id = auth.uid()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- RLS Policies for Users (Profiles)
CREATE POLICY "Users can view their own profile and their space mates"
ON public.users FOR SELECT USING (
  id = auth.uid() OR 
  (space_id IS NOT NULL AND public.is_space_member(space_id))
);

CREATE POLICY "Users can insert their own profile"
ON public.users FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
ON public.users FOR UPDATE USING (id = auth.uid());

-- RLS Policies for Spaces
CREATE POLICY "Users can view spaces they are members of"
ON public.spaces FOR SELECT USING (owner_id = auth.uid() OR public.is_space_member(id));

CREATE POLICY "Users can create spaces"
ON public.spaces FOR INSERT WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owners can update spaces"
ON public.spaces FOR UPDATE USING (owner_id = auth.uid());

-- RLS Policies for Space Members
CREATE POLICY "Members can view space members"
ON public.space_members FOR SELECT USING (public.is_space_member(space_id));

CREATE POLICY "Owners can add members"
ON public.space_members FOR INSERT WITH CHECK (
  EXISTS (SELECT 1 FROM public.spaces WHERE id = space_id AND owner_id = auth.uid())
);

-- Generic Content Template Policies (Apply to all content tables)

-- NOTES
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
CREATE POLICY "Memos View Policy" ON public.memos FOR SELECT USING (
  (space_id IS NULL AND author_id = auth.uid()) OR (space_id IS NOT NULL AND public.is_space_member(space_id))
);
CREATE POLICY "Memos Insert Policy" ON public.memos FOR INSERT WITH CHECK (
  auth.uid() = author_id AND (space_id IS NULL OR public.is_space_member(space_id))
);
CREATE POLICY "Memos Delete Policy" ON public.memos FOR DELETE USING (
  author_id = auth.uid()
);

-- SHOPPING ITEMS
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

-- 5. Automate updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_notes_updated_at BEFORE UPDATE ON public.notes FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_todos_updated_at BEFORE UPDATE ON public.todos FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_shopping_updated_at BEFORE UPDATE ON public.shopping_items FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_wishlist_updated_at BEFORE UPDATE ON public.wishlist_items FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

