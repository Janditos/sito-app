import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Reemplaza con los datos de tu proyecto (Firebase Console > Configuración > Tus apps)
const firebaseConfig = {
 apiKey: "AIzaSyDA_nty3DTOlddF7wHwrYmDXZC4F7cl9U8",
  authDomain: "sito-app-fcb41.firebaseapp.com",
  projectId: "sito-app-fcb41",
  storageBucket: "sito-app-fcb41.firebasestorage.app",
  messagingSenderId: "620473302372",
  appId: "1:620473302372:web:b7310a8cbf09f2fb130e71"
};

const app = initializeApp(firebaseConfig);
export const cloud = getFirestore(app);
// La sesión se guarda en el teléfono: el docente sigue dentro aunque no haya Wi-Fi.
export const auth = initializeAuth(app, { persistence: getReactNativePersistence(AsyncStorage) });
