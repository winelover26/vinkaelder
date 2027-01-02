import Svg, { Circle, Path } from 'react-native-svg';

type Props = { color: string; size?: number };

const line = { fill: 'none', strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export function CameraIcon({ color, size = 28 }: Props) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d="M4 8h3l2-3h6l2 3h3v11H4z" stroke={color} strokeWidth={2} {...line} />
      <Circle cx={12} cy={13} r={3.5} stroke={color} strokeWidth={2} fill="none" />
    </Svg>
  );
}

const TAB_PATHS = {
  kælder: 'M3 10l9-6 9 6v10H3z M8 20v-6h8v6 M8 14h8 M8 17h8',
  drukket: 'M7 3h10l-1 7a4 4 0 0 1-8 0z M12 14v7 M8 21h8',
  indsigt: 'M4 20V10 M10 20V4 M16 20v-7 M22 20H2',
};

export function TabIcon({ name, color, size = 24 }: Props & { name: keyof typeof TAB_PATHS }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={TAB_PATHS[name]} stroke={color} strokeWidth={1.8} {...line} />
    </Svg>
  );
}

export function ChevronIcon({ color, size = 16, up = false }: Props & { up?: boolean }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      <Path d={up ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'} stroke={color} strokeWidth={2.5} {...line} />
    </Svg>
  );
}
