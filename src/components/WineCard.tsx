import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatDate, formatPrice } from '../format';
import { countryLabel, t } from '../i18n';
import { bottleCount } from '../stats';
import { colors } from '../theme';
import {
  TYPE_COLORS, averagePrice, bottlesDrunk, inStock, lastBought, lastDrunk, type Wine,
} from '../types';
import { ChevronIcon } from './Icons';
import { Stars } from './Stars';

type Props = {
  wine: Wine;
  stat: 'stock' | 'drunk'; // hvilket antal flasker der vises
  open: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onBuy: () => void;
  onDrink: () => void;
  onDelete: () => void;
};

/** Lav række i listen. Et tryk folder pris, datoer, noter og knapper ud. */
export function WineCard({ wine: w, stat, open, onToggle, onEdit, onBuy, onDrink, onDelete }: Props) {
  const meta = [w.vintage, w.producer, w.grape, w.region, countryLabel(w.country)].filter(Boolean).join(' · ');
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
        <Pressable
          style={styles.row}
          onPress={onToggle}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
        >
          <View style={styles.text}>
            <Text style={styles.name} numberOfLines={open ? undefined : 1}>{w.name}</Text>
            {meta ? <Text style={styles.meta} numberOfLines={open ? undefined : 1}>{meta}</Text> : null}
          </View>
          <View style={styles.right}>
            <Text style={styles.count}>{t.bottles(bottleCount(w, stat))}</Text>
            {w.rating > 0 && <Stars value={w.rating} size={13} />}
          </View>
          <ChevronIcon color={colors.mute} up={open} />
        </Pressable>

        {open && (
          <View style={styles.details}>
            <View style={styles.stockRow}>
              <Text style={[styles.stock, stock === 0 && { color: colors.mute }]}>{t.card.inStock(stock)}</Text>
              {price != null ? <Text style={styles.price}>{samePrice ? formatPrice(price) : t.card.approx(formatPrice(price))}</Text> : null}
            </View>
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
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: 8,
  },
  stripe: { width: 6 },
  body: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingVertical: 8, paddingHorizontal: 12 },
  text: { flex: 1, gap: 2 },
  right: { alignItems: 'flex-end', gap: 2 },
  count: { fontSize: 14, fontWeight: '700', color: colors.wine },
  details: { paddingHorizontal: 12, paddingBottom: 12, gap: 4 },
  stockRow: { flexDirection: 'row', justifyContent: 'space-between', gap: 12 },
  name: { fontSize: 16, fontWeight: '700', color: colors.ink },
  meta: { fontSize: 13, color: colors.mute },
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
