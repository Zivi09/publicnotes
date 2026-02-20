import PocketBase from 'pocketbase';
import fs from 'fs';

const pb = new PocketBase('http://127.0.0.1:8090');

async function checkUsers() {
  let log = '';
  try {
    await pb.admins.authWithPassword('pereirazivencs232417@gmail.com', 'UexAUpq2L62rCSf');
    const list = await pb.collection('users').getFullList();
    log += 'Users: ' + list.map(u => `${u.email} (${u.name}) - spaceId: ${u.spaceId}`).join(', ') + '\n';
  } catch (err) {
    log += 'Error: ' + err.message + '\n';
  }
  fs.writeFileSync('users_check.log', log);
}

checkUsers();
