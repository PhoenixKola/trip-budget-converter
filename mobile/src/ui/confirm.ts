import { Alert } from "react-native";

export function confirm(question: string, yes: string, no: string, onYes: () => void): void {
  Alert.alert(question, undefined, [
    { text: no, style: "cancel" },
    { text: yes, style: "destructive", onPress: onYes }
  ]);
}
