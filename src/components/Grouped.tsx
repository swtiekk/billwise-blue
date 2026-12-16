import React, { useState } from "react";
import { View, Pressable, TextInput, StyleSheet } from "react-native";
import { ChevronDown, Check } from "lucide-react-native";
import { C, sh } from "../theme";
import { Text } from "../ui/Text";
import { Sheet } from "./Sheet";
import { PressableScale } from "./Motion";
import { FONT, MAX_SYSTEM_FONT_MULTIPLIER, BASE_TEXT_SCALE } from "../typography";
import { useTextScale } from "../context/TextSizeContext";

/**
 * The grouped-list look of My billers, shared by the setup and edit screens:
 * a small section label, a white card of rows with thin dividers, and pill buttons.
 */

export function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

export function Note({ children }: { children: React.ReactNode }) {
  return <Text style={styles.note}>{children}</Text>;
}

/** "Fields marked * are required." Shown on forms that have required fields (panel comment #1). */
export function RequiredNote() {
  return (
    <Text style={styles.note}>
      Fields marked <Text style={styles.req}>*</Text> are required.
    </Text>
  );
}

/** A white rounded card. Rows inside it get dividers between them (pass `last` on the final row). */
export function Group({ children }: { children: React.ReactNode }) {
  return <View style={[styles.group, sh.sm]}>{children}</View>;
}

/** One row of a group: optional leading icon/avatar, a title (+ small sub), and something on the right. */
export function GroupRow({
  left,
  title,
  sub,
  right,
  onPress,
  last,
}: {
  left?: React.ReactNode;
  title: string;
  sub?: string;
  right?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const body = (
    <>
      {left ? <View style={styles.leftWrap}>{left}</View> : null}
      <View style={{ flex: 1, minWidth: 0 }}>
        <Text style={styles.rowTitle} numberOfLines={1}>{title}</Text>
        {sub ? <Text style={styles.rowSub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {right}
    </>
  );
  if (!onPress) return <View style={[styles.row, !last && styles.divider]}>{body}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.row, !last && styles.divider, pressed && { opacity: 0.7 }]}>
      {body}
    </Pressable>
  );
}

/** Round icon or initials badge used at the start of a row. */
export function RowBadge({ children }: { children: React.ReactNode }) {
  return <View style={styles.badge}>{children}</View>;
}

/** The slim pill button ("Add earner", "Scan a bill"). */
export function PillButton({ icon, label, onPress }: { icon?: React.ReactNode; label: string; onPress: () => void }) {
  return (
    <PressableScale onPress={onPress} style={styles.pill} accessibilityRole="button">
      {icon}
      <Text style={styles.pillLabel}>{label}</Text>
    </PressableScale>
  );
}

/**
 * A row whose value is picked from a list: "How often   Twice a month ⌄". Tapping it opens a bottom sheet.
 * `display` can show a shorter text than the option itself.
 */
