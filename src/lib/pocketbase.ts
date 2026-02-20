import PocketBase from 'pocketbase';
import { POCKETBASE_URL } from '../config/constants';

export const pb = new PocketBase(POCKETBASE_URL);

export function getFileUrl(record: { id: string; collectionId: string }, filename: string): string {
  return pb.files.getUrl(record as any, filename);
}
