import PocketBase from 'pocketbase';

const [email, password, url = 'http://127.0.0.1:8090'] = process.argv.slice(2);
const pb = new PocketBase(url);

async function debugFields() {
  try {
    await pb.admins.authWithPassword(email, password);
    const spaces = await pb.collections.getOne('spaces');
    console.log('SPACES COLLECTION SCHEMA:');
    console.log(JSON.stringify(spaces.schema, null, 2));
  } catch (err) {
    // try superusers
    try {
        await pb.collection('_superusers').authWithPassword(email, password);
        const spaces = await pb.collections.getOne('spaces');
        console.log('SPACES COLLECTION SCHEMA (Superuser):');
        console.log(JSON.stringify(spaces.schema, null, 2));
    } catch (e) {
        console.error('ERROR:', e.message);
    }
  }
}
debugFields();
