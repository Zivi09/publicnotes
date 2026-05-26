export type ThemeMode = 'light' | 'dark';

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  spaceId?: string;
  created: string;
  updated: string;
}

export interface Space {
  id: string;
  name: string;
  inviteCode: string;
  owner: string;
  members: string[];
  type: 'Couple' | 'Family' | 'Friends' | 'Work' | 'Other';
  createdAt: string;
  expand?: { members?: User[] };
}

export interface Note {
  id: string;
  spaceId: string;
  title: string;
  content: string;
  category?: string;
  authorId: string;
  lastEditedBy?: string;
  sharedWith?: string[];
  isPinned: boolean;
  created: string;
  updated: string;
  expand?: { authorId?: User; lastEditedBy?: User; sharedWith?: User[]; spaceId?: Space };
}

export interface Todo {
  id: string;
  spaceId: string;
  title: string;
  description?: string;
  completed: boolean;
  dueDate?: string;
  dueTime?: string;
  reminderTime?: string;
  priority: 'Low' | 'Medium' | 'High';
  category?: string;
  assignedTo?: string[];
  completedBy?: string;
  completedAt?: string;
  authorId: string;
  sharedWith?: string[];
  created: string;
  updated: string;
  expand?: { authorId?: User; completedBy?: User; assignedTo?: User[]; sharedWith?: User[]; spaceId?: Space };
}

export interface Memo {
  id: string;
  spaceId: string;
  content: string;
  authorId: string;
  reactions?: { userId: string; emoji: string }[];
  sharedWith?: string[];
  created: string;
  expand?: { authorId?: User; sharedWith?: User[]; spaceId?: Space };
}

export interface Comment {
  id: string;
  content: string;
  authorId: string;
  noteId?: string;
  todoId?: string;
  created: string;
  expand?: { authorId?: User };
}

export interface ShoppingItem {
  id: string;
  spaceId: string;
  name: string;
  quantity: number;
  checked: boolean;
  image?: string;
  imageUrl?: string;
  url?: string;
  notes?: string;
  category: string;
  authorId: string;
  sharedWith?: string[];
  created: string;
  updated: string;
  expand?: { authorId?: User; sharedWith?: User[]; spaceId?: Space };
}

export interface WishlistItem {
  id: string;
  spaceId: string;
  title: string;
  image: string;
  imageUrl?: string;
  price?: number;
  url?: string;
  description?: string;
  category: string;
  favorited: boolean;
  authorId: string;
  sharedWith?: string[];
  created: string;
  updated: string;
  expand?: { authorId?: User; sharedWith?: User[]; spaceId?: Space };
}

export interface Upload {
  id: string;
  spaceId: string;
  image: string;
  imageUrl?: string;
  title: string;
  description?: string;
  category: string;
  favorited: boolean;
  authorId: string;
  sharedWith?: string[];
  created: string;
  updated: string;
  expand?: { authorId?: User; sharedWith?: User[]; spaceId?: Space };
}

