import React, { useState, useCallback, useContext } from 'react';
import { View, Text, TextInput, Image, FlatList, Pressable, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import { saveIncident, getIncidents, deleteIncident } from '../db';
import { AppCtx } from '../ctx';
import { colors } from '../theme';

export default function Incidents() {
  const { refresh } = useContext(AppCtx);
  const [description, setDescription] = useState('');
  const [photoUri, setPhotoUri] = useState(null);
  const [list, setList] = useState([]);

  const load = () => setList(getIncidents());
  useFocusEffect(useCallback(() => { load(); }, []));

  const takePhoto = async () => {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) return Alert.alert('Permiso de cámara', 'Actívalo en Ajustes para adjuntar una foto.');
    const r = await ImagePicker.launchCameraAsync({ quality: 0.5 });
    if (!r.canceled) setPhotoUri(r.assets[0].uri);
  };

  const submit = async () => {
    if (!description.trim()) return Alert.alert('Falta la descripción', 'Describe qué pasó en el aula.');
    let lat = null, lng = null;
    const { granted } = await Location.requestForegroundPermissionsAsync();
    if (granted) {
      const p = await Location.getLastKnownPositionAsync() ?? await Location.getCurrentPositionAsync({});
      lat = p?.coords.latitude ?? null; lng = p?.coords.longitude ?? null;
    }
    saveIncident({ groupId: 'IDGS-10', description, photoUri, lat, lng });
    setDescription(''); setPhotoUri(null); load();
    Alert.alert('Incidencia guardada', 'Se sincroniza automáticamente; si no hay red, se envía al reconectar.');
    await refresh();   // intenta sincronizar y actualiza el estado
    load();
  };

  const remove = (item) => Alert.alert('Eliminar incidencia', '¿Eliminar este reporte? También se borrará de la nube.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: async () => { deleteIncident(item.id); load(); await refresh(); } },
  ]);

  const form = (
    <View>
      <Text style={s.title}>Reportar incidencia</Text>
      <TextInput style={s.input} multiline placeholder="Ej. El proyector del aula 12 no enciende"
        value={description} onChangeText={setDescription} />
      {photoUri && <Image source={{ uri: photoUri }} style={s.photo} />}
      <Pressable style={[s.btn, s.secondary]} onPress={takePhoto}>
        <Text style={[s.btnText, { color: colors.primary }]}>{photoUri ? 'Cambiar foto' : 'Tomar foto'}</Text>
      </Pressable>
      <Pressable style={s.btn} onPress={submit}><Text style={s.btnText}>Enviar incidencia</Text></Pressable>
      <Text style={[s.title, { marginTop: 20 }]}>Historial</Text>
    </View>
  );

  return (
    <FlatList style={s.screen} contentContainerStyle={{ padding: 16 }} data={list} keyExtractor={i => i.id}
      ListHeaderComponent={form} keyboardShouldPersistTaps="handled"
      ListEmptyComponent={<Text style={s.empty}>Aún no has reportado incidencias.</Text>}
      renderItem={({ item }) => (
        <View style={s.card}>
          <Text style={s.desc}>{item.description}</Text>
          {item.photo_uri && <Image source={{ uri: item.photo_uri }} style={s.thumb} />}
          <Text style={s.meta}>{new Date(item.created_at).toLocaleString()}</Text>
          <Text style={[s.meta, { color: item.synced ? colors.ok : colors.warn, fontWeight: '600' }]}>
            {item.synced ? 'Sincronizada con la nube' : 'Pendiente de sincronizar'}
          </Text>
          <Pressable onPress={() => remove(item)}><Text style={s.del}>Eliminar</Text></Pressable>
        </View>
      )} />
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 12, minHeight: 100, textAlignVertical: 'top', marginBottom: 12 },
  photo: { width: '100%', height: 180, borderRadius: 8, marginBottom: 12 },
  btn: { backgroundColor: colors.primary, padding: 16, borderRadius: 8, alignItems: 'center', marginBottom: 8 },
  secondary: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 10 },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 10 },
  desc: { fontSize: 16, color: colors.text, marginBottom: 6 },
  thumb: { width: '100%', height: 140, borderRadius: 6, marginBottom: 6 },
  del: { color: colors.danger, fontWeight: '600', marginTop: 8 },
  meta: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
