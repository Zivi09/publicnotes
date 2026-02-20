import PocketBase from 'pocketbase';

/**
 * POCKETBASE AUTOMATIC SCHEMA GENERATOR - V11 (POCKETBASE 0.23+ COMPATIBLE)
 * This version uses the new 'fields' property instead of the deprecated 'schema'.
 */

const [email, password, url = 'http://127.0.0.1:8090'] = process.argv.slice(2);

if (!email || !password) {
  console.error('Usage: node scripts/setup_pocketbase.mjs <admin_email> <admin_password> [url]');
  process.exit(1);
}

const pb = new PocketBase(url);

async function setup() {
  try {
    console.log(`Authenticating...`);
    try {
      await pb.admins.authWithPassword(email, password);
    } catch (e) {
      await pb.collection('_superusers').authWithPassword(email, password);
    }
    console.log('Successfully authenticated!');

    const collections = await pb.collections.getFullList();
    let users = collections.find(c => c.name === 'users');
    let spaces = collections.find(c => c.name === 'spaces');

    // Ensure fundamental collections exist
    if (!users) {
      console.log('Creating "users" collection...');
      users = await pb.collections.create({ name: 'users', type: 'auth' });
    }
    if (!spaces) {
      console.log('Creating "spaces" collection...');
      spaces = await pb.collections.create({ name: 'spaces', type: 'base' });
    }

    // Pass 1: SYNC FIELDS (using 0.23+ format)
    console.log('Pass 1: Updating fields (PocketBase 0.23+ format)...');

    // Update Spaces Fields
    await pb.collections.update(spaces.id, {
      fields: [
        { name: 'id', type: 'text', system: true, primaryKey: true },
        { name: 'name', type: 'text', required: true, presentable: true },
        { name: 'inviteCode', type: 'text', required: true },
        { name: 'owner', type: 'relation', required: true, collectionId: users.id, maxSelect: 1, cascadeDelete: true },
        { name: 'members', type: 'relation', required: true, collectionId: users.id, maxSelect: null },
        { name: 'type', type: 'select', values: ['Couple', 'Family', 'Friends', 'Work', 'Other'] },
        { name: 'created', type: 'autodate', system: true },
        { name: 'updated', type: 'autodate', system: true }
      ],
      listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null
    });

    // Update Users Fields (preserving existing ones)
    const existingUserFields = users.fields || [];
    const hasSpaceId = existingUserFields.some(f => f.name === 'spaceId');
    
    if (!hasSpaceId) {
      await pb.collections.update(users.id, {
        fields: [
          ...existingUserFields,
          { name: 'spaceId', type: 'relation', collectionId: spaces.id, maxSelect: 1 }
        ],
        listRule: null, viewRule: null
      });
    }

    // Pass 2: APPLY SECURITY RULES
    console.log('Pass 2: Applying security rules...');
    
    await pb.collections.update(spaces.id, {
      listRule: 'members ~ @request.auth.id || owner = @request.auth.id',
      viewRule: 'members ~ @request.auth.id || owner = @request.auth.id',
      createRule: '@request.auth.id != ""',
      updateRule: 'owner = @request.auth.id',
      deleteRule: 'owner = @request.auth.id',
    });

    await pb.collections.update(users.id, {
      listRule: 'id = @request.auth.id || spaceId.members ~ @request.auth.id',
      viewRule: 'id = @request.auth.id || spaceId.members ~ @request.auth.id',
    });

    // PASS 3: CONTENT COLLECTIONS
    const contentListRule = 'spaceId.members ~ @request.auth.id || sharedWith ~ @request.auth.id || authorId = @request.auth.id';
    const contentWriteRule = 'authorId = @request.auth.id || spaceId.owner = @request.auth.id';

    const contentCols = [
      {
        name: 'notes',
        fields: [
          { name: 'id', type: 'text', system: true, primaryKey: true },
          { name: 'spaceId', type: 'relation', required: true, collectionId: spaces.id, maxSelect: 1 },
          { name: 'authorId', type: 'relation', required: true, collectionId: users.id, maxSelect: 1 },
          { name: 'title', type: 'text', required: true, presentable: true },
          { name: 'content', type: 'editor' },
          { name: 'category', type: 'text' },
          { name: 'sharedWith', type: 'relation', collectionId: users.id, maxSelect: null },
          { name: 'created', type: 'autodate', system: true },
          { name: 'updated', type: 'autodate', system: true }
        ]
      },
      {
        name: 'todos',
        fields: [
          { name: 'id', type: 'text', system: true, primaryKey: true },
          { name: 'spaceId', type: 'relation', required: true, collectionId: spaces.id, maxSelect: 1 },
          { name: 'authorId', type: 'relation', required: true, collectionId: users.id, maxSelect: 1 },
          { name: 'title', type: 'text', required: true, presentable: true },
          { name: 'completed', type: 'bool' },
          { name: 'priority', type: 'select', values: ['Low', 'Medium', 'High'] },
          { name: 'sharedWith', type: 'relation', collectionId: users.id, maxSelect: null },
          { name: 'created', type: 'autodate', system: true },
          { name: 'updated', type: 'autodate', system: true }
        ]
      }
    ];

    for (const def of contentCols) {
      console.log(`Syncing content collection "${def.name}"...`);
      let col;
      try {
        col = await pb.collections.getOne(def.name);
        await pb.collections.update(col.id, { fields: def.fields, listRule: null, viewRule: null });
      } catch {
        col = await pb.collections.create({ ...def, type: 'base', listRule: null, viewRule: null });
      }
      // Apply content rules
      await pb.collections.update(col.id, {
        listRule: contentListRule,
        viewRule: contentListRule,
        createRule: '@request.auth.id != ""',
        updateRule: contentWriteRule,
        deleteRule: contentWriteRule
      });
    }

    console.log('\n🚀 ALL DONE! PocketBase is fully provisioned.');
    process.exit(0);
  } catch (err) {
    console.error('❌ SETUP FAILED:', err.message);
    if (err.data) console.error(JSON.stringify(err.data, null, 2));
    process.exit(1);
  }
}

setup();
