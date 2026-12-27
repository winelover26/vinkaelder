import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import {
  addPurchase, addWine, deleteWine, drinkWine, getWines, mergeIntoWine, migrateDbIfNeeded, restoreWine, updateWine,
} from './src/db';
import { BottleSheet } from './src/components/BottleSheet';
import { WineCard } from './src/components/WineCard';
import { WineForm } from './src/components/WineForm';
import { formatDecimal, formatPrice } from './src/format';
import { t } from './src/i18n';
import { colors } from './src/theme';
import {
  bottlesDrunk, inStock, isSameWine, lastBought, lastDrunk, stockValue,
  type Drink, type Purchase, type Wine, type WineInput,
} from './src/types';

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="vinkaelder.db" onInit={migrateDbIfNeeded}>
        <Cellar />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

type Tab = 'kælder' | 'drukket' | 'indsigt';

const TABS: { key: Tab; label: string }[] = [
  { key: 'kælder', label: t.home.tabCellar },
  { key: 'drukket', label: t.home.tabDrunk },
  { key: 'indsigt', label: t.home.tabInsights },
];

function Cellar() {
  const db = useSQLiteContext();
  const [wines, setWines] = useState<Wine[]>([]);
  const [tab, setTab] = useState<Tab>('kælder');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<{ open: boolean; editId: number | null; initial: WineInput | null; scan: boolean }>({
    open: false, editId: null, initial: null, scan: false,
  });
  const [sheet, setSheet] = useState<{ wine: Wine; mode: 'buy' | 'drink' } | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: Wine } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reload = useCallback(async () => setWines(await getWines(db)), [db]);
  useEffect(() => { reload(); }, [reload]);

  function showToast(msg: string, undo?: Wine) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, undo });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  // Nøgletal til fanen Indsigt
  const stats = useMemo(() => {
    const rated = wines.filter((w) => w.rating > 0);
    return {
      lager: wines.reduce((sum, w) => sum + inStock(w), 0),
      value: wines.reduce((sum, w) => sum + stockValue(w), 0),
      drunk: wines.reduce((sum, w) => sum + bottlesDrunk(w), 0),
      avg: rated.length ? formatDecimal(rated.reduce((s, w) => s + w.rating, 0) / rated.length) : '–',
    };
  }, [wines]);

  // Listen, der vises: filtreret efter fane og søgning, nyeste først
  const visible = useMemo(() => {
    if (tab === 'indsigt') return [];
    const q = query.trim().toLowerCase();
    return wines
      .filter((w) => (tab === 'kælder' ? inStock(w) > 0 : bottlesDrunk(w) > 0))
      .filter((w) => !q || [w.name, w.producer, w.grape, w.region, t.types[w.type], w.vintage, w.notes].join(' ').toLowerCase().includes(q))
      .sort((a, b) => (tab === 'kælder'
        ? lastBought(b).localeCompare(lastBought(a))
        : lastDrunk(b).localeCompare(lastDrunk(a))));
  }, [wines, tab, query]);

  function openNew(scan: boolean) {
    setForm({ open: true, editId: null, initial: null, scan });
  }
  function openEdit(w: Wine) {
    const { id, createdAt, ...input } = w;
    setForm({ open: true, editId: id, initial: input, scan: false });
  }

  async function finishSave(stock: number, msg: string) {
    setForm((f) => ({ ...f, open: false }));
    setTab(stock > 0 ? 'kælder' : 'drukket');
    await reload();
    showToast(msg);
  }

  async function handleSave(input: WineInput) {
    if (form.editId != null) {
      await updateWine(db, form.editId, input);
      await finishSave(inStock(input), t.messages.updated);
      return;
    }
    const saveAsNew = async () => {
      await addWine(db, input);
      await finishSave(inStock(input), t.messages.saved);
    };
    const existing = wines.find((w) => isSameWine(w, input));
    if (!existing) {
      await saveAsNew();
      return;
    }
    const total = inStock(existing) + inStock(input);
    Alert.alert(t.messages.duplicateTitle, t.messages.duplicateText(total), [
      {
        text: t.messages.duplicateMerge,
        onPress: async () => {
          await mergeIntoWine(db, existing, input);
          await finishSave(total, t.messages.nowHave(total));
        },
      },
      { text: t.messages.duplicateNew, onPress: saveAsNew },
      { text: t.common.cancel, style: 'cancel' },
    ]);
  }

  async function handleBuy(w: Wine, p: Purchase) {
    setSheet(null);
    await addPurchase(db, w.id, p);
    await reload();
    setTab('kælder');
    showToast(t.messages.nowHave(inStock(w) + p.quantity));
  }

  async function handleDrink(w: Wine, d: Drink, rating: number, notes: string) {
    setSheet(null);
    await drinkWine(db, w.id, d, rating, notes);
    await reload();
    const left = inStock(w) - d.quantity;
    if (left === 0) setTab('drukket');
    showToast(left > 0 ? t.messages.cheersLeft(left) : t.messages.cheersLast);
  }

  async function handleDelete(w: Wine) {
    await deleteWine(db, w.id);
    await reload();
    showToast(t.messages.deleted(w.name), w);
  }

  async function handleUndo() {
    if (toast?.undo) {
      await restoreWine(db, toast.undo);
      await reload();
    }
    setToast(null);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar style="light" />
      <FlatList
        data={visible}
        keyExtractor={(w) => String(w.id)}
        style={{ backgroundColor: colors.bg }}
        contentContainerStyle={{ paddingBottom: 100 }}
        keyboardShouldPersistTaps="handled"
        ListHeaderComponent={
          <>
            <View style={styles.hero}>
              <Text style={styles.h1}>{t.home.title}</Text>
              <Text style={styles.lead}>{t.home.tagline}</Text>
              <View style={styles.heroBtns}>
                <Pressable style={styles.scanBtn} onPress={() => openNew(true)}>
                  <Text style={styles.scanText}>{t.home.scan}</Text>
                </Pressable>
                <Pressable style={styles.addBtn} onPress={() => openNew(false)}>
                  <Text style={styles.addText}>{t.home.addManually}</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.bar}>
              <View style={styles.tabs}>
                {TABS.map(({ key, label }) => (
                  <Pressable
                    key={key}
                    onPress={() => setTab(key)}
                    style={[styles.tab, tab === key && styles.tabOn]}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tab === key }}
                  >
                    <Text style={[styles.tabText, tab === key && { color: colors.ink }]}>{label}</Text>
                  </Pressable>
                ))}
              </View>
              {tab !== 'indsigt' && (
                <TextInput
                  style={styles.search}
                  value={query}
                  onChangeText={setQuery}
                  placeholder={t.home.search}
                  placeholderTextColor="#b9a8ae"
                  clearButtonMode="while-editing"
                />
              )}
            </View>
          </>
        }
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16 }}>
            <WineCard
              wine={item}
              onEdit={() => openEdit(item)}
              onBuy={() => setSheet({ wine: item, mode: 'buy' })}
              onDrink={() => setSheet({ wine: item, mode: 'drink' })}
              onDelete={() => handleDelete(item)}
            />
          </View>
        )}
        ListEmptyComponent={tab === 'indsigt' ? (
          <View style={styles.stats}>
            <Stat value={String(stats.lager)} label={t.insights.inStock} />
            <Stat value={formatPrice(stats.value)} label={t.insights.value} />
            <Stat value={String(stats.drunk)} label={t.insights.drunk} />
            <Stat value={stats.avg} label={t.insights.averageStars} />
          </View>
        ) : (
          <Text style={styles.empty}>
            {query
              ? t.home.noMatches
              : tab === 'kælder'
                ? t.home.emptyCellar
                : t.home.emptyDrunk}
          </Text>
        )}
      />

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast.msg}</Text>
          {toast.undo && (
            <Pressable style={styles.undo} onPress={handleUndo}>
              <Text style={styles.undoText}>{t.common.undo}</Text>
            </Pressable>
          )}
        </View>
      )}

      {sheet && (
        <BottleSheet
          wine={sheet.wine}
          mode={sheet.mode}
          onBuy={(p) => handleBuy(sheet.wine, p)}
          onDrink={(d, rating, notes) => handleDrink(sheet.wine, d, rating, notes)}
          onClose={() => setSheet(null)}
        />
      )}

      <WineForm
        visible={form.open}
        initial={form.initial}
        isEdit={form.editId != null}
        startWithScan={form.scan}
        onSave={handleSave}
        onClose={() => setForm((f) => ({ ...f, open: false }))}
      />
    </SafeAreaView>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.wine },
  hero: { backgroundColor: colors.wine, padding: 20, paddingTop: 12 },
  h1: { color: '#fff', fontSize: 36, fontWeight: '800', fontFamily: 'Georgia' },
  lead: { color: colors.blush, fontSize: 15, marginTop: 6 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingHorizontal: 16 },
  stat: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 14, padding: 16, flexBasis: '45%', flexGrow: 1,
  },
  statValue: { color: colors.wine, fontSize: 24, fontWeight: '800' },
  statLabel: { color: colors.mute, fontSize: 14, marginTop: 2 },
  heroBtns: { flexDirection: 'row', gap: 10, marginTop: 18 },
  scanBtn: { flex: 1, backgroundColor: colors.gold, borderRadius: 12, minHeight: 52, justifyContent: 'center', alignItems: 'center' },
  scanText: { fontSize: 16, fontWeight: '700', color: '#2a1408' },
  addBtn: { flex: 1, borderWidth: 2, borderColor: '#b8687f', borderRadius: 12, minHeight: 52, justifyContent: 'center', alignItems: 'center' },
  addText: { fontSize: 16, fontWeight: '600', color: '#fff' },
  bar: { backgroundColor: colors.bg, padding: 16, gap: 10 },
  tabs: { flexDirection: 'row', backgroundColor: colors.soft, borderRadius: 12, padding: 4 },
  tab: { flex: 1, minHeight: 40, borderRadius: 9, justifyContent: 'center', alignItems: 'center' },
  tabOn: { backgroundColor: colors.card },
  tabText: { fontSize: 15, fontWeight: '600', color: colors.mute },
  search: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 12,
    paddingHorizontal: 14, minHeight: 44, fontSize: 16, color: colors.ink,
  },
  empty: { textAlign: 'center', color: colors.mute, padding: 32, backgroundColor: colors.bg, fontSize: 15 },
  toast: {
    position: 'absolute', left: 16, right: 16, bottom: 30, backgroundColor: colors.ink, borderRadius: 12,
    paddingVertical: 8, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  toastText: { color: '#fff', fontSize: 15, flex: 1 },
  undo: { backgroundColor: colors.gold, borderRadius: 8, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  undoText: { fontWeight: '700', color: '#2a1408' },
});
