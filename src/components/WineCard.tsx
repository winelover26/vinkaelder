import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, formatPrice } from '../format';
import { countryLabel, t } from '../i18n';
import { colors } from '../theme';
import {
  TYPE_COLORS, averagePrice, bottlesDrunk, inStock, lastBought, lastDrunk, type Wine,
} from '../types';
import { Stars } from './Stars';

type Props = {
  wine: Wine;
  onEdit: () => void;
  onBuy: () => void;
  onDrink: () => void;
  onDelete: () => void;
};

export function WineCard({ wine: w, onEdit, onBuy, onDrink, onDelete }: Props) {
  const meta = [w.producer, w.grape, w.region, countryLabel(w.country)].filter(Boolean).join(' · ');
  const stock = inStock(w);
  const drunk = bottlesDrunk(w);
  const price = averagePrice(w);
  const bought = lastBought(w);
  const drunkDate = lastDrunk(w);
  const samePrice = new Set(w.purchases.map((p) => p.price)).size === 1;
  const dates = [
    bought ? (w.purchases.length > 1 ? t.card.lastBought : t.card.bought)(formatDate(bought)) : '',
    drunk ? (drunkDate ? t.card.drunkLast(drunk, formatDate(drunkDate)) : t.card.drunk(drunk)) : '',
  ].filter(Boolean).join(' · ');

  return (
    <View style={styles.card}>
      <View style={[styles.stripe, { backgroundColor: TYPE_COLORS[w.type] ?? '#999' }]} />
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={{ flex: 1 }}>
            <Text style={styles.name}>
              {w.name}
              {w.vintage ? ` ${w.vintage}` : ''}
            </Text>
            {meta ? <Text style={styles.meta}>{meta}</Text> : null}
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            {price != null ? <Text style={styles.price}>{samePrice ? formatPrice(price) : t.card.approx(formatPrice(price))}</Text> : null}
            <Stars value={w.rating} size={16} />
          </View>
        </View>
        <Text style={[styles.stock, stock === 0 && { color: colors.mute }]}>
          {t.card.inStock(stock)}
        </Text>
        {dates ? <Text style={styles.meta}>{dates}</Text> : null}
        {w.notes ? <Text style={styles.notes}>{w.notes}</Text> : null}

        <View style={styles.actions}>
          {stock > 0 && (
            <Pressable style={[styles.btn, styles.drink]} onPress={onDrink}>
              <Text style={[styles.btnText, { color: '#fff' }]}>{t.card.drink}</Text>
            </Pressable>
          )}
          <Pressable style={styles.btn} onPress={onBuy}>
            <Text style={styles.btnText}>{t.card.buyMore}</Text>
          </Pressable>
          <Pressable style={styles.btn} onPress={onEdit}>
            <Text style={styles.btnText}>{t.common.edit}</Text>
          </Pressable>
          <Pressable style={styles.btn} onPress={onDelete}>
            <Text style={styles.btnText}>{t.common.delete}</Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: 12,
  },
  stripe: { width: 8 },
  body: { flex: 1, padding: 14, gap: 4 },
  top: { flexDirection: 'row', gap: 12 },
  name: { fontSize: 18, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 14, color: colors.mute },
  stock: { fontSize: 15, fontWeight: '700', color: colors.wine },
  notes: { fontSize: 14, color: colors.ink, marginTop: 2 },
  price: { fontSize: 16, fontWeight: '600', color: colors.ink },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  btn: {
    backgroundColor: colors.soft,
    borderRadius: 10,
    paddingHorizontal: 14,
    minHeight: 40,
    justifyContent: 'center',
  },
  drink: { backgroundColor: colors.wine },
  btnText: { fontSize: 14, fontWeight: '600', color: colors.ink },
});
