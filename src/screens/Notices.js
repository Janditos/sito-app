import React, { useEffect, useContext, useState } from 'react';
import { View, Text, FlatList, Pressable, StyleSheet, Alert } from 'react-native';
import { getNotices, deleteNotice } from '../db';
import { askNotificationPermission } from '../notices';
import { AppCtx } from '../ctx';
import { colors } from '../theme';

export default function Notices() {
  const { tick } = useContext(AppCtx);
  const [, setVersion] = useState(0);
  useEffect(() => { askNotificationPermission(); }, []);
  const data = getNotices();   // se relee en cada render (cambia con `tick` o al eliminar)

  const remove = (item) => Alert.alert('Eliminar aviso', 'Se quitará de este teléfono. El aviso original sigue existiendo para la administración.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => { deleteNotice(item.id); setVersion(v => v + 1); } },
  ]);

  return (
    <View style={s.screen} key={tick}>
      <FlatList data={data} keyExtractor={i => i.id}
        ListEmptyComponent={<Text style={s.empty}>Aún no hay avisos. Los avisos urgentes llegan aquí en cuanto se publican.</Text>}
        renderItem={({ item }) => (
          <View style={[s.card, item.urgent ? s.urgent : null]}>
            <Text style={s.title}>{item.urgent ? 'Urgente: ' : ''}{item.title}</Text>
            <Text style={s.body}>{item.body}</Text>
            <Text style={s.date}>{new Date(item.created_at).toLocaleString()}</Text>
            <Pressable onPress={() => remove(item)}><Text style={s.del}>Eliminar</Text></Pressable>
          </View>
        )} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  card: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 10 },
  urgent: { borderLeftWidth: 4, borderLeftColor: colors.danger },
  title: { fontWeight: '700', fontSize: 16, color: colors.text },
  body: { color: colors.text, marginTop: 4 },
  date: { color: colors.muted, fontSize: 12, marginTop: 6 },
  del: { color: colors.danger, fontWeight: '600', marginTop: 8 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
});
