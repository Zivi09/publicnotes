import PocketBase from 'pocketbase';
import fs from 'fs';

const pb = new PocketBase('http://127.0.0.1:8090');

async function checkSpaces() {
  let log = '';
  try {
    await pb.admins.authWithPassword('pereirazivencs232417@gmail.com', 'UexAUpq2L62rCSf');
    const list = await pb.collection('spaces').getFullList();
    log += 'Spaces: \n' + list.map(s => `- ID: ${s.id}, Name: ${s.name}, Members: ${s.members}, Owner: ${s.owner}`).join('\n') + '\n';
  } catch (err) {
    log += 'Error: ' + err.message + '\n';
  }
  fs.writeFileSync('spaces_check.log', log);
}

checkSpaces();
