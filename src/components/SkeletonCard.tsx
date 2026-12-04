import React, { useEffect, useRef } from "react";
import { Animated, Platform, View, StyleSheet, type StyleProp, type ViewStyle } from "react-native";
import { C } from "../theme";
import { useReducedMotion } from "../hooks/useReducedMotion";

/** A soft pulse shared by every placeholder. Stays still when the phone's "reduce motion" setting is on. */
function usePulse() {
  const reduced = useReducedMotion();
  const o = useRef(new Animated.Value(0.55)).current;
  useEffect(() => {
    if (reduced) {
      o.setValue(0.8);
      return;
    }
    const nd = Platform.OS !== "web";
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(o, { toValue: 1, duration: 700, useNativeDriver: nd }),
        Animated.timing(o, { toValue: 0.55, duration: 700, useNativeDriver: nd }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [o, reduced]);
  return o;
}

/** A softly pulsing placeholder shaped like a bill card, shown while the first load is on its way. */
export function SkeletonCard() {
  const o = usePulse();
  return (
    <Animated.View style={[styles.card, { opacity: o }]}>
      <View style={styles.circle} />
      <View style={{ flex: 1, gap: 8 }}>
        <View style={[styles.bar, { width: "55%" }]} />
        <View style={[styles.bar, { width: "35%", height: 10 }]} />
      </View>
      <View style={[styles.bar, { width: 64 }]} />
    </Animated.View>
  );
}

/** A plain pulsing block, for placeholders of any size (a summary card, a number). */
export function SkeletonBlock({ height, width, style }: { height: number; width?: number | `${number}%`; style?: StyleProp<ViewStyle> }) {
  const o = usePulse();
  return <Animated.View style={[styles.block, { height, width: width ?? "100%", opacity: o }, style]} />;
}

const styles = StyleSheet.create({
  card: { backgroundColor: C.surface, borderRadius: 22, padding: 14, flexDirection: "row", alignItems: "center", gap: 12 },
  circle: { width: 44, height: 44, borderRadius: 22, backgroundColor: C.primaryLt },
  bar: { height: 14, borderRadius: 7, backgroundColor: C.primaryLt },
  block: { borderRadius: 22, backgroundColor: C.primaryLt },
});
