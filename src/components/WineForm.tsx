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
  TextInput,
  View,
} from 'react-native';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as ImagePicker from 'expo-image-picker';
import { SafeAreaView } from 'react-native-safe-area-context';
import { scanLabel, scanningEnabled } from '../ai';
import { colors } from '../theme';
import { WINE_TYPES, emptyWine, isValidDate, today, type WineInput } from '../types';
import { Stars } from './Stars';

type Props = {
  visible: boolean;
  initial: WineInput | null;
  isEdit: boolean;
  startWithScan?: boolean;
  onSave: (w: WineInput) => void;
  onClose: () => void;
};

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
  const [priceText, setPriceText] = useState('');
  const [scanning, setScanning] = useState(false);
  const [scanNote, setScanNote] = useState('');

  useEffect(() => {
    if (!visible) return;
    const start = initial ?? emptyWine();
    setW(start);
    setPriceText(start.price != null ? String(start.price).replace('.', ',') : '');
    setScanNote('');
    if (startWithScan) scan();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const set = <K extends keyof WineInput>(key: K, value: WineInput[K]) =>
    setW((prev) => ({ ...prev, [key]: value }));

  async function scan() {
    if (!scanningEnabled) {
      Alert.alert('Kommer snart', 'Etiket-scanning med AI sættes op i næste trin. Udfyld felterne selv indtil da.');
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Kameraet er slået fra', 'Giv Vinkælder adgang til kameraet i Indstillinger for at scanne etiketter.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: 'images', quality: 1 });
    const photo = result.canceled ? null : result.assets[0];
    if (!photo) return;

    setScanning(true);
    setScanNote('Læser etiketten…');
    try {
      const r = await scanLabel(await shrinkPhoto(photo));
      if (!r.name) {
        setScanNote('Jeg kunne ikke læse en etiket. Prøv et skarpere billede, eller udfyld selv.');
        return;
      }
      setW((prev) => ({
        ...prev,
        name: prev.name || r.name,
        producer: prev.producer || r.producer,
        vintage: prev.vintage || r.vintage,
        grape: prev.grape || r.grape,
        region: prev.region || r.region,
        type: r.type || prev.type,
      }));
      setScanNote('✓ Udfyldt fra etiketten. Tjek felterne, og tilføj prisen.');
    } catch (e) {
      setScanNote('Scanningen mislykkedes. Udfyld felterne selv.');
    } finally {
      setScanning(false);
    }
  }

  function save() {
    if (!w.name.trim()) {
      Alert.alert('Mangler navn', 'Giv vinen et navn.');
      return;
    }
    for (const [label, d] of [['Købt', w.bought], ['Drukket', w.drunk]] as const) {
      if (d && !isValidDate(d)) {
        Alert.alert('Forkert dato', `${label}-datoen skal skrives som ÅÅÅÅ-MM-DD, f.eks. ${today()}.`);
        return;
      }
    }
    const price = priceText.trim() ? parseFloat(priceText.replace(/\./g, '').replace(',', '.')) : null;
    onSave({
      ...w,
      name: w.name.trim(),
      producer: w.producer.trim(),
      vintage: w.vintage.trim(),
      grape: w.grape.trim(),
      region: w.region.trim(),
      notes: w.notes.trim(),
      price: price != null && !isNaN(price) ? price : null,
      bought: w.bought || null,
      drunk: w.drunk || null,
    });
  }

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }} edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Pressable onPress={onClose} hitSlop={10}><Text style={styles.headerBtn}>Annullér</Text></Pressable>
          <Text style={styles.title}>{isEdit ? 'Redigér vin' : 'Ny vin'}</Text>
          <Pressable onPress={save} hitSlop={10}><Text style={[styles.headerBtn, { fontWeight: '700' }]}>Gem</Text></Pressable>
        </View>

        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
            <Pressable style={styles.scanBtn} onPress={scan} disabled={scanning}>
              {scanning ? <ActivityIndicator color={colors.wine} /> : null}
              <Text style={styles.scanText}>{scanning ? 'Læser etiketten…' : 'Scan etiket med kameraet'}</Text>
            </Pressable>
            {scanNote && !scanning ? <Text style={styles.scanNote}>{scanNote}</Text> : null}

            <Field label="Navn" value={w.name} onChange={(v) => set('name', v)} placeholder="F.eks. Barolo Cannubi" />
            <Field label="Producent" value={w.producer} onChange={(v) => set('producer', v)} />
            <Field label="Årgang" value={w.vintage} onChange={(v) => set('vintage', v.replace(/\D/g, '').slice(0, 4))} keyboardType="number-pad" placeholder="2019" />

            <Text style={styles.label}>Type</Text>
            <View style={styles.chips}>
              {WINE_TYPES.map((t) => (
                <Pressable key={t} onPress={() => set('type', t)} style={[styles.chip, w.type === t && styles.chipOn]}>
                  <Text style={[styles.chipText, w.type === t && { color: '#fff' }]}>{t}</Text>
                </Pressable>
              ))}
            </View>

            <Field label="Drue" value={w.grape} onChange={(v) => set('grape', v)} />
            <Field label="Land / region" value={w.region} onChange={(v) => set('region', v)} placeholder="Italien, Piemonte" />
            <Field label="Pris (kr.)" value={priceText} onChange={setPriceText} keyboardType="decimal-pad" placeholder="149" />

            <DateField label="Købt" value={w.bought} onChange={(v) => set('bought', v)} />
            <DateField label="Drukket" value={w.drunk} onChange={(v) => set('drunk', v)} />

            <Text style={styles.label}>Stjerner</Text>
            <Stars value={w.rating} onChange={(v) => set('rating', v)} size={32} />

            <Field label="Noter" value={w.notes} onChange={(v) => set('notes', v)} multiline placeholder="Smag, anledning, hvem du drak den med…" />

            <Pressable style={styles.saveBtn} onPress={save}>
              <Text style={styles.saveText}>Gem vin</Text>
            </Pressable>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Modal>
  );
}

