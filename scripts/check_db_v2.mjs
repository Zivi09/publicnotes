import PocketBase from 'pocketbase';
import fs from 'fs';

const pb = new PocketBase('http://127.0.0.1:8090');

async function checkCollections() {
  let log = '';
  try {
    await pb.admins.authWithPassword('pereirazivencs232417@gmail.com', 'UexAUpq2L62rCSf');
    const list = await pb.collections.getFullList();
    
    for (const c of list) {
        log += `--- Collection: ${c.name} ---\n`;
        log += `Fields: ${JSON.stringify(c.fields, null, 2)}\n`;
        log += `Rules: Create: ${c.createRule}, List: ${c.listRule}, View: ${c.viewRule}\n\n`;
    }
  } catch (err) {
    log += 'Error: ' + err.message + '\n';
  }
  fs.writeFileSync('db_check_v2.log', log);
}

checkCollections();
