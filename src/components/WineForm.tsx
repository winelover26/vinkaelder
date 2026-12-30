import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scanLabel, scanningEnabled } from '../ai';
import { shareScannedWine } from '../catalog';
import { ensureScanConsent } from '../consent';
import { splitRegion } from '../countries';
import { parsePrice, priceToText } from '../format';
import { currencySymbol, t } from '../i18n';
import { colors } from '../theme';
import { WINE_TYPES, emptyWine, inStock, isValidDate, today, type Drink, type WineInput } from '../types';
import { CountryField } from './CountryField';
import { DateField, Field, Stepper, fieldStyles } from './Fields';
import { Stars } from './Stars';

type Props = {
  visible: boolean;
  initial: WineInput | null;
  isEdit: boolean;
  startWithScan?: boolean;
  onSave: (w: WineInput) => void;
  onClose: () => void;
};

/** Et køb, mens det redigeres: prisen er tekst, så man kan skrive komma. */
type PurchaseDraft = { quantity: number; priceText: string; bought: string | null };

/** Gør fotoet mindre (længste side 1568 px), så scanningen er hurtigere og billigere. */
async function shrinkPhoto(photo: ImagePicker.ImagePickerAsset): Promise<string> {
  const context = ImageManipulator.manipulate(photo.uri);
  if (Math.max(photo.width, photo.height) > 1568) {
    context.resize(photo.width >= photo.height ? { width: 1568 } : { height: 1568 });
  }
  const image = await context.renderAsync();
  const { base64 } = await image.saveAsync({ format: SaveFormat.JPEG, compress: 0.8, base64: true });
  if (!base64) throw new Error('Billedet kunne ikke læses.');
  return base64;
}

