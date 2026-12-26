import React from "react";
import { Keyboard, Platform } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/**
 * Space the keyboard takes from the bottom of the window, 0 when closed.
 * KeyboardAvoidingView keeps a stale gap after closing on edge-to-edge Android.
 */
export function useKeyboardInset(): number {
  const { bottom } = useSafeAreaInsets();
  const [height, setHeight] = React.useState(0);

  React.useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (e) =>
      setHeight(e.endCoordinates.height)
    );
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () => setHeight(0));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (height === 0) return 0;
  // Android reports the height without the navigation bar underneath it.
  return Platform.OS === "android" ? height + bottom : height;
}
