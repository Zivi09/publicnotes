export type ThemeMode = 'light' | 'dark';

export type SpaceType = 'Couple' | 'Family' | 'Friends' | 'Work' | 'Other';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  spaceId?: string | null;
  created: string;
  updated: string;
}

export interface Space {
  id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  type: SpaceType;
  createdAt: string;
  members?: User[];
}

export interface Note {
  id: string;
  spaceId: string | null;
  title: string;
  content: string;
  category?: string;
  emoji?: string;
  authorId: string;
  lastEditedBy?: string | null;
  isPinned: boolean;
  created: string;
  updated: string;
  author?: User;
  editor?: User;
  pendingSync?: boolean;
}

export interface Todo {
  id: string;
  spaceId: string | null;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: string;
  dueTime?: string;
  reminderTime?: string;
  priority: 'Low' | 'Medium' | 'High';
  category?: string;
  assignedTo?: string[];
  completedBy?: string | null;
  completedAt?: string | null;
  authorId: string;
  created: string;
  updated: string;
  author?: User;
  completedByUser?: User;
  pendingSync?: boolean;
}

export interface Memo {
  id: string;
  spaceId: string | null;
  content: string;
  authorId: string;
  reactions?: Record<string, string>;
  created: string;
  author?: User;
  pendingSync?: boolean;
}

export interface ShoppingItem {
  id: string;
  spaceId: string | null;
  name: string;
  quantity: number;
  unit?: string;
  checked: boolean;
  imageUrl?: string;
  notes?: string;
  category: string;
  authorId: string;
  created: string;
  updated: string;
  author?: User;
  pendingSync?: boolean;
}

export interface WishlistItem {
  id: string;
  spaceId: string | null;
  title: string;
  imageUrl?: string;
  price?: number;
  url?: string;
  description?: string;
  category: string;
  favorited: boolean;
  purchased?: boolean;
  authorId: string;
  created: string;
  updated: string;
  author?: User;
  pendingSync?: boolean;
}

export interface Upload {
  id: string;
  spaceId: string | null;
  imageUrl: string;
  title: string;
  description?: string;
  category: string;
  favorited: boolean;
  authorId: string;
  created: string;
  updated: string;
  author?: User;
  pendingSync?: boolean;
}
