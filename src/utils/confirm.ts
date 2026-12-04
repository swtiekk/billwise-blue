import { Alert, Platform } from "react-native";

/**
 * Ask the user to confirm an action. React Native's Alert with buttons does nothing in a web browser,
 * so on the web the browser's own confirm box is used instead.
 */
export function confirmAction(title: string, message: string, confirmLabel: string, onConfirm: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(`${title}\n\n${message}`)) onConfirm();
    return;
  }
  Alert.alert(title, message, [
    { text: "Cancel", style: "cancel" },
    { text: confirmLabel, style: "destructive", onPress: onConfirm },
  ]);
}

/** Show a short message. Alert does nothing in a web browser, so the browser's alert box is used there. */
export function showMessage(title: string, message: string) {
  if (Platform.OS === "web") {
    window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message);
}
