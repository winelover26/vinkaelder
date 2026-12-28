import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { hasPrivacyPolicy, hasScanConsent, openPrivacyPolicy, withdrawScanConsent } from '../consent';
import { t } from '../i18n';
import { colors } from '../theme';

/** Vises nederst under Indsigt: hvad der sendes, og mulighed for at trække samtykket tilbage. */
export function PrivacyBox() {
  const [allowed, setAllowed] = useState(hasScanConsent);

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{t.privacy.title}</Text>
      <Text style={styles.text}>{allowed ? t.privacy.statusOn : t.privacy.statusOff}</Text>
      {allowed && (
        <Pressable
          style={styles.btn}
          accessibilityRole="button"
          onPress={() => {
            withdrawScanConsent();
            setAllowed(false);
          }}
        >
          <Text style={styles.btnText}>{t.privacy.withdraw}</Text>
        </Pressable>
      )}
      {hasPrivacyPolicy && (
        <Pressable style={styles.btn} accessibilityRole="link" onPress={openPrivacyPolicy}>
          <Text style={styles.btnText}>{t.privacy.readPolicy}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    margin: 16, padding: 16, gap: 10, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 14,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.wine },
  text: { fontSize: 14, lineHeight: 20, color: colors.mute },
  btn: { backgroundColor: colors.soft, borderRadius: 10, paddingHorizontal: 14, minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  btnText: { fontSize: 14, fontWeight: '600', color: colors.ink },
});
