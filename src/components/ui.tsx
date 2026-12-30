import { MaterialCommunityIcons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import {
  Modal, Pressable, StyleSheet, Text, View,
  type PressableProps, type StyleProp, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors, fonts, GUTTER, MAX_WIDTH } from './theme';

export type IconName = ComponentProps<typeof MaterialCommunityIcons>['name'];

export function Icon({ name, size = 20, color = colors.text }: { name: IconName; size?: number; color?: string }) {
  return <MaterialCommunityIcons name={name} size={size} color={color} />;
}

const variants = StyleSheet.create({
  hero: { fontFamily: fonts.heading, fontSize: 32, lineHeight: 40, color: colors.text },
  title: { fontFamily: fonts.heading, fontSize: 28, lineHeight: 34, color: colors.text },
  cardTitle: { fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24, color: colors.text },
  section: { fontFamily: fonts.semibold, fontSize: 16, lineHeight: 22, color: colors.text },
  body: { fontFamily: fonts.regular, fontSize: 16, lineHeight: 26, color: colors.muted },
  label: { fontFamily: fonts.medium, fontSize: 15, lineHeight: 20, color: colors.text },
  small: { fontFamily: fonts.regular, fontSize: 14, lineHeight: 20, color: colors.muted },
  caption: { fontFamily: fonts.regular, fontSize: 12.5, lineHeight: 18, color: colors.muted },
  mono: { fontFamily: fonts.mono, fontSize: 12.5, lineHeight: 18, color: colors.muted },
});

export function Txt({ variant = 'body', style, ...props }: TextProps & { variant?: keyof typeof variants }) {
  return <Text maxFontSizeMultiplier={1.4} style={[variants[variant], style]} {...props} />;
}

type ButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  title: string;
  icon?: IconName;
  kind?: 'primary' | 'mint' | 'plain' | 'danger';
  size?: 'large' | 'medium' | 'small';
  style?: StyleProp<ViewStyle>;
};

export function Button({ title, icon, kind = 'primary', size = 'large', style, disabled, ...props }: ButtonProps) {
  const color = { primary: '#FFFFFF', mint: colors.green, plain: colors.muted, danger: colors.danger }[kind];
  const small = size === 'small';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      hitSlop={small ? 8 : 0}
      style={({ pressed }) => [
        styles.button,
        { minHeight: { large: 52, medium: 48, small: 34 }[size], paddingHorizontal: small ? 16 : 20 },
        kind === 'primary' && { backgroundColor: colors.green },
        kind === 'mint' && { backgroundColor: colors.mint, borderWidth: 1, borderColor: colors.mintBorder },
        (pressed || disabled) && { opacity: disabled ? 0.4 : 0.8 },
        style,
      ]}
      {...props}
    >
      {icon && <Icon name={icon} size={small ? 16 : 18} color={color} />}
      <Txt variant="label" style={{ color, fontFamily: kind === 'plain' ? fonts.regular : fonts.medium, fontSize: small ? 14 : 16 }}>
        {title}
      </Txt>
    </Pressable>
  );
}

export function RoundButton({
  icon, label, onPress, filled = false, size = 44, disabled,
}: { icon: IconName; label: string; onPress: () => void; filled?: boolean; size?: number; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      hitSlop={size < 44 ? (44 - size) / 2 : 0}
      onPress={onPress}
      style={({ pressed }) => [
        styles.round,
        { width: size, height: size },
        filled ? { backgroundColor: colors.grey } : styles.roundOutlined,
        (pressed || disabled) && { opacity: disabled ? 0.3 : 0.6 },
      ]}
    >
      <Icon name={icon} size={20} />
    </Pressable>
  );
}

export function Card({ children, tone = 'white', style }: { children: ReactNode; tone?: 'white' | 'mint'; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, tone === 'mint' && styles.cardMint, style]}>{children}</View>;
}

export function Badge({ children, tone = 'mint' }: { children: ReactNode; tone?: 'mint' | 'grey' }) {
  return (
    <View style={[styles.badge, tone === 'grey' && { backgroundColor: colors.grey }]}>
      <Txt variant="caption" numberOfLines={1} style={{ color: tone === 'mint' ? colors.green : colors.muted }}>
        {children}
      </Txt>
    </View>
  );
}

