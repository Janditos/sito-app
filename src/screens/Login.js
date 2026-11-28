import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, ActivityIndicator } from 'react-native';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../firebase';
import { colors } from '../theme';

const MESSAGES = {
  'auth/invalid-credential': 'Correo o contraseña incorrectos.',
  'auth/invalid-email': 'Escribe un correo válido.',
  'auth/weak-password': 'La contraseña debe tener al menos 6 caracteres.',
  'auth/email-already-in-use': 'Ese correo ya tiene una cuenta. Inicia sesión.',
  'auth/network-request-failed': 'Sin conexión. Necesitas internet para iniciar sesión la primera vez.',
};

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const go = async (create) => {
    setBusy(true); setError('');
    try {
      const fn = create ? createUserWithEmailAndPassword : signInWithEmailAndPassword;
      await fn(auth, email.trim(), password);
    } catch (e) { setError(MESSAGES[e.code] ?? 'No se pudo completar. Intenta de nuevo.'); }
    setBusy(false);
  };

  return (
    <View style={s.screen}>
      <Text style={s.brand}>SITO</Text>
      <Text style={s.sub}>Asistencia e incidencias, con o sin Wi-Fi</Text>
      <TextInput style={s.input} placeholder="Correo institucional" autoCapitalize="none"
        keyboardType="email-address" value={email} onChangeText={setEmail} />
      <TextInput style={s.input} placeholder="Contraseña" secureTextEntry value={password} onChangeText={setPassword} />
      {!!error && <Text style={s.error}>{error}</Text>}
      {busy ? <ActivityIndicator color={colors.primary} /> : (<>
        <Pressable style={s.btn} onPress={() => go(false)}><Text style={s.btnText}>Iniciar sesión</Text></Pressable>
        <Pressable style={[s.btn, s.outline]} onPress={() => go(true)}><Text style={[s.btnText, { color: colors.primary }]}>Crear cuenta</Text></Pressable>
      </>)}
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg, justifyContent: 'center', padding: 24 },
  brand: { fontSize: 40, fontWeight: '800', color: colors.primary },
  sub: { color: colors.muted, marginBottom: 24 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 10 },
  error: { color: colors.danger, marginBottom: 10 },
  btn: { backgroundColor: colors.primary, padding: 16, borderRadius: 8, alignItems: 'center', marginBottom: 8 },
  outline: { backgroundColor: '#fff', borderWidth: 1, borderColor: colors.primary },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 16 },
});
