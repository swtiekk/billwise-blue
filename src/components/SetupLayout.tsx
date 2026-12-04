import React from "react";
import { View, Pressable, ScrollView, KeyboardAvoidingView, StyleSheet } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { C, sh } from "../theme";
import { Text } from "../ui/Text";
import { Btn } from "./Atoms";
import { BottomAction } from "./BottomAction";
import { FocusedStatusBar } from "./FocusedStatusBar";
import { SAFE_TOP } from "../layout";

const TOTAL_STEPS = 4;

/**
 * Shared frame for Setup 1-4 and the Edit screens, in the same style as My billers:
 * a back arrow with the title and a short subtitle, grouped cards below, and one button pinned to the bottom.
 * Pass `step` for the first-time setup to show "Step N of 4" with a progress bar.
 * Leave out `onBack` where there is nowhere to go back to (the first setup step).
 */
export function SetupLayout({
  step,
  title,
  subtitle,
  onBack,
  onNext,
  nextLabel = "Next",
  error,
  children,
}: {
  step?: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onNext: () => void;
  nextLabel?: string;
  error?: string | null;
  /** Kept so older callers still compile; the mascot is no longer shown in this frame. */
  mood?: string;
  children: React.ReactNode;
}) {
  return (
    <View style={{ flex: 1, backgroundColor: C.bg }}>
      <FocusedStatusBar style="dark" />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior="padding">
        <View style={styles.header}>
          {onBack ? (
            <Pressable onPress={onBack} style={[styles.back, sh.sm]} hitSlop={6} accessibilityLabel="Go back">
              <ArrowLeft size={20} color={C.text} strokeWidth={2} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.sub}>{subtitle}</Text> : null}
          </View>
        </View>

        {step != null ? (
          <View style={styles.stepWrap}>
            <View style={styles.progress}>
              {Array.from({ length: TOTAL_STEPS }, (_, i) => (
                <View key={i} style={[styles.seg, i < step && styles.segOn]} />
              ))}
            </View>
            <Text style={styles.stepText}>Step {step} of {TOTAL_STEPS}</Text>
          </View>
        ) : null}

        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {children}
          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>

        <BottomAction>
          <View style={{ flex: 1 }}>
            <Btn onPress={onNext}>{nextLabel}</Btn>
          </View>
        </BottomAction>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { paddingTop: SAFE_TOP, paddingHorizontal: 16, paddingBottom: 12, flexDirection: "row", alignItems: "center", gap: 12 },
  back: { width: 42, height: 42, borderRadius: 21, backgroundColor: C.surface, alignItems: "center", justifyContent: "center" },
  title: { fontSize: 22, fontWeight: "800", color: C.text },
  sub: { fontSize: 12, color: C.muted, marginTop: 1 },
  stepWrap: { paddingHorizontal: 16, paddingBottom: 4 },
  progress: { flexDirection: "row", gap: 6 },
  seg: { flex: 1, height: 6, borderRadius: 3, backgroundColor: "#CFDFFA" },
  segOn: { backgroundColor: C.primary },
  stepText: { fontSize: 12, fontWeight: "600", color: C.primary, marginTop: 6 },
  scroll: { padding: 16, gap: 16, paddingBottom: 24 },
  error: { color: C.red, fontSize: 13 },
});