export function ProgressBar({ value, height = 10, label }: { value: number; height?: number; label?: string }) {
  return (
    <View
      accessible={!!label}
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value) }}
      style={{ height, borderRadius: height / 2, backgroundColor: colors.track, overflow: 'hidden' }}
    >
      <View style={{ height, width: `${Math.max(0, Math.min(100, value))}%`, borderRadius: height / 2, backgroundColor: colors.green }} />
    </View>
  );
}

/** Grey rounded row with a check or an empty circle, used in lists of check-ins. */
export function ListRow({ title, detail, trailing, done = true, onPress }: {
  title: string; detail?: string; trailing?: string; done?: boolean; onPress?: () => void;
}) {
  const content = (
    <>
      <Icon name={done ? 'check-circle' : 'circle-outline'} size={18} color={done ? colors.green : colors.muted} />
      <View style={{ flex: 1 }}>
        <Txt variant="label" style={{ fontFamily: fonts.regular, color: colors.text }}>{title}</Txt>
        {detail && <Txt variant="caption">{detail}</Txt>}
      </View>
      {trailing && <Txt variant="mono">{trailing}</Txt>}
    </>
  );
  const style = [styles.row, !done && { borderWidth: 1, borderColor: colors.border }];
  if (!onPress) return <View accessible style={style}>{content}</View>;
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [style, pressed && { opacity: 0.6 }]}>
      {content}
    </Pressable>
  );
}

export function Chip({ title, selected, onPress, style, textStyle, label }: {
  title: string; selected: boolean; onPress: () => void; label?: string;
  style?: StyleProp<ViewStyle>; textStyle?: StyleProp<TextStyle>;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ selected }}
      hitSlop={4}
      onPress={onPress}
      style={({ pressed }) => [styles.chip, selected && { backgroundColor: colors.green }, pressed && { opacity: 0.7 }, style]}
    >
      <Txt variant="small" numberOfLines={1} style={[{ fontFamily: fonts.medium, color: selected ? '#FFFFFF' : colors.text }, textStyle]}>
        {title}
      </Txt>
    </Pressable>
  );
}

export function Toggle({ value, onChange, label }: { value: boolean; onChange: (value: boolean) => void; label: string }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityState={{ checked: value }}
      aria-checked={value}
      hitSlop={10}
      onPress={() => onChange(!value)}
      style={[styles.toggle, { backgroundColor: value ? colors.green : '#C9CCC8', alignItems: value ? 'flex-end' : 'flex-start' }]}
    >
      <View style={styles.thumb} />
    </Pressable>
  );
}

/** Asks before something that cannot be taken back. */
export function ConfirmSheet({ visible, title, body, confirm, danger, onConfirm, onClose }: {
  visible: boolean; title: string; body: string; confirm: string; danger?: boolean;
  onConfirm: () => void; onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.sheetWrap}>
        <Pressable accessibilityLabel="Close" onPress={onClose} style={styles.scrim} />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 20 }]}>
          <Txt variant="title" style={{ fontSize: 24 }}>{title}</Txt>
          <Txt style={{ marginTop: 6, marginBottom: 24 }}>{body}</Txt>
          <Button title={confirm} onPress={onConfirm} style={danger && { backgroundColor: colors.danger }} />
          <Button title="Cancel" kind="plain" onPress={onClose} style={{ marginTop: 4 }} />
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  button: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderRadius: 999 },
  round: { borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  roundOutlined: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border },
  card: { backgroundColor: colors.card, borderRadius: 24, borderWidth: 1, borderColor: colors.border, padding: 20 },
  cardMint: { backgroundColor: colors.mint, borderColor: colors.mintBorder },
  badge: { backgroundColor: colors.mint, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 5, flexShrink: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.grey, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 12, minHeight: 48 },
  chip: { backgroundColor: colors.grey, borderRadius: 999, paddingHorizontal: 14, minHeight: 36, alignItems: 'center', justifyContent: 'center' },
  toggle: { width: 48, height: 28, borderRadius: 14, padding: 4, justifyContent: 'center' },
  thumb: { width: 20, height: 20, borderRadius: 10, backgroundColor: '#FFFFFF' },
  sheetWrap: { flex: 1, justifyContent: 'flex-end', alignItems: 'center' },
  scrim: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(15, 25, 20, 0.45)' },
  sheet: { width: '100%', maxWidth: MAX_WIDTH, backgroundColor: colors.background, borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: GUTTER, paddingTop: 28 },
});
