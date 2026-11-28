import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import NetInfo from '@react-native-community/netinfo';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { auth } from './src/firebase';
import { initDb, pendingCount } from './src/db';
import { syncPending, lastSyncError } from './src/sync';
import Attendance from './src/screens/Attendance';
import Incidents from './src/screens/Incidents';
import Permissions from './src/screens/Permissions';
import Login from './src/screens/Login';
import Students from './src/screens/Students';
import { AppCtx } from './src/ctx';
import Notices from './src/screens/Notices';
import { listenNotices } from './src/notices';
import { colors } from './src/theme';

initDb();
const Tab = createBottomTabNavigator();

export default function App() {
  const [user, setUser] = useState(undefined);   // undefined = cargando sesión
  const [online, setOnline] = useState(true);
  const [pending, setPending] = useState(pendingCount());
  const [tick, setTick] = useState(0);
  const onlineRef = useRef(true);
  const [syncError, setSyncError] = useState('');
  // Se llama después de cada guardado: actualiza el contador y, si hay red, sincroniza al instante.
  const refresh = useCallback(async () => {
    setPending(pendingCount());
    if (onlineRef.current) {
      await syncPending();
      setPending(pendingCount());
      setSyncError(lastSyncError());
    }
  }, []);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  useEffect(() => NetInfo.addEventListener(async (s) => {
    const ok = !!s.isConnected && s.isInternetReachable !== false;
    setOnline(ok); onlineRef.current = ok;
    if (ok) refresh();   // sincroniza al volver la conexión
  }), [refresh]);

  useEffect(() => { if (user) refresh(); }, [user]);

  useEffect(() => (user ? listenNotices(() => setTick(x => x + 1)) : undefined), [user]);

  if (user === undefined) return null;
  if (!user) return <><StatusBar style="dark" /><Login /></>;

  return (
    <AppCtx.Provider value={{ refresh, tick }}>
    <NavigationContainer>
      <StatusBar style="light" />
      <View style={[s.banner, { backgroundColor: online ? colors.ok : colors.warn }]}>
        <Text style={s.bannerText}>
          {online ? 'En línea' : 'Sin conexión: tus datos se guardan en el teléfono'}
          {pending > 0 ? `  ·  ${pending} por sincronizar` : ''}
          {syncError ? `  ·  Error: ${syncError}` : ''}
        </Text>
        <Pressable onPress={() => signOut(auth)}><Text style={s.bannerText}>Salir</Text></Pressable>
      </View>
      <Tab.Navigator screenOptions={{ headerStyle: { backgroundColor: colors.primary }, headerTintColor: '#fff', tabBarActiveTintColor: colors.primary }}>
        <Tab.Screen name="Asistencia" component={Attendance} />
        <Tab.Screen name="Alumnos" component={Students} />
        <Tab.Screen name="Incidencias" component={Incidents} />
        <Tab.Screen name="Avisos" component={Notices} />
        <Tab.Screen name="Permisos" component={Permissions} />
      </Tab.Navigator>
    </NavigationContainer>
    </AppCtx.Provider>
  );
}

const s = StyleSheet.create({
  banner: { paddingTop: 40, paddingBottom: 6, paddingHorizontal: 12, flexDirection: 'row', justifyContent: 'space-between' },
  bannerText: { color: '#fff', fontSize: 12, fontWeight: '600' },
});
