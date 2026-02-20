import PocketBase from 'pocketbase';
import fs from 'fs';

const pb = new PocketBase('http://127.0.0.1:8090');

async function fixArchitecture() {
  let log = '';
  try {
    await pb.admins.authWithPassword('pereirazivencs232417@gmail.com', 'UexAUpq2L62rCSf');
    const cols = await pb.collections.getFullList();
    const spacesCol = cols.find(c => c.name === 'spaces');
    
    const appCols = ['notes', 'todos', 'memos', 'shoppingItems', 'wishlistItems', 'expenses', 'uploads'];
    const spaceRule = 'spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id';

    for (const name of appCols) {
        const col = cols.find(c => c.name === name);
        if (!col) {
            log += `Skipping ${name} (not found)\n`;
            continue;
        }

        log += `Fixing ${name}...\n`;
        
        // 1. Ensure spaceId field exists
        if (!col.fields.find(f => f.name === 'spaceId')) {
            log += `  Adding spaceId field to ${name}...\n`;
            col.fields.push({
                name: 'spaceId',
                type: 'relation',
                collectionId: spacesCol.id,
                maxSelect: 1,
                required: false,
            });
        }

        // 2. Update rules
        await pb.collections.update(col.id, {
            fields: col.fields,
            listRule: spaceRule,
            viewRule: spaceRule,
            createRule: '@request.auth.id != ""',
            updateRule: spaceRule,
            deleteRule: spaceRule,
        });
        log += `  ✅ ${name} updated.\n`;
    }

    // Also fix users create rule to be truly public if needed, or at least open
    const usersCol = cols.find(c => c.name === 'users');
    await pb.collections.update(usersCol.id, {
        createRule: '', // Truly public signup
    });
    log += `✅ users collection signup opened.\n`;

  } catch (err) {
    log += 'Error: ' + err.message + '\n';
  }
  fs.writeFileSync('architecture_fix.log', log);
}

fixArchitecture();
