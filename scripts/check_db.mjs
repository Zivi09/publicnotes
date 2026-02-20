import PocketBase from 'pocketbase';
import fs from 'fs';

const pb = new PocketBase('http://127.0.0.1:8090');

async function checkCollections() {
  let log = '';
  try {
    await pb.admins.authWithPassword('pereirazivencs232417@gmail.com', 'UexAUpq2L62rCSf');
    const list = await pb.collections.getFullList();
    log += 'Collections: ' + list.map(c => c.name).join(', ') + '\n';
    
    for (const c of list) {
        if (c.name === 'todos') {
            log += 'Fields for todos: ' + JSON.stringify(c.fields, null, 2) + '\n';
        }
    }
  } catch (err) {
    log += 'Error: ' + err.message + '\n';
  }
  fs.writeFileSync('db_check.log', log);
}

checkCollections();
