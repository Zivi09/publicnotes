# PocketBase Schema for Spaces & Personal Context
Create these collections in your PocketBase admin UI (http://your-url/_/).

## 1. users (Auth collection)
- Enable as **Auth collection**
- Fields:
  - `email` (email, required, unique)
  - `name` (text, required)
  - `avatar` (file, single, optional)
  - `mySpaces` (relation, multiple, collection: spaces, optional) - *Managed in app*

## 2. spaces (Collaborative Groups)
- Fields:
  - `name` (text, required)
  - `inviteCode` (text, required, unique)
  - `owner` (relation, single, collection: users, required)
  - `members` (relation, multiple, collection: users, required)
  - `type` (select: Couple, Family, Friends, Work, Other)
  - `createdAt` (date, auto)

## **Personal Mode vs. Spaces**
In this architecture, content is strictly isolated:
- **Personal Content**: `spaceId` is empty. Access is restricted to the `authorId` or users in `sharedWith`.
- **Space Content**: `spaceId` maps to a record in the `spaces` collection. Access is granted to all members of that space.

---

## Content Collections (Notes, Todos, Memos, etc.)
All the following collections share the same isolation structure.

### Fields for ALL Collections:
- `spaceId` (relation, single, collection: spaces, **optional**) - *Leave empty for Personal Mode*
- `authorId` (relation, single, collection: users, required)
- `sharedWith` (relation, multiple, collection: users, optional) - *Ad-hoc sharing for specific items*

### 3. notes
- `title` (text, required)
- `content` (editor/text, required)
- `category` (text, optional)
- `lastEditedBy` (relation, single, collection: users, optional)
- `isPinned` (bool, default: false)

### 4. todos
- `title` (text, required)
- `description` (text, optional)
- `completed` (bool, default: false)
- `dueDate` (date, optional)
- `dueTime` (text, optional)
- `priority` (select: Low, Medium, High)
- `category` (text, optional)
- `assignedTo` (relation, multiple, collection: users, optional)
- `completedBy` (relation, single, collection: users, optional)
- `completedAt` (date, optional)

### 5. memos
- `content` (text, required, max 300)
- `reactions` (json, optional)

### 6. shoppingItems
- `name` (text, required)
- `quantity` (number, default: 1)
- `checked` (bool, default: false)
- `category` (text, required)
- `notes` (text, optional)

### 7. wishlistItems
- `title` (text, required)
- `image` (file, optional)
- `price` (number, optional)
- `url` (url, optional)
- `description` (text, optional)
- `category` (text, required)

### 8. uploads
- `image` (file, required)
- `title` (text, required)
- `category` (select: House, Fashion, Food, Travel, Places, Other)

### 9. comments
- `content` (text, required)
- `authorId` (relation, single, collection: users, required)
- `noteId` (relation, single, collection: notes, optional)
- `todoId` (relation, single, collection: todos, optional)

---

## 🔒 API Rules (Strict Isolation)
Apply these rules to ensure data does not leak between spaces or personal contexts.

### Collection: `spaces`
- **View**: `members ~ @request.auth.id || owner = @request.auth.id`
- **Create**: `@request.auth.id != ""` (Any logged in user)
- **Update/Delete**: `owner = @request.auth.id`

### Collection: `users`
- **View**: `id = @request.auth.id || id ?= @collection.spaces.members`

### ALL Content Collections (Notes, Todos, etc.)
These rules handle the **Space vs. Personal** logic automatically:

- **View Rule**: 
  ```
  (spaceId != "" && spaceId.members ~ @request.auth.id) || 
  (spaceId = "" && (authorId = @request.auth.id || sharedWith ~ @request.auth.id))
  ```
- **Create Rule**: 
  ```
  @request.auth.id != "" && 
  (spaceId = "" || spaceId.members ~ @request.auth.id)
  ```
- **Update/Delete Rule**: 
  ```
  authorId = @request.auth.id || 
  (spaceId != "" && spaceId.owner = @request.auth.id)
  ```
