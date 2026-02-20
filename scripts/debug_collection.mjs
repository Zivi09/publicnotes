import PocketBase from 'pocketbase';

const [email, password, url = 'http://127.0.0.1:8090'] = process.argv.slice(2);
const pb = new PocketBase(url);

async function debugCollection() {
  try {
    await pb.admins.authWithPassword(email, password);
    const spaces = await pb.collections.getOne('spaces');
    console.log('SPACES COLLECTION OBJECT KEYS:');
    console.log(Object.keys(spaces));
    console.log('SPACES FIELDS:');
    console.log(JSON.stringify(spaces.fields || 'no fields property', null, 2));
    console.log('SPACES SCHEMA:');
    console.log(JSON.stringify(spaces.schema || 'no schema property', null, 2));
  } catch (err) {
    try {
        await pb.collection('_superusers').authWithPassword(email, password);
        const spaces = await pb.collections.getOne('spaces');
        console.log('SPACES COLLECTION OBJECT KEYS (Superuser):');
        console.log(Object.keys(spaces));
        console.log('SPACES FIELDS:');
        console.log(JSON.stringify(spaces.fields || 'no fields property', null, 2));
    } catch (e) {
        console.error('ERROR:', e.message);
    }
  }
}
debugCollection();
