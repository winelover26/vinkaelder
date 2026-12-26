import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors } from '../theme';

type Props = {
  value: number;
  onChange?: (v: number) => void;
  size?: number;
};

/** Viser 1-5 stjerner. Med onChange kan man trykke for at give en vurdering. */
export function Stars({ value, onChange, size = 18 }: Props) {
  return (
    <View style={styles.row} accessibilityLabel={`${value} af 5 stjerner`}>
      {[1, 2, 3, 4, 5].map((i) => {
        const star = (
          <Text style={{ fontSize: size, color: i <= value ? colors.gold : colors.line }}>★</Text>
        );
        if (!onChange) return <View key={i}>{star}</View>;
        return (
          <Pressable
            key={i}
            hitSlop={6}
            style={styles.btn}
            accessibilityRole="button"
            accessibilityLabel={`${i} stjerner`}
            onPress={() => onChange(value === i ? 0 : i)}
          >
            {star}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  btn: { paddingHorizontal: 4, minHeight: 44, justifyContent: 'center' },
});
