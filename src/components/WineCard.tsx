import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';
import { TYPE_COLORS, formatDate, formatKr, type Wine } from '../types';
import { Stars } from './Stars';

type Props = {
  wine: Wine;
  onEdit: () => void;
  onDrink: () => void;
  onDelete: () => void;
};

export function WineCard({ wine: w, onEdit, onDrink, onDelete }: Props) {
  const meta = [w.producer, w.grape, w.region].filter(Boolean).join(' · ');
  const dates = [
    w.bought ? `Købt ${formatDate(w.bought)}` : '',
    w.drunk ? `Drukket ${formatDate(w.drunk)}` : '',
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
            {w.price != null ? <Text style={styles.price}>{formatKr(w.price)}</Text> : null}
            <Stars value={w.rating} size={16} />
          </View>
        </View>
        {dates ? <Text style={styles.meta}>{dates}</Text> : null}
        {w.notes ? <Text style={styles.notes}>{w.notes}</Text> : null}

        <View style={styles.actions}>
          {!w.drunk && (
            <Pressable style={[styles.btn, styles.drink]} onPress={onDrink}>
              <Text style={[styles.btnText, { color: '#fff' }]}>Drukket i dag</Text>
            </Pressable>
          )}
          <Pressable style={styles.btn} onPress={onEdit}>
            <Text style={styles.btnText}>Redigér</Text>
          </Pressable>
          <Pressable style={styles.btn} onPress={onDelete}>
            <Text style={styles.btnText}>Slet</Text>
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
  drink: { backgroundColor: colors.accent },
  btnText: { fontSize: 14, fontWeight: '600', color: colors.ink },
});
