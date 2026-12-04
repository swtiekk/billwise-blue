import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, Platform, Pressable, type PressableProps, type StyleProp, type ViewStyle } from "react-native";
import { useReducedMotion } from "../hooks/useReducedMotion";

/**
 * Small motion helpers shared by the whole app. Every one of them respects the phone's
 * "reduce motion" setting: with it on, things appear in place without moving.
 */

// The native animation driver doesn't exist in a browser.
const ND = Platform.OS !== "web";

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

/** A Pressable that shrinks a little while pressed and springs back, so every tap feels answered. */
export function PressableScale({
  style,
  scaleTo = 0.97,
  children,
  onPressIn,
  onPressOut,
  ...rest
}: Omit<PressableProps, "style" | "children"> & {
  style?: StyleProp<ViewStyle>;
  scaleTo?: number;
  children?: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const scale = useRef(new Animated.Value(1)).current;
  const [pressed, setPressed] = useState(false);

  const springTo = (toValue: number) =>
    Animated.spring(scale, { toValue, useNativeDriver: ND, speed: 40, bounciness: toValue === 1 ? 6 : 0 }).start();

  return (
    <AnimatedPressable
      {...rest}
      onPressIn={(e) => {
        setPressed(true);
        if (!reduced) springTo(scaleTo);
        onPressIn?.(e);
      }}
      onPressOut={(e) => {
        setPressed(false);
        if (!reduced) springTo(1);
        onPressOut?.(e);
      }}
      style={[style, { transform: [{ scale }] }, reduced && pressed ? { opacity: 0.8 } : null]}
    >
      {children}
    </AnimatedPressable>
  );
}

/** Fades and lifts its content in once, when it first appears. `index` staggers items in a list. */
export function FadeIn({ index = 0, children, style }: { index?: number; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(v, {
      toValue: 1,
      duration: 260,
      delay: Math.min(index, 8) * 45,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: ND,
    }).start();
    // only on first appearance
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reduced) return <Animated.View style={style}>{children}</Animated.View>;
  return (
    <Animated.View
      style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Wraps a whole screen so it fades in when it opens. Used only in a web browser: phones already have
 * their own screen transitions, and browsers don't run them.
 */
export function ScreenFade({ children }: { children: React.ReactNode }) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(v, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: ND }).start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (reduced) return <Animated.View style={{ flex: 1 }}>{children}</Animated.View>;
  return (
    <Animated.View
      style={{ flex: 1, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}
    >
      {children}
    </Animated.View>
  );
}

/** A colour that fades from its old value to its new one whenever it changes (e.g. Stable -> At risk). */
export function useAnimatedColor(color: string) {
  const reduced = useReducedMotion();
  const v = useRef(new Animated.Value(1)).current;
  const current = useRef(color);
  const [pair, setPair] = useState<[string, string]>([color, color]);

  useEffect(() => {
    if (color === current.current) return;
    const from = current.current;
    current.current = color;
    setPair([from, color]);
    v.setValue(0);
    Animated.timing(v, { toValue: 1, duration: reduced ? 0 : 450, easing: Easing.inOut(Easing.quad), useNativeDriver: false }).start();
  }, [color, reduced, v]);

  return v.interpolate({ inputRange: [0, 1], outputRange: pair });
}
