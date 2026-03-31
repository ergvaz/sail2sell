import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
} from 'react-native';
import { router } from 'expo-router';
import { Mail, Lock, User } from 'lucide-react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { useAuthStore } from '@/store/auth';
import { Colors, Spacing, Typography } from '@/constants/theme';

export default function RegisterScreen() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const signUp = useAuthStore((s) => s.signUp);

  const handleRegister = async () => {
    if (!fullName || !email || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    setError('');
    const { error: err } = await signUp(email.trim(), password, fullName.trim());
    setLoading(false);
    if (err) {
      setError(err);
    } else {
      router.replace('/(tabs)');
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.header}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backText}>← Back</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.brand}>
            <View style={styles.logoBox}>
              <Text style={styles.logoText}>S2S</Text>
            </View>
            <Text style={styles.appName}>Join Sail2Sell</Text>
            <Text style={styles.tagline}>Start your sales journey today.</Text>
          </View>

          <View style={styles.form}>
            <Text style={styles.title}>Create account</Text>

            <Input
              label="Full Name"
              value={fullName}
              onChangeText={setFullName}
              placeholder="John Smith"
              autoCapitalize="words"
              leftIcon={<User size={18} color={Colors.textMuted} />}
            />
            <Input
              label="Email"
              value={email}
              onChangeText={setEmail}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Mail size={18} color={Colors.textMuted} />}
            />
            <Input
              label="Password"
              value={password}
              onChangeText={setPassword}
              placeholder="••••••••"
              secureTextEntry
              leftIcon={<Lock size={18} color={Colors.textMuted} />}
            />
            <Input
              label="Confirm Password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              placeholder="••••••••"
              secureTextEntry
              leftIcon={<Lock size={18} color={Colors.textMuted} />}
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button title="Create Account" onPress={handleRegister} loading={loading} size="lg" />

            <Text style={styles.terms}>
              By creating an account you agree to our{' '}
              <Text style={styles.link}>Terms of Service</Text> and{' '}
              <Text style={styles.link}>Privacy Policy</Text>.
            </Text>
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.loginPrompt}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/login')}>
              <Text style={styles.loginLink}>Sign In</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.bg },
  scroll: { flexGrow: 1, padding: Spacing.lg, gap: Spacing.lg },
  header: { paddingTop: Spacing.xs },
  backBtn: { alignSelf: 'flex-start' },
  backText: { ...Typography.body, color: Colors.accent },
  brand: { alignItems: 'center', gap: Spacing.sm },
  logoBox: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: Colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: Colors.accent,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 12,
  },
  logoText: { fontSize: 22, fontWeight: '800', color: Colors.textPrimary },
  appName: { ...Typography.h2, color: Colors.textPrimary },
  tagline: { ...Typography.bodySmall, color: Colors.textSecondary },
  form: { gap: Spacing.md },
  title: { ...Typography.h3, color: Colors.textPrimary },
  error: { ...Typography.bodySmall, color: Colors.danger, textAlign: 'center' },
  terms: { ...Typography.micro, color: Colors.textMuted, textAlign: 'center', lineHeight: 18 },
  link: { color: Colors.accentLight },
  loginRow: { flexDirection: 'row', justifyContent: 'center', paddingBottom: Spacing.lg },
  loginPrompt: { ...Typography.body, color: Colors.textSecondary },
  loginLink: { ...Typography.body, color: Colors.accentLight, fontWeight: '600' },
});
