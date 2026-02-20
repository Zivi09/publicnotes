import PocketBase from 'pocketbase';

const [email, password, url = 'http://127.0.0.1:8090'] = process.argv.slice(2);
const pb = new PocketBase(url);

async function fixAllRules() {
  try {
    console.log('Authenticating as admin...');
    try {
      await pb.admins.authWithPassword(email, password);
    } catch (e) {
      await pb.collection('_superusers').authWithPassword(email, password);
    }
    
    const collections = ['notes', 'todos', 'memos', 'shopping_items', 'wishlist_items', 'uploads', 'expenses'];
    
    for (const colName of collections) {
      console.log(`Checking collection: ${colName}...`);
      try {
        const col = await pb.collections.getOne(colName);
        console.log(`Updating rules for ${colName}...`);
        
        // Define universal rules for space-based architecture
        const spaceRule = 'spaceId.members ~ @request.auth.id || spaceId.owner = @request.auth.id';
        
        await pb.collections.update(col.id, {
          listRule: spaceRule,
          viewRule: spaceRule,
          createRule: '@request.auth.id != ""', // Allow any auth user to create (script logic should ensure they set correct spaceId)
          updateRule: spaceRule,
          deleteRule: spaceRule,
        });
        console.log(`✅ ${colName} updated successfully!`);
      } catch (err) {
        console.warn(`⚠️ Could not update ${colName}: ${err.message}`);
      }
    }
    
    console.log('Finalizing rules...');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to update rules:', err.message);
    process.exit(1);
  }
}

fixAllRules();