export function PickerRow({
  label,
  value,
  placeholder = "Choose",
  options,
  onChange,
  display,
  required,
  last,
}: {
  label: string;
  value: string | null;
  placeholder?: string;
  options: string[];
  onChange: (v: string) => void;
  display?: (v: string) => string;
  /** Adds a red * after the label (panel comment #1). */
  required?: boolean;
  last?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const shown = value ? (display ? display(value) : value) : placeholder;
  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.row, !last && styles.divider, pressed && { opacity: 0.7 }]}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${shown}`}
      >
        <Text style={styles.pickLabel}>
          {label}
          {required ? <Text style={styles.req}> *</Text> : null}
        </Text>
        <View style={styles.pickValueWrap}>
          <Text style={[styles.pickValue, !value && { color: C.muted }]} numberOfLines={1}>{shown}</Text>
          <ChevronDown size={16} color={value ? C.primary : C.muted} strokeWidth={2.2} />
        </View>
      </Pressable>
      <Sheet visible={open} onClose={() => setOpen(false)} title={label}>
        {options.map((o) => {
          const on = o === value;
          return (
            <Pressable
              key={o}
              onPress={() => {
                onChange(o);
                setOpen(false);
              }}
              style={({ pressed }) => [styles.option, on && styles.optionOn, pressed && { opacity: 0.85 }]}
            >
              <Text style={[styles.optionText, on && { color: C.primary, fontWeight: "700" }]}>{o}</Text>
              {on ? <Check size={18} color={C.primary} strokeWidth={2.4} /> : null}
            </Pressable>
          );
        })}
      </Sheet>
    </>
  );
}

/** A row with a small amount box on the right: "Food   ₱ [300]". */
export function AmountRow({
  left,
  label,
  value,
  onChange,
  suffix,
  required,
  last,
}: {
  left?: React.ReactNode;
  label: string;
  value: string;
  onChange: (v: string) => void;
  suffix?: string;
  /** Adds a red * after the label (panel comment #1). */
  required?: boolean;
  last?: boolean;
}) {
  const scale = useTextScale() * BASE_TEXT_SCALE;
  return (
    <View style={[styles.row, !last && styles.divider]}>
      {left ? <View style={styles.leftWrap}>{left}</View> : null}
      <Text style={[styles.rowTitle, { flex: 1, minWidth: 0 }]} numberOfLines={1}>
        {label}
        {required ? <Text style={styles.req}> *</Text> : null}
      </Text>
      <View style={styles.amountBox}>
        <Text style={styles.peso}>₱</Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="numeric"
          placeholder="0"
          placeholderTextColor="#9DB0D6"
          maxFontSizeMultiplier={MAX_SYSTEM_FONT_MULTIPLIER}
          accessibilityLabel={label}
          style={[styles.amountInput, { fontFamily: FONT.regular, fontSize: 15 * scale }]}
        />
      </View>
      {suffix ? <Text style={styles.suffix}>{suffix}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  req: { color: C.red, fontWeight: "700" },
  sectionLabel: { fontSize: 13, fontWeight: "600", color: C.sub, marginLeft: 4, marginBottom: -8 },
  note: { fontSize: 12, color: C.muted, lineHeight: 18, marginLeft: 4, marginTop: -6 },
  group: { backgroundColor: C.surface, borderRadius: 22, paddingHorizontal: 14 },
  row: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 13, minHeight: 56 },
  divider: { borderBottomWidth: 1, borderBottomColor: "#E6EEFB" },
  leftWrap: { alignItems: "center", justifyContent: "center" },
  badge: { width: 40, height: 40, borderRadius: 20, backgroundColor: C.primaryLt, alignItems: "center", justifyContent: "center" },
  rowTitle: { fontSize: 15, fontWeight: "600", color: C.text },
  rowSub: { fontSize: 12, color: C.muted, marginTop: 2 },
  pill: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 8, backgroundColor: C.surface, borderRadius: 99, paddingVertical: 12, borderWidth: 1, borderColor: "#D3E1FA" },
  pillLabel: { fontSize: 14, fontWeight: "700", color: C.primary },
  pickLabel: { fontSize: 15, color: C.text, flexShrink: 0 },
  pickValueWrap: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "flex-end", gap: 6, minWidth: 0 },
  pickValue: { fontSize: 15, fontWeight: "700", color: C.primary, flexShrink: 1, textAlign: "right" },
  option: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 52, borderRadius: 16, paddingHorizontal: 16, backgroundColor: "#F3F7FF", marginBottom: 8 },
  optionOn: { backgroundColor: C.primaryLt },
  optionText: { fontSize: 15, color: C.text, flexShrink: 1 },
  amountBox: { flexDirection: "row", alignItems: "center", gap: 4, borderWidth: 1.5, borderColor: "#D3E1FA", borderRadius: 14, paddingHorizontal: 10, height: 42, width: 124, flexShrink: 0 },
  peso: { fontSize: 15, color: C.muted },
  // width 0 + flex 1: on the web a text box has a built-in width (about 20 letters) that pushed the box out of the card.
  amountInput: { flex: 1, width: 0, minWidth: 0, color: C.text, textAlign: "right", paddingVertical: 0 },
  suffix: { fontSize: 12, color: C.muted },
});
