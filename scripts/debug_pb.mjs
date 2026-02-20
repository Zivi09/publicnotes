import PocketBase from 'pocketbase';

const [email, password, url = 'http://127.0.0.1:8090'] = process.argv.slice(2);
const pb = new PocketBase(url);

async function debug() {
  try {
    await pb.admins.authWithPassword(email, password);
    const list = await pb.collections.getFullList();
    console.log('COLLECTIONS:');
    list.forEach(c => console.log(`- ${c.name} (${c.id}) type=${c.type}`));
  } catch (err) {
    console.error('ERROR:', err.message);
  }
}
debug();
