import { Ionicons } from '@expo/vector-icons';
import { Children, isValidElement, useState, type ComponentProps, type ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { radius, space, useTheme } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Screen({ children, scroll = true, center }: { children: ReactNode; scroll?: boolean; center?: boolean }) {
  const t = useTheme();
  const inner = <View style={[styles.screenInner, center && { maxWidth: 400 }]}>{children}</View>;
  const content = [styles.screenContent, center && { justifyContent: 'center' as const }];
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: t.bg }} edges={['top', 'left', 'right']}>
      {scroll ? (
        <ScrollView contentContainerStyle={content} keyboardShouldPersistTaps="handled">
          {inner}
        </ScrollView>
      ) : (
        <View style={[content, { flex: 1 }]}>{inner}</View>
      )}
    </SafeAreaView>
  );
}

export function Title({ children }: { children: ReactNode }) {
  const t = useTheme();
  return <Text accessibilityRole="header" style={[styles.title, { color: t.text }]}>{children}</Text>;
}

/** Title with an optional muted line above and below it. */
export function Header({ eyebrow, title, subtitle }: { eyebrow?: string; title: string; subtitle?: string }) {
  const t = useTheme();
  return (
    <View style={{ gap: space.xs, marginBottom: space.sm }}>
      {eyebrow ? <Text style={[styles.small, { color: t.textMuted }]}>{eyebrow}</Text> : null}
      <Title>{title}</Title>
      {subtitle ? <Text style={[styles.body, { color: t.textMuted }]}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, dot }: { children: ReactNode; dot?: string }) {
  const t = useTheme();
  const label = <Text style={[styles.sectionLabel, { color: t.textMuted }, dot && { marginTop: 0, marginBottom: 0, marginLeft: 0 }]}>{children}</Text>;
  if (!dot) return label;
  return (
    <View style={styles.sectionLabelRow}>
      <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: dot }} />
      {label}
    </View>
  );
}

export function Body({ children, muted, style }: { children: ReactNode; muted?: boolean; style?: TextStyle }) {
  const t = useTheme();
  return <Text style={[styles.body, { color: muted ? t.textMuted : t.text }, style]}>{children}</Text>;
}

export function ErrorText({ children }: { children: ReactNode }) {
  const t = useTheme();
  if (!children) return null;
  return <Text style={[styles.small, { color: t.danger }]}>{children}</Text>;
}

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  loading?: boolean;
  disabled?: boolean;
  icon?: IconName;
};

export function Button({ label, onPress, variant = 'primary', loading, disabled, icon }: ButtonProps) {
  const t = useTheme();
  const bg = { primary: t.primary, secondary: t.surface, ghost: 'transparent', danger: 'transparent' }[variant];
  const fg = { primary: t.primaryText, secondary: t.text, ghost: t.textMuted, danger: t.danger }[variant];
  const inactive = disabled || loading;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: inactive }}
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [styles.button, { backgroundColor: bg, opacity: inactive ? 0.4 : pressed ? 0.7 : 1 }]}
    >
      {loading ? <ActivityIndicator color={fg} /> : icon ? <Ionicons name={icon} size={18} color={fg} /> : null}
      <Text style={[styles.buttonLabel, { color: fg }]}>{label}</Text>
    </Pressable>
  );
}

export function TextField(props: TextInputProps & { label?: string }) {
  const t = useTheme();
  const { label, style, onFocus, onBlur, ...rest } = props;
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: space.sm }}>
      {label ? <Text style={[styles.small, { color: t.textMuted, fontWeight: '500' }]}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={t.textSubtle}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[
          styles.input,
          { backgroundColor: t.surface, color: t.text, borderColor: focused ? t.text : 'transparent' },
          // Hide the browser's default focus ring; the border above replaces it.
          { outlineStyle: 'none' } as unknown as TextStyle,
          style,
        ]}
        {...rest}
      />
    </View>
  );
}

/** Grouped list container, iOS Settings style. Children are usually <Row>s. */
export function Group({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  const t = useTheme();
  const items = Children.toArray(children).filter(isValidElement);
  return (
    <View style={[styles.group, { backgroundColor: t.surface }, style]}>
      {items.map((child, i) => (
        <View key={child.key ?? i}>
          {i > 0 && <View style={[styles.separator, { backgroundColor: t.border }]} />}
          {child}
        </View>
      ))}
    </View>
  );
}

type RowProps = ComponentProps<typeof Pressable> & {
  title: string;
  subtitle?: string;
  detail?: string;
  icon?: IconName;
  leading?: ReactNode;
  trailing?: ReactNode;
  chevron?: boolean;
  checked?: boolean;
  tone?: 'default' | 'danger' | 'accent';
  /** Finished item: muted, struck-through title. */
  done?: boolean;
  /** Color for the subtitle (e.g. a due date). */
  subtitleColor?: string;
  iconColor?: string;
  /** Small dot before the title, e.g. marking a task as new. */
  titleDot?: string;
};

export function Row({
  title,
  subtitle,
  detail,
  icon,
  leading,
  trailing,
  chevron,
  checked,
  tone = 'default',
  done,
  subtitleColor,
  iconColor,
  titleDot,
  onPress,
  ...rest
}: RowProps) {
  const t = useTheme();
  const color = done ? t.textSubtle : { default: t.text, danger: t.danger, accent: t.accent }[tone];
  return (
    <Pressable
      accessibilityRole={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: t.border }]}
      {...rest}
    >
      {leading ?? (icon ? <Ionicons name={icon} size={20} color={iconColor ?? (tone === 'default' ? t.textMuted : color)} /> : null)}
      <View style={{ flex: 1, gap: 2 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          {titleDot ? <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: titleDot }} /> : null}
          <Text style={[styles.rowTitle, { color, flexShrink: 1 }, done && { textDecorationLine: 'line-through' }]} numberOfLines={1}>
            {title}
          </Text>
        </View>
        {subtitle ? (
          <Text style={[styles.small, { color: subtitleColor && !done ? subtitleColor : t.textMuted }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {detail ? <Text style={[styles.body, { color: t.textMuted }]}>{detail}</Text> : null}
      {trailing}
      {checked ? <Ionicons name="checkmark" size={20} color={t.text} /> : null}
      {chevron ? <Ionicons name="chevron-forward" size={18} color={t.textSubtle} /> : null}
    </Pressable>
  );
}

/** Round check-off circle. Hidden-but-spaced when `disabled` and unchecked, so rows stay aligned. */
export function Checkbox({ checked, onPress, disabled, label }: { checked: boolean; onPress: () => void; disabled?: boolean; label: string }) {
  const t = useTheme();
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      accessibilityLabel={label}
      onPress={onPress}
      disabled={disabled}
      hitSlop={10}
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        borderWidth: 1.5,
        borderColor: checked ? t.primary : t.textSubtle,
        backgroundColor: checked ? t.primary : 'transparent',
        alignItems: 'center',
        justifyContent: 'center',
        opacity: disabled && !checked ? 0.35 : 1,
      }}
    >
      {checked ? <Ionicons name="checkmark" size={14} color={t.primaryText} /> : null}
    </Pressable>
  );
}

