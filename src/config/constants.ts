// Backend URL from env only (set in .env, never commit .env)
export const POCKETBASE_URL =
  process.env.EXPO_PUBLIC_POCKETBASE_URL ?? 'http://127.0.0.1:8090';

export const NOTE_CATEGORIES = ['Personal', 'Creative', 'Home', 'Travel', 'Work', 'Ideas', 'Other'] as const;
export const UPLOAD_CATEGORIES = ['House', 'Fashion', 'Food', 'Travel', 'Places', 'Nature', 'Events', 'Other'] as const;
export const SHOPPING_CATEGORIES = ['Groceries', 'Home', 'Fashion', 'Electronics', 'Entertainment', 'Beauty', 'Health', 'Travel', 'Pets', 'Gifts', 'Subsciptions', 'Other'] as const;
export const PRIORITIES = ['Low', 'Medium', 'High'] as const;
export const COUPLE_CODE_LENGTH = 6;
export const MEMO_MAX_LENGTH = 300;
export const WIDGET_REFRESH_MINUTES = 30;
