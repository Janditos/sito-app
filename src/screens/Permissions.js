import React, { useState } from 'react';
import { View, Text, ScrollView, Pressable, StyleSheet, Linking, Alert } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as MediaLibrary from 'expo-media-library';
import * as Contacts from 'expo-contacts';
import * as SMS from 'expo-sms';
import { requestRecordingPermissionsAsync } from 'expo-audio';
import { colors } from '../theme';

// Cada permiso se pide solo cuando se necesita y se explica para qué se usa.
const ITEMS = [
  { key: 'camera', label: 'Cámara', why: 'Adjuntar una foto como evidencia de una incidencia.',
    request: () => ImagePicker.requestCameraPermissionsAsync() },
  { key: 'mic', label: 'Micrófono', why: 'Grabar notas de voz al reportar una incidencia.',
    request: () => requestRecordingPermissionsAsync() },
  { key: 'gps', label: 'Ubicación (GPS)', why: 'Registrar en qué aula ocurrió la incidencia.',
    request: () => Location.requestForegroundPermissionsAsync() },
  { key: 'storage', label: 'Almacenamiento', why: 'Guardar en la galería las evidencias del reporte.',
    request: () => MediaLibrary.requestPermissionsAsync(true) },
  { key: 'contacts', label: 'Contactos', why: 'Elegir al directivo que recibirá un aviso.',
    request: () => Contacts.requestPermissionsAsync(),
    test: async () => {
      const { data } = await Contacts.getContactsAsync({ pageSize: 1000 });
      Alert.alert('Contactos', `Se pueden leer ${data.length} contactos.`);
    } },
  { key: 'sms', label: 'SMS', why: 'Avisar a un directivo por mensaje. Abre la app de mensajes; no requiere permiso.',
    noPermission: true,
    test: async () => (await SMS.isAvailableAsync())
      ? SMS.sendSMSAsync([], 'Aviso SITO: cambio de salón por falla de equipo.')
      : Alert.alert('SMS', 'Este dispositivo no puede enviar SMS.') },
  { key: 'calls', label: 'Llamadas', why: 'Llamar a soporte desde una incidencia. Abre el marcador; no requiere permiso.',
    noPermission: true, test: () => Linking.openURL('tel:4491234567') },
];

export default function Permissions() {
  const [status, setStatus] = useState({});

  const ask = async (item) => {
    const r = await item.request();
    setStatus({ ...status, [item.key]: r.granted ? 'Concedido' : 'Denegado' });
  };

  return (
    <ScrollView style={s.screen} contentContainerStyle={{ padding: 16 }}>
      {ITEMS.map(item => {
        const st = item.noPermission ? 'Sin permiso requerido' : (status[item.key] ?? 'Sin solicitar');
        return (
          <View key={item.key} style={s.card}>
            <Text style={s.label}>{item.label}</Text>
            <Text style={s.why}>{item.why}</Text>
            <Text style={[s.status, { color: st === 'Denegado' ? colors.danger : st === 'Sin solicitar' ? colors.muted : colors.ok }]}>{st}</Text>
            <View style={s.actions}>
              {item.request && <Pressable style={s.btn} onPress={() => ask(item)}><Text style={s.btnText}>Solicitar permiso</Text></Pressable>}
              {item.test && <Pressable style={[s.btn, s.outline]} onPress={item.test}><Text style={[s.btnText, { color: colors.primary }]}>Probar</Text></Pressable>}
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 10 },
  label: { fontSize: 16, fontWeight: '700', color: colors.text },
  why: { color: colors.muted, marginTop: 2, marginBottom: 6 },
  status: { fontWeight: '600', marginBottom: 8 },
  actions: { flexDirection: 'row', gap: 8 },
  btn: { backgroundColor: colors.primary, paddingVertical: 10, paddingHorizontal: 14, borderRadius: 8 },
  outline: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary },
  btnText: { color: '#fff', fontWeight: '600' },
});
