import { useNavigation } from '@react-navigation/native';
import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Button } from '../components/Button';
import { ScreenScaffold } from '../components/ScreenScaffold';
import { TextField } from '../components/TextField';
import { useTheme } from '../components/ThemeProvider';
import type { AuthStackParamList } from '../navigation/types';
import { useAuth } from '../services/AuthContext';

function friendlyRegisterMessage(code?: string): string {
  switch (code) {
    case 'auth/email-already-in-use':
      return 'That email already has an account.';
    case 'auth/invalid-email':
      return 'That email looks invalid.';
    case 'auth/weak-password':
      return 'Use a stronger password (at least 6 characters).';
    default:
      return 'Something went wrong. Try again.';
  }
}

export default function RegisterScreen() {
  const { colors, fonts } = useTheme();
  const { signUp } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!email.trim()) {
      setError('Enter a valid email.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setBusy(true);
    try {
      await signUp(email, password);
    } catch (e: unknown) {
      const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: string }).code) : '';
      setError(friendlyRegisterMessage(code || undefined));
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScreenScaffold scroll contentStyle={{ paddingTop: 28 }}>
      <Text style={[styles.brand, { color: colors.primary, fontFamily: fonts.bodyMedium }]}>
        BYTRA PLAN
      </Text>
      <Text style={[styles.title, { color: colors.text, fontFamily: fonts.displayBold }]}>
        Join privately
      </Text>
      <Text style={[styles.lead, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Curate tasks with refined deadlines and discreet reminders.
      </Text>
      {error ? (
        <Text style={[styles.banner, { color: colors.danger, fontFamily: fonts.bodyMedium }]}>
          {error}
        </Text>
      ) : null}
      <TextField
        label="Email"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        value={email}
        onChangeText={setEmail}
      />
      <TextField
        label="Password"
        secureTextEntry
        autoComplete="new-password"
        value={password}
        onChangeText={setPassword}
      />
      <TextField
        label="Confirm password"
        secureTextEntry
        value={confirm}
        onChangeText={setConfirm}
      />
      <View style={{ marginTop: 4 }} />
      <Button label="Register" onPress={submit} loading={busy} disabled={busy} />
      <View style={styles.row}>
        <Text style={[styles.muted, { color: colors.textMuted, fontFamily: fonts.body }]}>
          Already a member?
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Login')}>
          <Text style={[styles.link, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
            {' '}
            Sign in
          </Text>
        </TouchableOpacity>
      </View>
    </ScreenScaffold>
  );
}

const styles = StyleSheet.create({
  brand: {
    fontSize: 11,
    letterSpacing: 4,
    marginBottom: 20,
  },
  title: { fontSize: 34, marginBottom: 10, letterSpacing: -0.6, lineHeight: 40 },
  lead: { fontSize: 16, marginBottom: 26, lineHeight: 24 },
  banner: { marginBottom: 14, fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 22,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  muted: { fontSize: 15 },
  link: { fontSize: 15 },
});
