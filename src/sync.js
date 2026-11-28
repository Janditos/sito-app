import { doc, setDoc } from 'firebase/firestore';
import { cloud, auth } from './firebase';
import { getUnsynced, markSynced } from './db';

let running = false;
let lastError = '';
export const lastSyncError = () => lastError;

// Cola de sincronización: sube lo pendiente y lo marca como sincronizado.
// Cada registro lleva el uid del docente; las reglas de Firestore lo exigen.
export async function syncPending() {
  const user = auth.currentUser;
  if (!user || running) return 0;
  running = true; lastError = '';
  let sent = 0;
  try {
    for (const table of ['students', 'attendance', 'incidents']) {
      for (const row of getUnsynced(table)) {
        try {
          const { synced, ...data } = row;
          await setDoc(doc(cloud, table, row.id), { ...data, teacherId: user.uid });
          markSynced(table, row.id);
          sent++;
        } catch (e) {
          lastError = `${table}: ${e.code ?? e.message}`;
          console.warn('Error de sincronización', lastError, e.message);
          return sent;   // se reintenta en el siguiente guardado o cambio de red
        }
      }
    }
  } finally { running = false; }
  return sent;
}
