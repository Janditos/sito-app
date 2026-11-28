import React, { useState, useCallback, useContext } from 'react';
import { View, Text, FlatList, Switch, Pressable, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getStudents, getTodayMarks, saveAttendance, today } from '../db';
import { AppCtx } from '../ctx';
import { colors } from '../theme';

export default function Attendance() {
  const { refresh } = useContext(AppCtx);
  const [students, setStudents] = useState([]);
  const [marks, setMarks] = useState({});

  // Recarga la lista cada vez que se entra a la pantalla (por si cambió en "Alumnos")
  useFocusEffect(useCallback(() => {
    const list = getStudents(); const saved = getTodayMarks();
    setStudents(list);
    setMarks(Object.fromEntries(list.map(st => [st.id, saved[st.id] ?? true])));
  }, []));

  const save = () => {
    saveAttendance('IDGS-10', Object.entries(marks).map(([studentId, present]) => ({ studentId, present })));
    refresh();
    Alert.alert('Asistencia guardada', 'Se sincroniza automáticamente; si no hay red, se envía al reconectar.');
  };

  return (
    <View style={s.screen}>
      <Text style={s.title}>IDGS-10 · {today()}</Text>
      <FlatList data={students} keyExtractor={i => i.id}
        ListEmptyComponent={<Text style={s.empty}>Aún no tienes alumnos. Agrégalos en la pestaña Alumnos.</Text>}
        renderItem={({ item }) => (
          <View style={s.row}>
            <Text style={s.name}>{item.name}</Text>
            <Text style={{ color: marks[item.id] ? colors.ok : colors.danger, marginRight: 8 }}>
              {marks[item.id] ? 'Presente' : 'Falta'}
            </Text>
            <Switch value={!!marks[item.id]} onValueChange={v => setMarks({ ...marks, [item.id]: v })} />
          </View>
        )} />
      {students.length > 0 && <Pressable style={s.btn} onPress={save}><Text style={s.btnText}>Guardar asistencia</Text></Pressable>}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  title: { fontSize: 18, fontWeight: '700', color: colors.text, marginBottom: 12 },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
  row: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', padding: 14, borderRadius: 8, marginBottom: 8 },
  name: { flex: 1, fontSize: 16, color: colors.text },
  btn: { backgroundColor: colors.primary, padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
