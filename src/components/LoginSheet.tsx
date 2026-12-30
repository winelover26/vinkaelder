import { AppleAuthenticationButton, AppleAuthenticationButtonStyle, AppleAuthenticationButtonType } from 'expo-apple-authentication';
import { useState } from 'react';
import {
  ActivityIndicator, Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { sendEmailCode, signInWithApple, signInWithGoogle, verifyEmailCode } from '../cloud';
import { hasPrivacyPolicy, openPrivacyPolicy } from '../consent';
import { t } from '../i18n';
import { colors } from '../theme';
import { fieldStyles } from './Fields';

/** Log ind med Apple, Google eller en kode på mail. Kontoen oprettes automatisk første gang. */
export function LoginSheet({ onClose }: { onClose: () => void }) {
  const [email, setEmail] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);

  /** Kører ét login-trin. Lukker arket, når brugeren er logget ind. */
  async function run(step: () => Promise<boolean>, failed: string) {
    if (busy) return;
    setBusy(true);
    try {
      if (await step()) {
        onClose();
        return;
      }
    } catch (e) {
      console.warn('Login mislykkedes:', e);
      Alert.alert(failed, t.account.tryAgain);
    }
    setBusy(false);
  }

  const address = email.trim();
  const emailOk = /^\S+@\S+\.\S+$/.test(address);
  const codeOk = /^\d{6,10}$/.test(code);

  const sendCode = () => run(async () => {
    await sendEmailCode(address);
    setSentTo(address);
    return false;
  }, t.login.sendFailed);

  const verify = () => run(async () => {
    await verifyEmailCode(sentTo ?? '', code);
    return true;
  }, t.login.wrongCode);

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }} edges={['bottom']}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
              <Text style={styles.title}>{t.login.title}</Text>

              {sentTo ? (
                <>
                  <Text style={styles.text}>{t.login.codeSent(sentTo)}</Text>
                  <TextInput
                    style={[fieldStyles.input, styles.code]}
                    value={code}
                    onChangeText={(v) => setCode(v.replace(/\D/g, ''))}
                    accessibilityLabel={t.login.code}
                    placeholder={t.login.code}
                    placeholderTextColor="#a3958f"
                    keyboardType="number-pad"
                    textContentType="oneTimeCode"
                    autoComplete="one-time-code"
                    maxLength={10}
                    autoFocus
                  />
                  <MainButton label={t.account.login} onPress={verify} disabled={!codeOk || busy} />
                  <Pressable style={styles.link} onPress={() => { setSentTo(null); setCode(''); }} disabled={busy} accessibilityRole="button">
                    <Text style={styles.linkText}>{t.login.otherEmail}</Text>
                  </Pressable>
                </>
              ) : (
                <>
                  <Text style={styles.text}>{t.login.intro}</Text>
                  {Platform.OS === 'ios' && (
                    <AppleAuthenticationButton
                      buttonType={AppleAuthenticationButtonType.CONTINUE}
                      buttonStyle={AppleAuthenticationButtonStyle.BLACK}
                      cornerRadius={12}
                      style={{ height: 50 }}
                      onPress={() => run(signInWithApple, t.login.failed)}
                    />
                  )}
                  <Pressable
                    style={styles.google}
                    onPress={() => run(signInWithGoogle, t.login.failed)}
                    disabled={busy}
                    accessibilityRole="button"
                  >
                    <Text style={styles.googleText}>{t.login.google}</Text>
                  </Pressable>

                  <Text style={styles.or}>{t.login.or}</Text>
                  <TextInput
                    style={fieldStyles.input}
                    value={email}
                    onChangeText={setEmail}
                    accessibilityLabel={t.login.email}
                    placeholder={t.login.email}
                    placeholderTextColor="#a3958f"
                    keyboardType="email-address"
                    textContentType="emailAddress"
                    autoComplete="email"
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <MainButton label={t.login.sendCode} onPress={sendCode} disabled={!emailOk || busy} />
                </>
              )}

              {busy && <ActivityIndicator color={colors.wine} />}
              {hasPrivacyPolicy && (
                <Pressable style={styles.link} onPress={openPrivacyPolicy} accessibilityRole="link">
                  <Text style={styles.linkText}>{t.privacy.readPolicy}</Text>
                </Pressable>
              )}
              <Pressable style={styles.link} onPress={onClose} accessibilityRole="button">
                <Text style={styles.linkText}>{t.common.cancel}</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

function MainButton({ label, onPress, disabled }: { label: string; onPress: () => void; disabled: boolean }) {
  return (
    <Pressable
      style={[styles.main, disabled && { opacity: 0.4 }]}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
    >
      <Text style={styles.mainText}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  form: { padding: 18, paddingTop: 28, gap: 14, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: colors.wine, fontFamily: 'Georgia' },
  text: { fontSize: 15, lineHeight: 21, color: colors.mute },
  google: { height: 50, borderRadius: 12, borderWidth: 1, borderColor: '#747775', backgroundColor: '#fff', justifyContent: 'center', alignItems: 'center' },
  googleText: { fontSize: 18, fontWeight: '600', color: '#1f1f1f' },
  or: { textAlign: 'center', color: colors.mute, fontSize: 14 },
  code: { fontSize: 24, textAlign: 'center', letterSpacing: 4 },
  main: { backgroundColor: colors.wine, borderRadius: 12, minHeight: 50, justifyContent: 'center', alignItems: 'center' },
  mainText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  link: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  linkText: { color: colors.mute, fontSize: 15, fontWeight: '600' },
});
