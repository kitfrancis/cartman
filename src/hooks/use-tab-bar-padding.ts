// hooks/use-tab-bar-padding.ts
import { useSafeAreaInsets } from "react-native-safe-area-context";

export function useTabBarPadding() {
  const insets = useSafeAreaInsets();
  // bar height (68) + its bottom offset + breathing room
  return 68 + Math.max(insets.bottom + 6, 14) + 16;
}
