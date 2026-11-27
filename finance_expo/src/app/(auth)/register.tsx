import { Link } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';

import { AppText as Text } from '@/components/ui/app-text';
import { Button } from '@/components/ui/button';
import { TextField } from '@/components/ui/text-field';
import { useAuth } from '@/context/auth-context';
import { usePreferences } from '@/context/preferences-context';
import { getErrorMessage } from '@/utils/errors';
import { Alert } from '@/services/app-alert';

export default function RegisterScreen() {
  const { signUp } = useAuth();
  const { accent } = usePreferences();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string; confirm?: string }>({});

  function validate() {
    const next: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    if (password !== confirm) next.confirm = 'Passwords do not match.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleRegister() {
    if (!validate() || loading) return;
    setLoading(true);
    try {
      await signUp(email.trim(), password, name.trim() || undefined);
    } catch (error) {
      Alert.alert('Registration failed', getErrorMessage(error, 'Could not create your account.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-slate-50 dark:bg-black">
      <View className="flex-1 justify-center gap-6 px-6">
        <View className="gap-2">
          <Text className="text-3xl font-semibold text-slate-900 dark:text-white">Create account</Text>
          <Text className="text-base text-slate-500 dark:text-zinc-400">
            Your password is hashed and stored by the backend. This app only keeps a JWT in SecureStore.
          </Text>
        </View>

        <TextField label="Name" value={name} onChangeText={setName} autoComplete="name" placeholder="Optional" />
        <TextField
          label="Email"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
        />
        <TextField
          label="Password"
          secureTextEntry
          autoComplete="new-password"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
        />
        <TextField
          label="Confirm password"
          secureTextEntry
          value={confirm}
          onChangeText={setConfirm}
          error={errors.confirm}
        />

        <Button title="Create account" loading={loading} onPress={() => void handleRegister()} />

        <Text className="text-center text-slate-500">
          Already have an account?{' '}
          <Link href="/(auth)/login" style={{ color: accent }} className="font-semibold">
            Sign in
          </Link>
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}
