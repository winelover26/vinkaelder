import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SQLiteProvider, useSQLiteContext } from 'expo-sqlite';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { addWine, deleteWine, getWines, migrateDbIfNeeded, restoreWine, updateWine } from './src/db';
import { WineCard } from './src/components/WineCard';
import { WineForm } from './src/components/WineForm';
import { colors } from './src/theme';
import { formatKr, today, type Wine, type WineInput } from './src/types';

export default function App() {
  return (
    <SafeAreaProvider>
      <SQLiteProvider databaseName="vinkaelder.db" onInit={migrateDbIfNeeded}>
        <Cellar />
      </SQLiteProvider>
    </SafeAreaProvider>
  );
}

type Tab = 'lager' | 'drukket';

function Cellar() {
  const db = useSQLiteContext();
  const [wines, setWines] = useState<Wine[]>([]);
  const [tab, setTab] = useState<Tab>('lager');
  const [query, setQuery] = useState('');
  const [form, setForm] = useState<{ open: boolean; editId: number | null; initial: WineInput | null; scan: boolean }>({
    open: false, editId: null, initial: null, scan: false,
  });
  const [toast, setToast] = useState<{ msg: string; undo?: Wine } | null>(null);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const reload = useCallback(async () => setWines(await getWines(db)), [db]);
  useEffect(() => { reload(); }, [reload]);

  function showToast(msg: string, undo?: Wine) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast({ msg, undo });
    toastTimer.current = setTimeout(() => setToast(null), 5000);
  }

  // Nøgletal til toppen
  const stats = useMemo(() => {
    const lager = wines.filter((w) => !w.drunk);
    const rated = wines.filter((w) => w.rating > 0);
    return {
      lager: lager.length,
      value: lager.reduce((sum, w) => sum + (w.price ?? 0), 0),
      drunk: wines.length - lager.length,
      avg: rated.length ? (rated.reduce((s, w) => s + w.rating, 0) / rated.length).toFixed(1).replace('.', ',') : '–',
    };
  }, [wines]);

  // Listen, der vises: filtreret efter fane og søgning, nyeste først
  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return wines
      .filter((w) => (tab === 'lager' ? !w.drunk : !!w.drunk))
      .filter((w) => !q || [w.name, w.producer, w.grape, w.region, w.type, w.vintage, w.notes].join(' ').toLowerCase().includes(q))
      .sort((a, b) => (tab === 'lager'
        ? (b.bought ?? '').localeCompare(a.bought ?? '')
        : (b.drunk ?? '').localeCompare(a.drunk ?? '')));
  }, [wines, tab, query]);

  function openNew(scan: boolean) {
    setForm({ open: true, editId: null, initial: null, scan });
  }
  function openEdit(w: Wine, patch?: Partial<WineInput>) {
    const { id, createdAt, ...input } = w;
    setForm({ open: true, editId: id, initial: { ...input, ...patch }, scan: false });
  }

  async function handleSave(input: WineInput) {
    if (form.editId != null) await updateWine(db, form.editId, input);
    else await addWine(db, input);
    setForm((f) => ({ ...f, open: false }));
    setTab(input.drunk ? 'drukket' : 'lager');
    await reload();
    showToast(form.editId != null ? 'Vinen er opdateret' : 'Vinen er gemt');
  }

  async function handleDelete(w: Wine) {
    await deleteWine(db, w.id);
    await reload();
    showToast(`"${w.name}" er slettet`, w);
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
              <Text style={styles.h1}>Min vinkælder</Text>
              <Text style={styles.lead}>Hold styr på dine flasker: hvad du har, hvad det kostede, og hvad der var godt.</Text>
              <View style={styles.stats}>
                <Stat value={String(stats.lager)} label="på lager" />
                <Stat value={formatKr(stats.value)} label="værdi på lager" />
                <Stat value={String(stats.drunk)} label="drukket" />
                <Stat value={stats.avg} label="snit, stjerner" />
              </View>
              <View style={styles.heroBtns}>
                <Pressable style={styles.scanBtn} onPress={() => openNew(true)}>
                  <Text style={styles.scanText}>Scan etiket</Text>
                </Pressable>
                <Pressable style={styles.addBtn} onPress={() => openNew(false)}>
                  <Text style={styles.addText}>Tilføj manuelt</Text>
                </Pressable>
              </View>
            </View>

            <View style={styles.bar}>
              <View style={styles.tabs}>
                {(['lager', 'drukket'] as Tab[]).map((t) => (
                  <Pressable key={t} onPress={() => setTab(t)} style={[styles.tab, tab === t && styles.tabOn]}>
                    <Text style={[styles.tabText, tab === t && { color: colors.ink }]}>{t === 'lager' ? 'På lager' : 'Drukket'}</Text>
                  </Pressable>
                ))}
              </View>
              <TextInput
                style={styles.search}
                value={query}
                onChangeText={setQuery}
                placeholder="Søg i vin, drue, land…"
                placeholderTextColor="#b9a8ae"
                clearButtonMode="while-editing"
              />
            </View>
          </>
        }
        renderItem={({ item }) => (
          <View style={{ paddingHorizontal: 16 }}>
            <WineCard
              wine={item}
              onEdit={() => openEdit(item)}
              onDrink={() => openEdit(item, { drunk: today() })}
              onDelete={() => handleDelete(item)}
            />
          </View>
        )}
        ListEmptyComponent={
          <Text style={styles.empty}>
            {query
              ? 'Ingen vine matcher din søgning.'
              : tab === 'lager'
                ? 'Kælderen er tom. Tryk på "Scan etiket" eller "Tilføj manuelt" for at tilføje din første flaske.'
                : 'Du har ikke markeret nogen flasker som drukket endnu.'}
          </Text>
        }
      />

      {toast && (
        <View style={styles.toast}>
          <Text style={styles.toastText}>{toast.msg}</Text>
          {toast.undo && (
            <Pressable style={styles.undo} onPress={handleUndo}>
              <Text style={styles.undoText}>Fortryd</Text>
            </Pressable>
          )}
        </View>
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
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 18 },
  stat: { backgroundColor: colors.wine2, borderRadius: 14, padding: 12, flexBasis: '47%', flexGrow: 1 },
  statValue: { color: '#fff', fontSize: 24, fontWeight: '800' },
  statLabel: { color: colors.blush, fontSize: 13 },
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