function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad';
  multiline?: boolean;
}) {
  return (
    <View>
      <Text style={styles.label}>{props.label}</Text>
      <TextInput
        style={[styles.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }]}
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor="#b9a8ae"
        keyboardType={props.keyboardType ?? 'default'}
        multiline={props.multiline}
      />
    </View>
  );
}

function DateField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <View>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.dateRow}>
        <TextInput
          style={[styles.input, { flex: 1 }]}
          value={value ?? ''}
          onChangeText={(v) => onChange(v || null)}
          placeholder="ÅÅÅÅ-MM-DD"
          placeholderTextColor="#b9a8ae"
          keyboardType="numbers-and-punctuation"
        />
        <Pressable style={styles.smallBtn} onPress={() => onChange(today())}><Text style={styles.chipText}>I dag</Text></Pressable>
        {value ? <Pressable style={styles.smallBtn} onPress={() => onChange(null)}><Text style={styles.chipText}>Ryd</Text></Pressable> : null}
      </View>
    </View>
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
    backgroundColor: colors.gold,
    borderRadius: 12,
    minHeight: 52,
  },
  scanText: { fontSize: 16, fontWeight: '700', color: '#2a1408' },
  scanNote: { backgroundColor: colors.soft, borderRadius: 10, padding: 10, color: colors.ink },
  label: { fontSize: 14, fontWeight: '600', color: colors.mute, marginBottom: 4 },
  input: {
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.bg,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 16,
    minHeight: 44,
    color: colors.ink,
  },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderRadius: 20, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center', backgroundColor: colors.soft },
  chipOn: { backgroundColor: colors.wine },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  dateRow: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  smallBtn: { backgroundColor: colors.soft, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  saveBtn: { backgroundColor: colors.accent, borderRadius: 12, minHeight: 52, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '700' },
});
