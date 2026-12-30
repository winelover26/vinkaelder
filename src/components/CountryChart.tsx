import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { countryName, t } from '../i18n';
import { bottlesByCountry, type StatFilter } from '../stats';
import { colors } from '../theme';
import type { Wine } from '../types';

const FILTERS: StatFilter[] = ['stock', 'drunk', 'all'];

/** Flasker pr. land som vandrette søjler. Tryk på et land for at se områderne. */
export function CountryChart({ wines }: { wines: Wine[] }) {
  const [filter, setFilter] = useState<StatFilter>('stock');
  const [open, setOpen] = useState<string | null>(null);
  const rows = useMemo(() => bottlesByCountry(wines, filter), [wines, filter]);
  const total = rows.reduce((sum, r) => sum + r.bottles, 0);
  const max = Math.max(1, ...rows.map((r) => r.bottles));
  const percent = (n: number) => (n * 100 < total ? '<1 %' : `${Math.round((n / total) * 100)} %`);

  return (
    <View style={styles.box}>
      <Text style={styles.title}>{t.insights.byCountry}</Text>

      <View style={styles.filters}>
        {FILTERS.map((f) => (
          <Pressable
            key={f}
            style={[styles.filter, f === filter && styles.filterOn]}
            onPress={() => setFilter(f)}
            accessibilityRole="button"
            accessibilityState={{ selected: f === filter }}
          >
            <Text style={[styles.filterText, f === filter && { color: colors.ink }]}>{t.insights.filters[f]}</Text>
          </Pressable>
        ))}
      </View>

      {rows.length === 0 && <Text style={styles.empty}>{t.insights.noBottles}</Text>}

      {rows.map(({ country, bottles, regions }) => {
        const name = countryName(country) || t.insights.noCountry;
        const isOpen = open === country;
        const maxRegion = Math.max(...regions.map((r) => r.bottles));
        return (
          <View key={country || 'none'}>
            <Pressable
              style={styles.row}
              onPress={() => setOpen(isOpen ? null : country)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              accessibilityLabel={`${name}, ${t.bottles(bottles)}, ${percent(bottles)}`}
            >
              <View style={styles.rowTop}>
                <Text style={[styles.name, { flexShrink: 1 }]}>{name} <Text style={styles.small}>{isOpen ? '▾' : '▸'}</Text></Text>
                <Text style={styles.name}>{bottles} <Text style={styles.small}>{percent(bottles)}</Text></Text>
              </View>
              <View style={styles.track}>
                <View style={[styles.bar, { width: `${(bottles / max) * 100}%` }, !country && { backgroundColor: colors.mute }]} />
              </View>
            </Pressable>
            {isOpen && (
              <View style={styles.regions}>
                {regions.map((r) => (
                  <View
                    key={r.region.toLowerCase()}
                    style={styles.region}
                    accessible
                    accessibilityLabel={`${r.region || t.insights.noRegion}, ${t.bottles(r.bottles)}`}
                  >
                    <Text style={styles.regionName}>{r.region || t.insights.noRegion}</Text>
                    <View style={[styles.track, styles.regionTrack]}>
                      <View style={[styles.bar, { width: `${(r.bottles / maxRegion) * 100}%` }]} />
                    </View>
                    <Text style={styles.regionCount}>{r.bottles}</Text>
                  </View>
                ))}
              </View>
            )}
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    margin: 16, marginBottom: 0, padding: 16, gap: 6, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 14,
  },
  title: { fontSize: 18, fontWeight: '700', color: colors.wine },
  filters: { flexDirection: 'row', gap: 4, padding: 4, marginVertical: 6, backgroundColor: colors.soft, borderRadius: 12 },
  filter: { flex: 1, minHeight: 40, justifyContent: 'center', alignItems: 'center', borderRadius: 9 },
  filterOn: { backgroundColor: colors.card },
  filterText: { fontSize: 14, fontWeight: '600', color: colors.mute },
  row: { minHeight: 48, justifyContent: 'center', gap: 6, paddingVertical: 6 },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 8 },
  name: { fontSize: 15, fontWeight: '700', color: colors.ink },
  small: { fontSize: 13, fontWeight: '500', color: colors.mute },
  track: { height: 10, borderRadius: 5, backgroundColor: colors.soft, overflow: 'hidden' },
  bar: { height: '100%', minWidth: 4, borderRadius: 5, backgroundColor: colors.wine },
  regions: { gap: 10, marginLeft: 12, marginBottom: 8, padding: 12, borderWidth: 1, borderColor: colors.line, borderRadius: 12 },
  region: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  regionName: { width: 110, fontSize: 13, color: colors.ink },
  regionTrack: { flex: 1, height: 6 },
  regionCount: { minWidth: 24, textAlign: 'right', fontSize: 13, fontWeight: '700', color: colors.ink },
  empty: { fontSize: 14, color: colors.mute, paddingVertical: 12 },
});
