import Navbar from "@/components/navbar";
import { Tabs } from "expo-router";
import type { BottomTabBarProps } from "expo-router/js-tabs";
import { Car, Home, Receipt, ShoppingBasket, User } from "lucide-react-native";
import { useEffect } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const ACTIVE_TINT = "#0F9D6B";
const INACTIVE_TINT = "#94A3B8";

type FloatingTabButtonProps = {
  label: string;
  focused: boolean;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
  testID?: string;
  onPress: () => void;
};

function FloatingTabButton({
  label,
  focused,
  icon,
  accessibilityLabel,
  testID,
  onPress,
}: FloatingTabButtonProps) {
  const progress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    progress.value = withTiming(focused ? 1 : 0, { duration: 180 });
  }, [focused, progress]);

  const activeBackgroundStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [
      {
        scale: interpolate(progress.value, [0, 1], [0.82, 1]),
      },
    ],
  }));

  const contentStyle = useAnimatedStyle(() => ({
    transform: [
      {
        scale: interpolate(progress.value, [0, 1], [0.96, 1]),
      },
    ],
  }));

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      android_ripple={{ color: "#0F9D6B20", borderless: false }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tabButton,
        pressed && styles.tabButtonPressed,
      ]}
      testID={testID}
    >
      <Animated.View
        pointerEvents="none"
        style={[styles.activeBackground, activeBackgroundStyle]}
      />
      <Animated.View style={[styles.tabContent, contentStyle]}>
        {icon}
        <Text
          maxFontSizeMultiplier={1.15}
          style={[
            styles.tabLabel,
            { color: focused ? ACTIVE_TINT : INACTIVE_TINT },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
}

function FloatingTabBar({
  state,
  descriptors,
  navigateToTab,
}: BottomTabBarProps) {
  const insets = useSafeAreaInsets();

  return (
    <View
      pointerEvents="box-none"
      style={[styles.tabBarContainer, { bottom: insets.bottom + 8 }]}
    >
      <View style={styles.tabBar}>
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];
          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : options.title ?? route.name;
          const icon = options.tabBarIcon?.({
            focused,
            color: focused ? ACTIVE_TINT : INACTIVE_TINT,
            size: 22,
          });

          return (
            <FloatingTabButton
              accessibilityLabel={options.tabBarAccessibilityLabel}
              focused={focused}
              icon={icon}
              key={route.key}
              label={label}
              onPress={() => navigateToTab(route.key)}
              testID={options.tabBarButtonTestID}
            />
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        header: () => (
          <SafeAreaView edges={["top"]} className="bg-[#0F2A24]">
            <Navbar />
          </SafeAreaView>
        ),
        tabBarActiveTintColor: ACTIVE_TINT,
        tabBarInactiveTintColor: INACTIVE_TINT,
        tabBarHideOnKeyboard: true,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <Home
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="hatud"
        options={{
          title: "Hatud",
          tabBarIcon: ({ color, size, focused }) => (
            <Car size={size} color={color} strokeWidth={focused ? 2.5 : 1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="order"
        options={{
          title: "Orders",
          tabBarIcon: ({ color, size, focused }) => (
            <Receipt
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="pabakal"
        options={{
          title: "Pabakal",
          tabBarIcon: ({ color, size, focused }) => (
            <ShoppingBasket
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, size, focused }) => (
            <User
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    left: 16,
    right: 16,
  },
  tabBar: {
    height: 72,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 8,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#E8F1ED",
    elevation: 12,
    shadowColor: "#0F2A24",
    shadowOpacity: 0.12,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
  },
  tabButton: {
    flex: 1,
    height: 56,
    marginHorizontal: 2,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  tabButtonPressed: {
    opacity: 0.72,
  },
  activeBackground: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 20,
    backgroundColor: "#D9F2E4",
  },
  tabContent: {
    alignItems: "center",
    justifyContent: "center",
  },
  tabLabel: {
    marginTop: 2,
    fontFamily: "Poppins-Medium",
    fontSize: 10,
  },
});
