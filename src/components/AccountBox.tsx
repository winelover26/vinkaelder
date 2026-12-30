import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { t } from '../i18n';
import { colors } from '../theme';
import type { Account } from '../useAccount';

/** Vises under Indsigt: log ind, eller se og styr den konto, der er logget ind. */
export function AccountBox({ account, onLogin }: { account: Account; onLogin: () => void }) {
  const { user, status, sync, signOut, deleteAccount } = account;
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<unknown>, failed: string) {
    setBusy(true);
    try {
      await work();
    } catch (e) {
      console.warn(failed, e);
      Alert.alert(failed, t.account.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  function confirmDelete() {
    Alert.alert(t.account.deleteTitle, t.account.deleteText, [
      { text: t.common.cancel, style: 'cancel' },
      {
        text: t.account.deleteConfirm,
        style: 'destructive',
        onPress: () => run(async () => {
          if (await deleteAccount()) Alert.alert(t.account.deleted);
        }, t.account.deleteFailed),
      },
    ]);
  }

  return (
    <View style={[styles.box, busy && { opacity: 0.5 }]} pointerEvents={busy ? 'none' : 'auto'}>
      <Text style={styles.title}>{t.account.title}</Text>
      {!user ? (
        <>
          <Text style={styles.text}>{t.account.intro}</Text>
          <Button label={t.account.login} onPress={onLogin} primary />
        </>
      ) : (
        <>
          {user.email ? <Text style={styles.email}>{user.email}</Text> : null}
          <Text style={styles.text} accessibilityLiveRegion="polite">{t.account.status[status]}</Text>
          {status === 'error' && <Button label={t.account.retry} onPress={() => { sync(); }} />}
          <Button label={t.account.logout} onPress={() => run(signOut, t.account.logoutFailed)} />
          <Pressable style={styles.link} onPress={confirmDelete} accessibilityRole="button">
            <Text style={styles.danger}>{t.account.delete}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

function Button({ label, onPress, primary }: { label: string; onPress: () => void; primary?: boolean }) {
  return (
    <Pressable style={[styles.btn, primary && { backgroundColor: colors.wine }]} onPress={onPress} accessibilityRole="button">
      <Text style={[styles.btnText, primary && { color: '#fff' }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  box: {
    margin: 16, marginBottom: 0, padding: 16, gap: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 14,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.wine },
  email: { fontSize: 15, fontWeight: '600', color: colors.ink },
  text: { fontSize: 14, lineHeight: 20, color: colors.mute },
  btn: { backgroundColor: colors.soft, borderRadius: 10, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  btnText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  link: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  danger: { fontSize: 14, fontWeight: '600', color: '#a3261d' },
});
