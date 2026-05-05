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

function friendlyAuthMessage(code?: string): string {
  switch (code) {
    case 'auth/invalid-email':
      return 'That email looks invalid.';
    case 'auth/user-disabled':
      return 'This account is disabled.';
    case 'auth/user-not-found':
      return 'No account matches that email.';
    case 'auth/wrong-password':
      return 'Incorrect password.';
    case 'auth/invalid-credential':
      return 'Invalid email or password.';
    default:
      return 'Something went wrong. Try again.';
  }
}

export default function LoginScreen() {
  const { colors, fonts } = useTheme();
  const { signIn } = useAuth();
  const navigation =
    useNavigation<NativeStackNavigationProp<AuthStackParamList>>();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setBusy(true);
    try {
      await signIn(email, password);
    } catch (e: unknown) {
      const code = e && typeof e === 'object' && 'code' in e ? String((e as { code: string }).code) : '';
      setError(friendlyAuthMessage(code || undefined));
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
        Welcome back
      </Text>
      <Text style={[styles.lead, { color: colors.textMuted, fontFamily: fonts.body }]}>
        Sign in to your private planning space.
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
        autoComplete="password"
        value={password}
        onChangeText={setPassword}
      />
      <View style={{ marginTop: 8 }} />
      <Button label="Sign in" onPress={submit} loading={busy} disabled={busy} />
      <View style={styles.row}>
        <Text style={[styles.muted, { color: colors.textMuted, fontFamily: fonts.body }]}>
          New guest?
        </Text>
        <TouchableOpacity onPress={() => navigation.navigate('Register')}>
          <Text style={[styles.link, { color: colors.primary, fontFamily: fonts.bodySemiBold }]}>
            {' '}
            Create account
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
  title: { fontSize: 36, marginBottom: 10, letterSpacing: -0.8, lineHeight: 42 },
  lead: { fontSize: 16, marginBottom: 28, lineHeight: 24 },
  banner: { marginBottom: 14, fontSize: 14, lineHeight: 20 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 24,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  muted: { fontSize: 15 },
  link: { fontSize: 15 },
});
