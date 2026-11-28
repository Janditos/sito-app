import React, { useState, useCallback, useContext } from 'react';
import { View, Text, TextInput, FlatList, Pressable, StyleSheet, Alert } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { getStudents, addStudent, updateStudent, deleteStudent } from '../db';
import { AppCtx } from '../ctx';
import { colors } from '../theme';

export default function Students() {
  const { refresh } = useContext(AppCtx);
  const [list, setList] = useState([]);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);

  const load = () => setList(getStudents());
  useFocusEffect(useCallback(() => { load(); }, []));

  const reset = () => { setName(''); setEditingId(null); };

  const save = () => {
    const clean = name.trim();
    if (!clean) return Alert.alert('Falta el nombre', 'Escribe el nombre completo del alumno.');
    editingId ? updateStudent(editingId, clean) : addStudent(clean);
    reset(); load(); refresh();
  };

  const remove = (st) => Alert.alert('Eliminar alumno', `¿Eliminar a ${st.name} de tu lista?`, [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Eliminar', style: 'destructive', onPress: () => { deleteStudent(st.id); if (editingId === st.id) reset(); load(); refresh(); } },
  ]);

  return (
    <View style={s.screen}>
      <View style={s.form}>
        <TextInput style={s.input} placeholder="Nombre del alumno" value={name} onChangeText={setName} />
        <Pressable style={s.btn} onPress={save}><Text style={s.btnText}>{editingId ? 'Guardar' : 'Agregar'}</Text></Pressable>
        {editingId && <Pressable style={[s.btn, s.outline]} onPress={reset}><Text style={[s.btnText, { color: colors.primary }]}>Cancelar</Text></Pressable>}
      </View>
      <FlatList data={list} keyExtractor={i => i.id}
        ListEmptyComponent={<Text style={s.empty}>Escribe un nombre arriba para agregar tu primer alumno.</Text>}
        renderItem={({ item }) => (
          <View style={s.row}>
            <Text style={s.name}>{item.name}</Text>
            <Pressable onPress={() => { setEditingId(item.id); setName(item.name); }}><Text style={s.link}>Editar</Text></Pressable>
            <Pressable onPress={() => remove(item)}><Text style={[s.link, { color: colors.danger }]}>Eliminar</Text></Pressable>
          </View>
        )} />
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, padding: 16 },
  form: { flexDirection: 'row', gap: 8, marginBottom: 12, alignItems: 'center' },
  input: { flex: 1, backgroundColor: '#fff', borderRadius: 8, padding: 12 },
  btn: { backgroundColor: colors.primary, paddingVertical: 12, paddingHorizontal: 14, borderRadius: 8 },
  outline: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary },
  btnText: { color: '#fff', fontWeight: '700' },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 16, backgroundColor: '#fff', padding: 14, borderRadius: 8, marginBottom: 8 },
  name: { flex: 1, fontSize: 16, color: colors.text },
  link: { color: colors.primary, fontWeight: '600' },
});
