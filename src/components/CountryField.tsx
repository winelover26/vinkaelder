import { useState } from 'react';
import { FlatList, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { COUNTRY_CODES, countrySearchText, type CountryCode } from '../countries';
import { countryLabel, countryName, language, t } from '../i18n';
import { colors } from '../theme';
import { fieldStyles } from './Fields';

const COUNTRIES = [...COUNTRY_CODES].sort((a, b) => countryName(a).localeCompare(countryName(b), language));

/** Landet vælges fra en liste, så det altid er skrevet ens og kan tælles. */
export function CountryField({ value, onChange }: { value: CountryCode | ''; onChange: (code: CountryCode | '') => void }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const visible = q ? COUNTRIES.filter((c) => countrySearchText(c).toLowerCase().includes(q)) : COUNTRIES;

  function close() {
    setOpen(false);
    setQuery('');
  }
  function pick(code: CountryCode | '') {
    onChange(code);
    close();
  }

  return (
    <View>
      <Text style={fieldStyles.label}>{t.form.country}</Text>
      <Pressable
        style={[fieldStyles.input, { justifyContent: 'center' }]}
        onPress={() => setOpen(true)}
        accessibilityRole="button"
        accessibilityLabel={`${t.form.country}: ${countryName(value) || t.form.countryPlaceholder}`}
      >
        <Text style={{ fontSize: 16, color: value ? colors.ink : '#a3958f' }}>{countryLabel(value) || t.form.countryPlaceholder}</Text>
      </Pressable>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={close}>
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.card }} edges={['top', 'bottom']}>
          <View style={styles.header}>
            <Pressable onPress={close} hitSlop={10}><Text style={styles.headerBtn}>{t.common.cancel}</Text></Pressable>
            <Text style={styles.title}>{t.form.country}</Text>
            <Pressable onPress={() => pick('')} hitSlop={10}><Text style={styles.headerBtn}>{t.common.clear}</Text></Pressable>
          </View>
          <View style={{ padding: 16 }}>
            <TextInput
              style={fieldStyles.input}
              value={query}
              onChangeText={setQuery}
              placeholder={t.form.countrySearch}
              placeholderTextColor="#a3958f"
              autoCorrect={false}
              clearButtonMode="while-editing"
            />
          </View>
          <FlatList
            data={visible}
            keyExtractor={(code) => code}
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            ListEmptyComponent={<Text style={styles.empty}>{t.form.countryNoMatch}</Text>}
            renderItem={({ item }) => (
              <Pressable
                style={styles.row}
                onPress={() => pick(item)}
                accessibilityRole="button"
                accessibilityState={{ selected: item === value }}
              >
                <Text style={[styles.rowText, item === value && { color: colors.wine, fontWeight: '700' }]}>{countryLabel(item)}</Text>
                {item === value ? <Text style={styles.check}>✓</Text> : null}
              </Pressable>
            )}
          />
        </SafeAreaView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 18, paddingVertical: 14,
    backgroundColor: colors.wine,
  },
  headerBtn: { color: '#fff', fontSize: 16 },
  title: { color: '#fff', fontSize: 18, fontWeight: '700' },
  row: {
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', minHeight: 48, paddingHorizontal: 20,
    borderBottomWidth: 1, borderBottomColor: colors.line,
  },
  rowText: { fontSize: 16, color: colors.ink },
  check: { fontSize: 18, fontWeight: '700', color: colors.wine },
  empty: { textAlign: 'center', color: colors.mute, padding: 32, fontSize: 15 },
});
