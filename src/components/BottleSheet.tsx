import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { SafeAreaView, SafeAreaProvider } from 'react-native-safe-area-context';
import { parsePrice, priceToText } from '../format';
import { currencySymbol, t } from '../i18n';
import { colors } from '../theme';
import { inStock, isValidDate, lastPrice, today, type Drink, type Purchase, type Wine } from '../types';
import { DateField, Field, Stepper } from './Fields';
import { Stars } from './Stars';

type Props = {
  wine: Wine;
  mode: 'buy' | 'drink';
  onBuy: (p: Purchase) => void;
  onDrink: (d: Drink, rating: number, notes: string) => void;
  onClose: () => void;
};

/** Lille ark til "Køb flere" og "Drik" på en vin, der allerede findes. */
export function BottleSheet({ wine, mode, onBuy, onDrink, onClose }: Props) {
  const buying = mode === 'buy';
  const stock = inStock(wine);
  const [quantity, setQuantity] = useState(1);
  const [date, setDate] = useState<string | null>(today());
  const [priceText, setPriceText] = useState(priceToText(lastPrice(wine)));
  const [rating, setRating] = useState(wine.rating);
  const [notes, setNotes] = useState(wine.notes);

  function save() {
    if (date && !isValidDate(date)) {
      Alert.alert(t.form.wrongDateTitle, t.form.wrongDateText(today()));
      return;
    }
    if (buying) onBuy({ quantity, price: parsePrice(priceText), bought: date });
    else onDrink({ quantity, drunk: date }, rating, notes.trim());
  }

  return (
    <Modal visible animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }} edges={['bottom']}>
          <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
            <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
              <Text style={styles.title}>{buying ? t.sheet.buyTitle : t.sheet.drinkTitle}</Text>
              <Text style={styles.wine}>{[wine.name, wine.vintage].filter(Boolean).join(' ')}</Text>

              <Stepper label={t.form.quantity} value={quantity} onChange={setQuantity} max={buying ? undefined : stock} />
              <Text style={styles.sum}>
                {buying
                  ? t.sheet.buySummary(stock, stock + quantity)
                  : t.sheet.drinkSummary(stock, stock - quantity)}
              </Text>

              {buying && <Field label={t.form.price(currencySymbol)} value={priceText} onChange={setPriceText} keyboardType="decimal-pad" placeholder="149" />}
              <DateField label={buying ? t.form.bought : t.form.drunk} value={date} onChange={setDate} />

              {!buying && (
                <>
                  <Text style={styles.label}>{t.form.stars}</Text>
                  <Stars value={rating} onChange={setRating} size={32} />
                  <Field label={t.form.notes} value={notes} onChange={setNotes} multiline placeholder={t.form.notesPlaceholder} />
                </>
              )}

              <Pressable style={styles.saveBtn} onPress={save}>
                <Text style={styles.saveText}>{buying ? t.sheet.add(quantity) : t.sheet.cheers}</Text>
              </Pressable>
              <Pressable style={styles.cancelBtn} onPress={onClose}>
                <Text style={styles.cancelText}>{t.common.cancel}</Text>
              </Pressable>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </SafeAreaProvider>
    </Modal>
  );
}

const styles = StyleSheet.create({
  form: { padding: 18, paddingTop: 28, gap: 14, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: colors.wine, fontFamily: 'Georgia' },
  wine: { fontSize: 17, fontWeight: '600', color: colors.ink },
  sum: { backgroundColor: colors.soft, borderRadius: 10, padding: 12, color: colors.ink, fontSize: 15 },
  label: { fontSize: 14, fontWeight: '600', color: colors.mute },
  saveBtn: { backgroundColor: colors.accent, borderRadius: 12, minHeight: 52, justifyContent: 'center', alignItems: 'center', marginTop: 8 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  cancelBtn: { minHeight: 44, justifyContent: 'center', alignItems: 'center' },
  cancelText: { color: colors.mute, fontSize: 16, fontWeight: '600' },
});
