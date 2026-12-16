import React from "react";
import { View, StyleSheet } from "react-native";
import { Check } from "lucide-react-native";
import { C } from "../theme";
import { Text } from "../ui/Text";

/** The checks behind the meter. A password needs the first two to be accepted. */
export const PASSWORD_CHECKS: { label: string; test: (p: string) => boolean }[] = [
  { label: "At least 8 characters", test: (p) => p.length >= 8 },
  { label: "Letters and numbers", test: (p) => /[A-Za-z]/.test(p) && /\d/.test(p) },
  { label: "Upper and lower case", test: (p) => /[a-z]/.test(p) && /[A-Z]/.test(p) },
  { label: "A symbol, like ! or #", test: (p) => /[^A-Za-z0-9]/.test(p) },
];

/** 0 = empty, 1 = Weak, 2 = Fair, 3 = Strong. */
export function passwordScore(p: string): 0 | 1 | 2 | 3 {
  if (!p) return 0;
  const passed = PASSWORD_CHECKS.filter((c) => c.test(p)).length;
  if (passed <= 1 || p.length < 8) return 1;
  if (passed <= 3) return 2;
  return 3;
}

/** True when the password meets the minimum (at least 8 characters, with letters and numbers). */
export const passwordAcceptable = (p: string) => PASSWORD_CHECKS[0].test(p) && PASSWORD_CHECKS[1].test(p);

const LEVELS = [
  { label: "", color: "#D3E1FA" },
  { label: "Weak", color: C.red },
  { label: "Fair", color: "#E07B1F" },
  { label: "Strong", color: "#0B8F6A" },
];

/** Password strength indicator shown under the password field (panel comment #2). */
export function PasswordStrength({ password }: { password: string }) {
  if (!password) return null;
  const score = passwordScore(password);
  const level = LEVELS[score];
  return (
    <View style={styles.wrap} accessibilityLabel={`Password strength: ${level.label}`}>
      <View style={styles.barRow}>
        {[1, 2, 3].map((i) => (
          <View key={i} style={[styles.bar, { backgroundColor: i <= score ? level.color : "#E3ECFB" }]} />
        ))}
        <Text style={[styles.level, { color: level.color }]}>{level.label}</Text>
      </View>
      {PASSWORD_CHECKS.map((c) => {
        const ok = c.test(password);
        return (
          <View key={c.label} style={styles.check}>
            <Check size={14} color={ok ? "#0B8F6A" : C.muted} strokeWidth={ok ? 2.6 : 1.8} />
            <Text style={[styles.checkText, ok && { color: C.text }]}>{c.label}</Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginTop: -8, marginBottom: 16, gap: 4 },
  barRow: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 4 },
  bar: { flex: 1, height: 6, borderRadius: 3 },
  level: { fontSize: 12, fontWeight: "700", minWidth: 48, textAlign: "right" },
  check: { flexDirection: "row", alignItems: "center", gap: 6 },
  checkText: { fontSize: 12, color: C.muted },
});
