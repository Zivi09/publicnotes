export const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

export const NOTE_CATEGORIES = ['Personal', 'Creative', 'Home', 'Travel', 'Work', 'Ideas', 'Other'] as const;
export const UPLOAD_CATEGORIES = ['House', 'Fashion', 'Food', 'Travel', 'Places', 'Nature', 'Events', 'Other'] as const;
export const SHOPPING_CATEGORIES = [
  'Groceries',
  'Home',
  'Fashion',
  'Electronics',
  'Entertainment',
  'Beauty',
  'Health',
  'Travel',
  'Pets',
  'Gifts',
  'Subscriptions',
  'Other',
] as const;
export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export const SPACE_TYPES = ['Couple', 'Family', 'Friends', 'Work', 'Other'] as const;
export const MEMO_REACTIONS = ['❤️', '👍', '😂', '🎉', '🔥', '🙏'] as const;
export const SPACE_CODE_LENGTH = 6;
export const MEMO_MAX_LENGTH = 300;
