import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import {
  addPurchase, addWine, deleteWine, drinkWine, getWines, mergeIntoWine, migrateDbIfNeeded, restoreWine, updateWine,
} from './src/db';
import { AccountBox } from './src/components/AccountBox';
import { BottleSheet } from './src/components/BottleSheet';
import { CameraIcon, TabIcon } from './src/components/Icons';
import { CountryChart } from './src/components/CountryChart';
import { LoginSheet } from './src/components/LoginSheet';
import { PrivacyBox } from './src/components/PrivacyBox';
import { WineCard } from './src/components/WineCard';
import { WineForm } from './src/components/WineForm';
import { supabase } from './src/cloud';
import { countrySearchText } from './src/countries';
import { formatDecimal, formatPrice } from './src/format';
import { t } from './src/i18n';
import { colors } from './src/theme';
import { countWines } from './src/stats';
import { useAccount } from './src/useAccount';
import {
  WINE_TYPES, bottlesDrunk, inStock, isSameWine, lastBought, lastDrunk, stockValue,
  type Drink, type Purchase, type Wine, type WineInput, type WineType,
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
  const [typeFilter, setTypeFilter] = useState<WineType | null>(null);
  const [form, setForm] = useState<{ open: boolean; editId: number | null; initial: WineInput | null; scan: boolean }>({
    open: false, editId: null, initial: null, scan: false,
  });
  const [sheet, setSheet] = useState<{ wine: Wine; mode: 'buy' | 'drink' } | null>(null);
  const [toast, setToast] = useState<{ msg: string; undo?: Wine } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reload = useCallback(async () => setWines(await getWines(db)), [db]);
  useEffect(() => { getWines(db).then(setWines); }, [db]);

  const account = useAccount(db, reload);
  const [loginOpen, setLoginOpen] = useState(false);
  /** Efter hver ændring: vis den, og send den til kontoen i baggrunden. */
  async function changed() {
    await reload();
    account.sync();
  }

  function showToast(msg: string, undo?: Wine) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, undo });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  // Nøgletal til fanen Indsigt
  const stats = useMemo(() => {
    const rated = wines.filter((w) => w.rating > 0);
    return {
      stock: countWines(wines, 'stock'),
      value: wines.reduce((sum, w) => sum + stockValue(w), 0),
      drunk: countWines(wines, 'drunk'),
      avg: rated.length ? formatDecimal(rated.reduce((s, w) => s + w.rating, 0) / rated.length) : '–',
    };
  }, [wines]);

  // Flasker i den valgte fane: på lager i Kælder, drukne i Drukket
  const count = tab === 'drukket' ? bottlesDrunk : inStock;

  // Vintyper med flasker i den valgte fane. Knapperne vises kun, når der er noget at vælge imellem.
  const typeCounts = useMemo(
    () => WINE_TYPES
      .map((type) => ({ type, n: wines.reduce((sum, w) => sum + (w.type === type ? Math.max(0, count(w)) : 0), 0) }))
      .filter((c) => c.n > 0),
    [wines, count],
  );
  // Er den valgte type tom i denne fane, vises alle vine.
  const activeType = typeCounts.length > 1 && typeCounts.some((c) => c.type === typeFilter) ? typeFilter : null;

  // Listen, der vises: filtreret efter fane, vintype og søgning, nyeste først
  const visible = useMemo(() => {
    if (tab === 'indsigt') return [];
    const q = query.trim().toLowerCase();
    return wines
      .filter((w) => count(w) > 0 && (!activeType || w.type === activeType))
      .filter((w) => !q || [w.name, w.producer, w.grape, w.region, countrySearchText(w.country), t.types[w.type], w.vintage, w.notes].join(' ').toLowerCase().includes(q))
      .sort((a, b) => (tab === 'kælder'
        ? lastBought(b).localeCompare(lastBought(a))
        : lastDrunk(b).localeCompare(lastDrunk(a))));
  }, [wines, tab, query, count, activeType]);

  function openNew(scan: boolean) {
    setForm({ open: true, editId: null, initial: null, scan });
  }
  function openEdit(w: Wine) {
    const { id, uuid: _uuid, createdAt: _createdAt, ...input } = w;
    setForm({ open: true, editId: id, initial: input, scan: false });
  }

  async function finishSave(stock: number, msg: string) {
    setForm((f) => ({ ...f, open: false }));
    setTab(stock > 0 ? 'kælder' : 'drukket');
    setTypeFilter(null); // så den gemte vin altid kan ses
    await changed();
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
    await changed();
    setTab('kælder');
    showToast(t.messages.nowHave(inStock(w) + p.quantity));
  }

  async function handleDrink(w: Wine, d: Drink, rating: number, notes: string) {
    setSheet(null);
    await drinkWine(db, w.id, d, rating, notes);
    await changed();
    const left = inStock(w) - d.quantity;
    if (left === 0) setTab('drukket');
    showToast(left > 0 ? t.messages.cheersLeft(left) : t.messages.cheersLast);
  }

  async function handleDelete(w: Wine) {
    await deleteWine(db, w.id);
    await changed();
    showToast(t.messages.deleted(w.name), w);
  }

  async function handleUndo() {
    if (toast?.undo) {
      await restoreWine(db, toast.undo);
      await changed();
    }
    setToast(null);
  }

  return (
    <SafeAreaView style={styles.screen} edges={['top']}>
      <StatusBar style="light" />
      <View style={styles.content}>
        <FlatList
          data={visible}
          keyExtractor={(w) => String(w.id)}
          style={{ backgroundColor: colors.bg }}
          contentContainerStyle={{ paddingBottom: 110 }}
          keyboardShouldPersistTaps="handled"
          ListHeaderComponent={
            <>
              <View style={styles.hero}>
                <Text style={styles.h1}>{t.home.title}</Text>
                <Text style={styles.lead}>{t.home.tagline}</Text>
                <Pressable style={styles.addBtn} onPress={() => openNew(false)} accessibilityRole="button">
                  <Text style={styles.addText}>+ {t.home.addManually}</Text>
                </Pressable>
              </View>

              <View style={styles.bar}>
                {tab !== 'indsigt' && (
                  <TextInput
                    style={styles.search}
                    value={query}
                    onChangeText={setQuery}
                    placeholder={t.home.search}
                    placeholderTextColor="#a3958f"
                    clearButtonMode="while-editing"
                  />
                )}
              </View>
              {tab !== 'indsigt' && typeCounts.length > 1 && (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={styles.chips}
                >
                  <FilterChip
                    label={t.home.allTypes}
                    n={typeCounts.reduce((sum, c) => sum + c.n, 0)}
                    selected={!activeType}
                    onPress={() => setTypeFilter(null)}
                  />
                  {typeCounts.map(({ type, n }) => (
                    <FilterChip
                      key={type}
                      label={t.types[type]}
                      n={n}
                      selected={activeType === type}
                      onPress={() => setTypeFilter(type)}
                    />
                  ))}
                </ScrollView>
              )}
              {visible.length > 0 && (
                <Text style={styles.count}>{t.home.shown(visible.reduce((sum, w) => sum + count(w), 0))}</Text>
              )}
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
          ListFooterComponent={tab === 'indsigt' ? (
            <>
              {supabase && <AccountBox account={account} onLogin={() => setLoginOpen(true)} />}
              <PrivacyBox />
            </>
          ) : undefined}
          ListEmptyComponent={tab === 'indsigt' ? (
            <>
              <View style={styles.stats}>
                <Stat value={String(stats.stock.bottles)} label={t.insights.inStock(stats.stock.bottles)} detail={t.insights.wines(stats.stock.wines)} />
                <Stat value={String(stats.drunk.bottles)} label={t.insights.drunk(stats.drunk.bottles)} detail={t.insights.wines(stats.drunk.wines)} />
                <Stat value={formatPrice(stats.value)} label={t.insights.value} />
                <Stat value={stats.avg} label={t.insights.averageStars} />
              </View>
              {wines.length > 0 && <CountryChart wines={wines} />}
            </>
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

        {tab !== 'indsigt' && (
          <Pressable
            style={styles.scanBtn}
            onPress={() => openNew(true)}
            accessibilityRole="button"
            accessibilityLabel={t.home.scan}
          >
            <CameraIcon color="#fff" />
          </Pressable>
        )}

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
      </View>

      <SafeAreaView style={styles.tabs} edges={['bottom']} accessibilityRole="tablist">
        {TABS.map(({ key, label }) => {
          const color = tab === key ? colors.wine : colors.mute;
          return (
            <Pressable
              key={key}
              onPress={() => setTab(key)}
              style={styles.tab}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === key }}
            >
              <TabIcon name={key} color={color} />
              <Text style={[styles.tabText, { color }, tab === key && { fontWeight: '700' }]}>{label}</Text>
            </Pressable>
          );
        })}
      </SafeAreaView>

      {loginOpen && <LoginSheet onClose={() => setLoginOpen(false)} />}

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

function FilterChip({ label, n, selected, onPress }: { label: string; n: number; selected: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      hitSlop={3}
      style={[styles.chip, selected && styles.chipOn]}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label}, ${t.bottles(n)}`}
    >
      <Text style={[styles.chipText, selected && { color: '#fff' }]}>
        {label} <Text style={styles.chipCount}>{n}</Text>
      </Text>
    </Pressable>
  );
}

function Stat({ value, label, detail }: { value: string; label: string; detail?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue} numberOfLines={1} adjustsFontSizeToFit>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
      {detail ? <Text style={styles.statDetail}>{detail}</Text> : null}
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
  statDetail: { color: colors.ink, fontSize: 14, fontWeight: '600', marginTop: 4 },
  content: { flex: 1, backgroundColor: colors.bg },
  addBtn: {
    alignSelf: 'flex-start', marginTop: 14, borderWidth: 1, borderColor: colors.cream, borderRadius: 22, paddingHorizontal: 16, minHeight: 44, justifyContent: 'center',
  },
  addText: { fontSize: 15, fontWeight: '600', color: colors.cream },
  scanBtn: {
    position: 'absolute', right: 20, bottom: 20, width: 64, height: 64, borderRadius: 32, borderWidth: 3, borderColor: '#fff',
    backgroundColor: colors.wine, justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.28, shadowRadius: 10, shadowOffset: { width: 0, height: 8 }, elevation: 8,
  },
  bar: { backgroundColor: colors.bg, padding: 16, gap: 10 },
  tabs: { flexDirection: 'row', backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.line, paddingTop: 6, paddingHorizontal: 8 },
  tab: { flex: 1, minHeight: 48, gap: 3, justifyContent: 'center', alignItems: 'center' },
  tabText: { fontSize: 11, fontWeight: '600' },
  search: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: 12,
    paddingHorizontal: 14, minHeight: 44, fontSize: 16, color: colors.ink,
  },
  chips: { gap: 8, paddingHorizontal: 16, paddingBottom: 12 },
  chip: { minHeight: 38, paddingHorizontal: 14, borderRadius: 19, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.card, justifyContent: 'center' },
  chipOn: { backgroundColor: colors.wine, borderColor: colors.wine },
  chipText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  chipCount: { fontWeight: '500', opacity: 0.75 },
  count: { fontSize: 13, color: colors.mute, paddingHorizontal: 20, paddingBottom: 10 },
  empty: { textAlign: 'center', color: colors.mute, padding: 32, backgroundColor: colors.bg, fontSize: 15 },
  toast: {
    position: 'absolute', left: 16, right: 16, bottom: 100, backgroundColor: colors.ink, borderRadius: 12,
    paddingVertical: 8, paddingLeft: 16, paddingRight: 8, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  toastText: { color: '#fff', fontSize: 15, flex: 1 },
  undo: { backgroundColor: colors.cream, borderRadius: 8, paddingHorizontal: 14, minHeight: 38, justifyContent: 'center' },
  undoText: { fontWeight: '700', color: '#4A2328' },
});
