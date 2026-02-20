import PocketBase from 'pocketbase';

const [email, password, url = 'http://127.0.0.1:8090'] = process.argv.slice(2);
const pb = new PocketBase(url);

async function fixUserRules() {
  try {
    console.log('Authenticating as admin...');
    try {
      await pb.admins.authWithPassword(email, password);
    } catch (e) {
      await pb.collection('_superusers').authWithPassword(email, password);
    }
    
    console.log('Fetching users collection...');
    const users = await pb.collections.getOne('users');
    
    console.log('Updating users collection rules to allow signup...');
    await pb.collections.update(users.id, {
      createRule: '', // Allows anyone to create (Sign Up)
      listRule: 'id = @request.auth.id || spaceId.members ~ @request.auth.id',
      viewRule: 'id = @request.auth.id || spaceId.members ~ @request.auth.id',
      updateRule: 'id = @request.auth.id',
      deleteRule: 'id = @request.auth.id',
    });
    
    console.log('✅ Users collection updated successfully!');
    process.exit(0);
  } catch (err) {
    console.error('❌ Failed to update rules:', err.message);
    if (err.data) console.error(JSON.stringify(err.data, null, 2));
    process.exit(1);
  }
}

fixUserRules();
