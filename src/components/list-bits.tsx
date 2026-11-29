import { Ionicons } from '@expo/vector-icons';
import { useState, type ReactNode } from 'react';
import { Pressable, ScrollView, TextInput, View, type TextStyle } from 'react-native';

import { radius, space, useTheme } from '@/lib/theme';

/** Single-line "add something" field that submits on Enter and clears itself. */
export function AddBar({
  placeholder,
  onSubmit,
  value,
  onChangeText,
}: {
  placeholder: string;
  onSubmit: (text: string) => void;
  value?: string;
  onChangeText?: (text: string) => void;
}) {
  const t = useTheme();
  const [own, setOwn] = useState('');
  const text = value ?? own;
  const setText = onChangeText ?? setOwn;

  function submit() {
    if (!text.trim()) return;
    onSubmit(text.trim());
    setText('');
  }

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.surface, borderRadius: radius.md, paddingLeft: space.lg }}>
      <Ionicons name="add" size={20} color={t.primary} />
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={placeholder}
        placeholderTextColor={t.textSubtle}
        onSubmitEditing={submit}
        submitBehavior="submit"
        returnKeyType="done"
        accessibilityLabel={placeholder}
        style={[{ flex: 1, height: 48, paddingHorizontal: space.md, fontSize: 15, color: t.text }, { outlineStyle: 'none' } as unknown as TextStyle]}
      />
      {text.trim() ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Add" onPress={submit} hitSlop={8} style={{ paddingHorizontal: space.lg }}>
          <Ionicons name="arrow-up-circle" size={26} color={t.primary} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Horizontally scrolling row of pills. */
export function PillRow({ children }: { children: ReactNode }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm }} style={{ flexGrow: 0 }}>
      {children}
    </ScrollView>
  );
}

/** Title row with a small action on the right (e.g. "Edit lists"). */
export function TitleRow({ title, action }: { title: ReactNode; action?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.md }}>
      {title}
      {action}
    </View>
  );
}
