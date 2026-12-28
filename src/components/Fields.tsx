import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { t } from '../i18n';
import { colors } from '../theme';
import { today } from '../types';

/** Felter, der bruges i både vinformularen og arket til køb/drukket. */
export function Field(props: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  keyboardType?: 'default' | 'number-pad' | 'decimal-pad';
  multiline?: boolean;
}) {
  return (
    <View>
      <Text style={fieldStyles.label}>{props.label}</Text>
      <TextInput
        style={[fieldStyles.input, props.multiline && { minHeight: 80, textAlignVertical: 'top' }]}
        value={props.value}
        onChangeText={props.onChange}
        placeholder={props.placeholder}
        placeholderTextColor="#a3958f"
        keyboardType={props.keyboardType ?? 'default'}
        multiline={props.multiline}
      />
    </View>
  );
}

export function DateField({ label, value, onChange }: { label: string; value: string | null; onChange: (v: string | null) => void }) {
  return (
    <View>
      <Text style={fieldStyles.label}>{label}</Text>
      <View style={fieldStyles.row}>
        <TextInput
          style={[fieldStyles.input, { flex: 1 }]}
          value={value ?? ''}
          onChangeText={(v) => onChange(v || null)}
          placeholder={t.common.datePlaceholder}
          placeholderTextColor="#a3958f"
          keyboardType="numbers-and-punctuation"
        />
        <Pressable style={fieldStyles.smallBtn} onPress={() => onChange(today())}><Text style={fieldStyles.btnText}>{t.common.today}</Text></Pressable>
        {value ? <Pressable style={fieldStyles.smallBtn} onPress={() => onChange(null)}><Text style={fieldStyles.btnText}>{t.common.clear}</Text></Pressable> : null}
      </View>
    </View>
  );
}

/** Antal med minus- og plusknap. */
export function Stepper({ label, value, onChange, max = 999 }: { label: string; value: number; onChange: (n: number) => void; max?: number }) {
  return (
    <View>
      <Text style={fieldStyles.label}>{label}</Text>
      <View style={fieldStyles.row}>
        <Pressable
          style={[fieldStyles.stepBtn, value <= 1 && fieldStyles.off]}
          disabled={value <= 1}
          onPress={() => onChange(value - 1)}
          accessibilityLabel={t.common.oneLess}
        >
          <Text style={fieldStyles.stepText}>−</Text>
        </Pressable>
        <Text style={fieldStyles.count}>{value}</Text>
        <Pressable
          style={[fieldStyles.stepBtn, value >= max && fieldStyles.off]}
          disabled={value >= max}
          onPress={() => onChange(value + 1)}
          accessibilityLabel={t.common.oneMore}
        >
          <Text style={fieldStyles.stepText}>+</Text>
        </Pressable>
      </View>
    </View>
  );
}

export const fieldStyles = StyleSheet.create({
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
  row: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  smallBtn: { backgroundColor: colors.soft, borderRadius: 10, paddingHorizontal: 12, minHeight: 44, justifyContent: 'center' },
  btnText: { fontSize: 14, fontWeight: '600', color: colors.ink },
  stepBtn: { backgroundColor: colors.soft, borderRadius: 10, width: 52, height: 44, alignItems: 'center', justifyContent: 'center' },
  stepText: { fontSize: 24, fontWeight: '700', color: colors.wine },
  count: { fontSize: 20, fontWeight: '700', color: colors.ink, minWidth: 44, textAlign: 'center' },
  off: { opacity: 0.35 },
});
