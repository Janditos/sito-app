import { Platform, Alert } from 'react-native';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';
import * as Notifications from 'expo-notifications';
import { cloud } from './firebase';
import { upsertNotice } from './db';

Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

let canNotify = false;

// Nunca lanza errores: si algo falla (p. ej. Expo Go en Android), los avisos urgentes se muestran como alerta en la app.
export async function askNotificationPermission() {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', { name: 'Avisos', importance: Notifications.AndroidImportance.MAX });
    }
  } catch (e) { console.warn('Canal de notificaciones no disponible:', e.message); }
  try {
    canNotify = (await Notifications.requestPermissionsAsync()).granted;
  } catch (e) { canNotify = false; console.warn('Permiso de notificaciones no disponible:', e.message); }
  return canNotify;
}

async function alertUrgent(title, body) {
  if (canNotify) {
    try { await Notifications.scheduleNotificationAsync({ content: { title, body }, trigger: null }); return; }
    catch (e) { console.warn('No se pudo mostrar la notificación:', e.message); }
  }
  Alert.alert(`Urgente: ${title}`, body);   // respaldo dentro de la app
}

// Escucha avisos en tiempo real. El primer lote solo se guarda; los nuevos urgentes disparan notificación.
export function listenNotices(onChange) {
  let first = true;
  const q = query(collection(cloud, 'notices'), orderBy('createdAt', 'desc'), limit(20));
  return onSnapshot(q, (snap) => {
    snap.docChanges().forEach((ch) => {
      if (ch.type !== 'added') return;
      const d = ch.doc.data();
      upsertNotice({
        id: ch.doc.id, title: d.title ?? '', body: d.body ?? '', urgent: d.urgent ? 1 : 0,
        created_at: d.createdAt?.toDate?.().toISOString() ?? new Date().toISOString(),
      });
      if (!first && d.urgent) {
        alertUrgent(d.title ?? 'Aviso', d.body ?? '');
      }
    });
    first = false;
    onChange();
  }, () => {});   // sin red o sin permisos: se muestran los avisos ya guardados
}