/** Small selectable chip, for choosing from a handful of options. */
export function Pill({
  label,
  selected,
  onPress,
  leading,
  dot,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
  leading?: ReactNode;
  /** Small colored dot before the label (e.g. a list's color). */
  dot?: string;
}) {
  const t = useTheme();
  if (dot && !leading) leading = <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: selected ? t.primaryText : dot }} />;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.pill,
        { backgroundColor: selected ? t.primary : t.surface, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {leading}
      <Text style={{ fontSize: 14, fontWeight: '500', color: selected ? t.primaryText : t.text }}>{label}</Text>
    </Pressable>
  );
}

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  onSurface,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  /** Set when placed inside a Group, so the track stays visible. */
  onSurface?: boolean;
}) {
  const t = useTheme();
  return (
    <View accessibilityRole="tablist" style={[styles.segmented, { backgroundColor: onSurface ? t.border : t.surface }]}>
      {options.map((o) => {
        const selected = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected }}
            onPress={() => onChange(o.value)}
            style={[styles.segment, selected && [styles.segmentSelected, { backgroundColor: t.bg }]]}
          >
            <Text style={{ fontSize: 14, fontWeight: selected ? '600' : '500', color: selected ? t.text : t.textMuted }}>
              {o.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Avatar({ name, color, size = 32 }: { name: string; color: string; size?: number }) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase())
      .join('') || '?';
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: color, alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ color: '#fff', fontWeight: '600', fontSize: size * 0.38 }}>{initials}</Text>
    </View>
  );
}

export function EmptyState({ icon, title, message }: { icon: IconName; title: string; message: string }) {
  const t = useTheme();
  return (
    <View style={{ alignItems: 'center', gap: space.md, paddingVertical: space.xxl * 1.5, paddingHorizontal: space.xl }}>
      <Ionicons name={icon} size={28} color={t.textSubtle} />
      <Text style={[styles.rowTitle, { color: t.text, fontWeight: '600' }]}>{title}</Text>
      <Text style={[styles.body, { color: t.textMuted, textAlign: 'center', maxWidth: 300 }]}>{message}</Text>
    </View>
  );
}

export function Divider({ label }: { label?: string }) {
  const t = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: t.border }} />
      {label ? <Text style={[styles.small, { color: t.textSubtle }]}>{label}</Text> : null}
      <View style={{ flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: t.border }} />
    </View>
  );
}

export function Loading() {
  const t = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: t.bg }}>
      <ActivityIndicator color={t.textMuted} />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContent: { flexGrow: 1, paddingHorizontal: space.xl, paddingTop: space.xl, paddingBottom: space.xxl },
  screenInner: { width: '100%', maxWidth: 560, alignSelf: 'center', gap: space.lg },
  title: { fontSize: 28, fontWeight: '700', letterSpacing: -0.6 },
  sectionLabel: { fontSize: 13, fontWeight: '500', marginTop: space.lg, marginBottom: -space.sm, marginLeft: space.xs },
  body: { fontSize: 15, lineHeight: 21 },
  small: { fontSize: 13, lineHeight: 18 },
  button: {
    height: 48,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonLabel: { fontSize: 15, fontWeight: '600' },
  input: { height: 48, borderRadius: radius.md, borderWidth: 1, paddingHorizontal: space.lg, fontSize: 15 },
  group: { borderRadius: radius.lg, overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, marginLeft: space.lg },
  row: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md },
  rowTitle: { fontSize: 15 },
  segmented: { flexDirection: 'row', borderRadius: radius.md, padding: 3 },
  segment: { flex: 1, height: 36, alignItems: 'center', justifyContent: 'center', borderRadius: radius.sm + 1 },
  sectionLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    marginTop: space.lg,
    marginBottom: -space.sm,
    marginLeft: space.xs,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 34,
    paddingHorizontal: 14,
    borderRadius: radius.pill,
  },
  segmentSelected: {
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
});