export function WineForm({ visible, initial, isEdit, startWithScan, onSave, onClose }: Props) {
  const [w, setW] = useState<WineInput>(emptyWine());
  const [purchases, setPurchases] = useState<PurchaseDraft[]>([]);
  const [drinks, setDrinks] = useState<Drink[]>([]);
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState('');
  const [scanned, setScanned] = useState(false);

  useEffect(() => {
    if (!visible) return;
    const start = initial ?? emptyWine();
    setW(start);
    setPurchases(start.purchases.map((p) => ({ quantity: p.quantity, priceText: priceToText(p.price), bought: p.bought })));
    setDrinks(start.drinks);
    setScanNote('');
    setScanned(false);
    if (startWithScan) scan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const set = <K extends keyof WineInput>(key: K, value: WineInput[K]) =>
    setW((prev) => ({ ...prev, [key]: value }));

  const changePurchase = (i: number, patch: Partial<PurchaseDraft>) =>
    setPurchases((list) => list.map((p, n) => (n === i ? { ...p, ...patch } : p)));
  const changeDrink = (i: number, patch: Partial<Drink>) =>
    setDrinks((list) => list.map((d, n) => (n === i ? { ...d, ...patch } : d)));

  async function scan() {
    if (!scanningEnabled) {
      Alert.alert(t.scan.notReadyTitle, t.scan.notReadyText);
      return;
    }
    const fillInYourself = () => setScanNote(isEdit ? '' : t.scan.fillIn);
    if (!(await ensureScanConsent())) return fillInYourself();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      fillInYourself();
      Alert.alert(t.scan.noCameraTitle, t.scan.noCameraText);
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 1 });
    const photo = result.canceled ? null : result.assets[0];
    if (!photo) return fillInYourself();

    setScanning(true);
    setScanNote(t.scan.reading);
    try {
      const r = await scanLabel(await shrinkPhoto(photo));
      if (!r.name) {
        setScanNote(t.scan.unreadable);
        return;
      }
      setW((prev) => ({
        ...prev,
        name: prev.name || r.name,
        producer: prev.producer || r.producer,
        vintage: prev.vintage || r.vintage,
        grape: prev.grape || r.grape,
        country: prev.country || r.country,
        region: prev.region || r.region,
        type: r.type || prev.type,
      }));
      setScanned(true);
      setScanNote(t.scan.done);
    } catch {
      setScanNote(t.scan.failed);
    } finally {
      setScanning(false);
    }
  }

  function save() {
    if (!w.name.trim()) {
      Alert.alert(t.form.missingNameTitle, t.form.missingNameText);
      return;
    }
    const dates = [...purchases.map((p) => p.bought), ...drinks.map((d) => d.drunk)];
    for (const d of dates) {
      if (d && !isValidDate(d)) {
        Alert.alert(t.form.wrongDateTitle, t.form.wrongDateText(today()));
        return;
      }
    }
    const bottles = {
      purchases: purchases.map((p) => ({ quantity: p.quantity, price: parsePrice(p.priceText), bought: p.bought || null })),
      drinks,
    };
    if (inStock(bottles) < 0) {
      Alert.alert(t.form.wrongCountTitle, t.form.wrongCountText);
      return;
    }
    const wine: WineInput = {
      ...w,
      name: w.name.trim(),
      producer: w.producer.trim(),
      vintage: w.vintage.trim(),
      grape: w.grape.trim(),
      // Mangler landet, findes det ud fra området, fx "Piemonte, Italien" eller "Barolo".
      ...(w.country ? { region: w.region.trim() } : splitRegion(w.region)),
      notes: w.notes.trim(),
      ...bottles,
    };
    onSave(wine);
    if (scanned) {
      setScanned(false); // Tryk to gange må ikke tælle som to bekræftelser.
      shareScannedWine(wine);
    }
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={styles.headerBtn}>{t.common.cancel}</Text></Pressable>
          <Text style={styles.title}>{isEdit ? t.form.editWine : t.form.newWine}</Text>
          <Pressable onPress={save} hitSlop={10}><Text style={[styles.headerBtn, { fontWeight: '700' }]}>{t.common.save}</Text></Pressable>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <Pressable style={styles.scanBtn} onPress={scan} disabled={scanning}>
              {scanning ? <ActivityIndicator color={colors.wine} /> : null}
              <Text style={styles.scanText}>{scanning ? t.scan.reading : t.form.scan}</Text>
            </Pressable>
            {scanNote && !scanning ? <Text style={styles.scanNote}>{scanNote}</Text> : null}

            <Field label={t.form.name} value={w.name} onChange={(v) => set('name', v)} placeholder={t.form.namePlaceholder} />
            <Field label={t.form.producer} value={w.producer} onChange={(v) => set('producer', v)} />
            <Field label={t.form.vintage} value={w.vintage} onChange={(v) => set('vintage', v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="2019" />

            <Text style={fieldStyles.label}>{t.form.type}</Text>
            <View style={styles.chips}>
              {WINE_TYPES.map((type) => (
                <Pressable key={type} onPress={() => set('type', type)} style={[styles.chip, w.type === type && styles.chipOn]}>
                  <Text style={[styles.chipText, w.type === type && { color: '#fff' }]}>{t.types[type]}</Text>
                </Pressable>
              ))}
            </View>

            <Field label={t.form.grape} value={w.grape} onChange={(v) => set('grape', v)} />
            <CountryField value={w.country} onChange={(v) => set('country', v)} />
            <Field label={t.form.region} value={w.region} onChange={(v) => set('region', v)} placeholder={t.form.regionPlaceholder} />

            {purchases.map((p, i) => (
              <View key={i} style={styles.group}>
                <GroupHeader
                  title={purchases.length > 1 ? t.form.purchaseNumber(i + 1) : t.form.purchase}
                  onRemove={purchases.length > 1 ? () => setPurchases((list) => list.filter((_, n) => n !== i)) : undefined}
                />
                <Stepper label={t.form.quantity} value={p.quantity} onChange={(quantity) => changePurchase(i, { quantity })} />
                <Field label={t.form.price(currencySymbol)} value={p.priceText} onChange={(priceText) => changePurchase(i, { priceText })} keyboardType="decimal-pad" placeholder="149" />
                <DateField label={t.form.bought} value={p.bought} onChange={(bought) => changePurchase(i, { bought })} />
              </View>
            ))}
            {isEdit && (
              <AddButton
                text={t.form.addPurchase}
                onPress={() => setPurchases((list) => [...list, { quantity: 1, priceText: list.at(-1)?.priceText ?? '', bought: today() }])}
              />
            )}

            {drinks.map((d, i) => (
              <View key={i} style={styles.group}>
                <GroupHeader title={t.form.drunk} onRemove={() => setDrinks((list) => list.filter((_, n) => n !== i))} />
                <Stepper label={t.form.quantity} value={d.quantity} onChange={(quantity) => changeDrink(i, { quantity })} />
                <DateField label={t.form.date} value={d.drunk} onChange={(drunk) => changeDrink(i, { drunk })} />
              </View>
            ))}
            <AddButton text={t.form.addDrunk} onPress={() => setDrinks((list) => [...list, { quantity: 1, drunk: today() }])} />

            <Text style={fieldStyles.label}>{t.form.stars}</Text>
            <Stars value={w.rating} onChange={(v) => set('rating', v)} size={32} />

            <Field label={t.form.notes} value={w.notes} onChange={(v) => set('notes', v)} multiline placeholder={t.form.notesPlaceholder} />

            <Pressable style={styles.saveBtn} onPress={save}>
              <Text style={styles.saveText}>{t.form.saveWine}</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function GroupHeader({ title, onRemove }: { title: string; onRemove?: () => void }) {
  return (
    <View style={styles.groupHeader}>
      <Text style={styles.groupTitle}>{title}</Text>
      {onRemove ? <Pressable onPress={onRemove} hitSlop={10}><Text style={styles.remove}>{t.common.remove}</Text></Pressable> : null}
    </View>
  );
}

function AddButton({ text, onPress }: { text: string; onPress: () => void }) {
  return (
    <Pressable style={[fieldStyles.smallBtn, { alignItems: 'center' }]} onPress={onPress}>
      <Text style={fieldStyles.btnText}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingVertical: 14,
    backgroundColor: colors.wine,
  },
  headerBtn: { color: '#fff', fontSize: 16 },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
  form: { padding: 18, gap: 12, paddingBottom: 40 },
  scanBtn: {
    flexDirection: 'row',
    gap: 10,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: colors.cream,
    borderRadius: 12,
    minHeight: 52,
  },
  scanText: { fontSize: 16, fontWeight: '700', color: colors.wine },
  scanNote: { backgroundColor: colors.soft, borderRadius: 10, padding: 10, color: colors.ink },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center', backgroundColor: colors.soft },
  chipOn: { backgroundColor: colors.wine },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  group: { borderWidth: 1, borderColor: colors.line, borderRadius: 12, padding: 12, gap: 10 },
  groupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  groupTitle: { fontSize: 16, fontWeight: '700', color: colors.wine },
  remove: { fontSize: 14, fontWeight: '600', color: colors.wine },
  saveBtn: { backgroundColor: colors.wine, borderRadius: 12, minHeight: 52, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
