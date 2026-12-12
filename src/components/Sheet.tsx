import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Modal, View, Pressable, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { C } from "../theme";
import { Text } from "../ui/Text";
import { useReducedMotion } from "../hooks/useReducedMotion";

// The native animation driver doesn't exist in a browser.
const ND = Platform.OS !== "web";

/**
 * Bottom sheet, same soft style as the dropdown list in <Sel>.
 * The dark backdrop fades in while the white panel springs up from the bottom (instead of the whole thing
 * sliding up together), and both run in reverse when it closes. With "reduce motion" on, it just appears.
 */
export function Sheet({
  visible,
  onClose,
  title,
  children,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const [mounted, setMounted] = useState(visible);
  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(0)).current; // 0 = hidden below the screen, 1 = in place

  useEffect(() => {
    if (visible) {
      setMounted(true);
      if (reduced) {
        fade.setValue(1);
        slide.setValue(1);
        return;
      }
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 200, easing: Easing.out(Easing.quad), useNativeDriver: ND }),
        Animated.spring(slide, { toValue: 1, useNativeDriver: ND, damping: 22, stiffness: 220, mass: 0.9 }),
      ]).start();
    } else if (mounted) {
      if (reduced) {
        setMounted(false);
        return;
      }
      Animated.parallel([
        Animated.timing(fade, { toValue: 0, duration: 180, easing: Easing.in(Easing.quad), useNativeDriver: ND }),
        Animated.timing(slide, { toValue: 0, duration: 200, easing: Easing.in(Easing.cubic), useNativeDriver: ND }),
      ]).start(({ finished }) => finished && setMounted(false));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible, reduced]);

  const translateY = slide.interpolate({ inputRange: [0, 1], outputRange: [400, 0] });

  return (
    <Modal visible={mounted} transparent animationType="none" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined} style={styles.wrap}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: fade }]} />
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel="Close" />
        <Animated.View style={[styles.sheet, { transform: [{ translateY }] }]}>
          <View style={styles.handle} />
          <Text style={styles.title}>{title}</Text>
          {/* Long lists (like the 31 payday options) scroll inside the sheet instead of running off the screen. */}
          <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, justifyContent: "flex-end" },
  backdrop: { backgroundColor: "rgba(18,41,95,0.45)" },
  sheet: { backgroundColor: "#FFF", borderTopLeftRadius: 28, borderTopRightRadius: 28, paddingHorizontal: 20, paddingTop: 10, paddingBottom: 12, maxHeight: "85%" },
  scroll: { flexGrow: 0, flexShrink: 1 },
  scrollContent: { paddingBottom: 16 },
  handle: { alignSelf: "center", width: 40, height: 5, borderRadius: 3, backgroundColor: "#D3E1FA", marginBottom: 14 },
  title: { fontSize: 20, fontWeight: "800", color: C.text, marginBottom: 16 },
});
