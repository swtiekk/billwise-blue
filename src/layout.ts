import { Platform } from "react-native";

/**
 * Space above the first thing on a screen. A phone needs room for its status bar (clock, battery);
 * a web browser has none, so the same space there was an empty gap at the top.
 */
export const SAFE_TOP: number = Platform.OS === "web" ? 20 : 56;
