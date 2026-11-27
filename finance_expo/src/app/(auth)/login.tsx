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

export default function LoginScreen() {
  const { signIn } = useAuth();
  const { accent } = usePreferences();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  function validate() {
    const next: typeof errors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email.';
    if (password.length < 6) next.password = 'Password must be at least 6 characters.';
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleLogin() {
    if (!validate() || loading) return;
    setLoading(true);
    try {
      await signIn(email.trim(), password);
    } catch (error) {
      Alert.alert('Login failed', getErrorMessage(error, 'Check your email and password.'));
    } finally {
      setLoading(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1 bg-slate-50 dark:bg-black">
      <View className="flex-1 justify-center gap-6 px-6">
        <View className="gap-2">
          <Text className="text-3xl font-semibold text-slate-900 dark:text-white">Welcome back</Text>
          <Text className="text-base text-slate-500 dark:text-zinc-400">
            Sign in to track income, expenses, and budgets.
          </Text>
        </View>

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
          autoComplete="password"
          value={password}
          onChangeText={setPassword}
          error={errors.password}
        />

        <Button title="Sign in" loading={loading} onPress={() => void handleLogin()} />

        <Text className="text-center text-slate-500">
          No account yet?{' '}
          <Link href="/(auth)/register" style={{ color: accent }} className="font-semibold">
            Create one
          </Link>
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}
