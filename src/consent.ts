import Storage from 'expo-sqlite/kv-store';
import { Alert, Linking } from 'react-native';
import { t } from './i18n';

/**
 * Samtykke til at sende etiketbilleder til AI-tjenesten og fakta om scannede vine til vindatabasen.
 * Apple kræver et tydeligt ja, før billedet sendes (App Review Guideline 5.1.2).
 */
// Nyt navn, når teksten ændres, så alle bliver spurgt igen. Det første hed 'scanConsentAt'.
const KEY = 'scanConsentAt2';

/** Privatlivspolitikkens adresse. Er den ikke sat i .env, vises linket ikke. */
const PRIVACY_URL = process.env.EXPO_PUBLIC_PRIVACY_URL;

export const hasPrivacyPolicy = Boolean(PRIVACY_URL);

export function openPrivacyPolicy() {
  if (PRIVACY_URL) Linking.openURL(PRIVACY_URL).catch(() => Alert.alert(t.privacy.linkFailed));
}

export const hasScanConsent = () => Storage.getItemSync(KEY) != null;
export const withdrawScanConsent = () => Storage.removeItemSync(KEY);

/** Spørger kun, hvis brugeren ikke allerede har sagt ja. Et nej gemmes ikke, så man kan ombestemme sig. */
export function ensureScanConsent(): Promise<boolean> {
  if (hasScanConsent()) return Promise.resolve(true);
  return new Promise((resolve) => {
    Alert.alert(t.privacy.consentTitle, t.privacy.consentText, [
      { text: t.privacy.decline, style: 'cancel', onPress: () => resolve(false) },
      ...(PRIVACY_URL
        ? [{ text: t.privacy.readPolicy, onPress: () => { openPrivacyPolicy(); resolve(false); } }]
        : []),
      {
        text: t.privacy.accept,
        onPress: () => {
          Storage.setItemSync(KEY, new Date().toISOString());
          resolve(true);
        },
      },
    ], { cancelable: false });
  });
}
