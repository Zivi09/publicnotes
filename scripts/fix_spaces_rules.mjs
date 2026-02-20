import PocketBase from 'pocketbase';

const [email, password, url = 'http://127.0.0.1:8090'] = process.argv.slice(2);
const pb = new PocketBase(url);

async function fixSpacesRules() {
  try {
    console.log('Authenticating as admin...');
    try {
      await pb.admins.authWithPassword(email, password);
    } catch (e) {
      await pb.collection('_superusers').authWithPassword(email, password);
    }
    
    console.log('Fetching spaces collection...');
    const spaces = await pb.collections.getOne('spaces');
    
    console.log('Updating spaces collection rules...');
    await pb.collections.update(spaces.id, {
      createRule: '@request.auth.id != ""', // Any logged in user
      listRule: 'members ~ @request.auth.id || owner = @request.auth.id',
      viewRule: 'members ~ @request.auth.id || owner = @request.auth.id',
      updateRule: 'owner = @request.auth.id',
      deleteRule: 'owner = @request.auth.id',
    });
    
    console.log('✅ Spaces collection updated successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to update rules:', err.message);
    if (err.data) console.error(JSON.stringify(err.data, null, 2));
    process.exit(1);
  }
}

fixSpacesRules();
