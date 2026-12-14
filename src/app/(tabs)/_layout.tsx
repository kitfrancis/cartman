import Navbar from "@/components/navbar";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Car, Home, Receipt, ShoppingBasket, User } from "lucide-react-native";
import React, { useEffect, useState } from "react";
import {
  Keyboard,
  LayoutChangeEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type TabBarProps = Parameters<
  NonNullable<React.ComponentProps<typeof Tabs>["tabBar"]>
>[0];

const PALETTE = {
  headerBg: "#167947",
  active: "#0B875B",
  activePill: "#E3F6ED",
  activePillBorder: "#BCE8D3",
  inactive: "#64748B",
  surface: "#FFFFFF",
  border: "#DCEAE3",
  badgeBg: "#EF4444",
};

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 250,
  mass: 0.85,
};

type FloatingTabButtonProps = {
  label: string;
  focused: boolean;
  width?: number;
  badge?: string | number;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
  testID?: string;
  onPress: () => void;
};

function FloatingTabButton({
  label,
  focused,
  width,
  badge,
  icon,
  accessibilityLabel,
  testID,
  onPress,
}: FloatingTabButtonProps) {
  const focusProgress = useSharedValue(focused ? 1 : 0);

  useEffect(() => {
    focusProgress.value = withSpring(focused ? 1 : 0, SPRING_CONFIG);
  }, [focused, focusProgress]);

  const iconAnimatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(focusProgress.value, [0, 1], [0, -1.5]) },
      { scale: interpolate(focusProgress.value, [0, 1], [0.95, 1.06]) },
    ],
  }));

  const labelAnimatedStyle = useAnimatedStyle(() => ({
    opacity: interpolate(focusProgress.value, [0, 1], [0.85, 1]),
    transform: [
      { translateY: interpolate(focusProgress.value, [0, 1], [0, -0.5]) },
    ],
  }));

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      android_ripple={{ color: "rgba(11, 135, 91, 0.12)", borderless: true }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tabButton,
        width && width > 0 ? { width } : styles.tabButtonFlex,
        pressed && styles.tabButtonPressed,
      ]}
      testID={testID}
    >
      <Animated.View style={[styles.iconWrap, iconAnimatedStyle]}>
        {icon}
        {badge !== undefined && badge !== null && badge !== "" && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>
              {typeof badge === "number" && badge > 99 ? "99+" : badge}
            </Text>
          </View>
        )}
      </Animated.View>

      <Animated.Text
        maxFontSizeMultiplier={1.1}
        numberOfLines={1}
        style={[
          styles.tabLabel,
          {
            color: focused ? PALETTE.active : PALETTE.inactive,
            fontFamily: focused ? "Poppins-SemiBold" : "Poppins-Medium",
          },
          labelAnimatedStyle,
        ]}
      >
        {label}
      </Animated.Text>
    </Pressable>
  );
}

function FloatingTabBar({ state, descriptors, navigateToTab }: TabBarProps) {
  const insets = useSafeAreaInsets();
  const [barWidth, setBarWidth] = useState(0);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const tabCount = state.routes.length;
  const horizontalPadding = 6;
  const innerWidth = Math.max(barWidth - horizontalPadding * 2, 0);
  const tabWidth = tabCount > 0 ? innerWidth / tabCount : 0;

  const activeIndex = useSharedValue(state.index);
  const keyboardOffset = useSharedValue(0);

  useEffect(() => {
    activeIndex.value = withSpring(state.index, SPRING_CONFIG);
  }, [state.index, activeIndex]);

  useEffect(() => {
    const showEvent =
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow";
    const hideEvent =
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide";

    const showSub = Keyboard.addListener(showEvent, () => {
      setKeyboardVisible(true);
      keyboardOffset.value = withTiming(120, { duration: 180 });
    });
    const hideSub = Keyboard.addListener(hideEvent, () => {
      setKeyboardVisible(false);
      keyboardOffset.value = withTiming(0, { duration: 220 });
    });

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [keyboardOffset]);

  const handleLayout = (e: LayoutChangeEvent) => {
    const measuredWidth = e.nativeEvent.layout.width;
    if (measuredWidth > 0 && measuredWidth !== barWidth) {
      setBarWidth(measuredWidth);
    }
  };

  const indicatorStyle = useAnimatedStyle(() => ({
    width: Math.max(tabWidth - 6, 0),
    transform: [
      {
        translateX: activeIndex.value * tabWidth + 3,
      },
    ],
  }));

  const containerAnimatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: keyboardOffset.value }],
    opacity: interpolate(keyboardOffset.value, [0, 120], [1, 0]),
  }));

  return (
    <Animated.View
      pointerEvents={keyboardVisible ? "none" : "box-none"}
      style={[
        styles.tabBarContainer,
        { bottom: Math.max(insets.bottom + 6, 14) },
        containerAnimatedStyle,
      ]}
    >
      <View onLayout={handleLayout} style={styles.tabBar}>
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[styles.glidingPill, indicatorStyle]}
          />
        )}

        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const { options } = descriptors[route.key];

          const label =
            typeof options.tabBarLabel === "string"
              ? options.tabBarLabel
              : (options.title ?? route.name);

          const icon = options.tabBarIcon?.({
            focused,
            color: focused ? PALETTE.active : PALETTE.inactive,
            size: 21,
          });

          const badge =
            "tabBarBadge" in options
              ? (options.tabBarBadge as string | number | undefined)
              : undefined;

          return (
            <FloatingTabButton
              accessibilityLabel={options.tabBarAccessibilityLabel}
              badge={badge}
              focused={focused}
              icon={icon}
              key={route.key}
              label={label}
              onPress={() => navigateToTab(route.key)}
              testID={options.tabBarButtonTestID}
              width={tabWidth}
            />
          );
        })}
      </View>
    </Animated.View>
  );
}

function HeaderWrapper() {
  const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top, backgroundColor: PALETTE.headerBg }}>
      <StatusBar style="light" />
      <Navbar />
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs
      tabBar={(props) => <FloatingTabBar {...props} />}
      screenOptions={{
        header: () => <HeaderWrapper />,
        tabBarActiveTintColor: PALETTE.active,
        tabBarInactiveTintColor: PALETTE.inactive,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <Home color={color} size={size} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="hatud"
        options={{
          title: "Hatud",
          tabBarIcon: ({ color, size, focused }) => (
            <Car color={color} size={size} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="order"
        options={{
          title: "Orders",
          tabBarIcon: ({ color, size, focused }) => (
            <Receipt
              color={color}
              size={size}
              strokeWidth={focused ? 2.4 : 1.8}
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
              color={color}
              size={size}
              strokeWidth={focused ? 2.4 : 1.8}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, size, focused }) => (
            <User color={color} size={size} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: "absolute",
    left: 14,
    right: 14,
    zIndex: 50,
  },
  tabBar: {
    width: "100%",
    height: 68,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 6,
    borderRadius: 34,
    backgroundColor: PALETTE.surface,
    borderWidth: 1,
    borderColor: PALETTE.border,
    elevation: 16,
    shadowColor: "#091E18",
    shadowOpacity: 0.14,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  glidingPill: {
    position: "absolute",
    left: 6,
    height: 54,
    borderRadius: 27,
    backgroundColor: PALETTE.activePill,
    borderWidth: 1,
    borderColor: PALETTE.activePillBorder,
  },
  tabButton: {
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 28,
  },
  tabButtonFlex: {
    flex: 1,
    flexBasis: 0,
  },
  tabButtonPressed: {
    opacity: 0.78,
    transform: [{ scale: 0.96 }],
  },
  iconWrap: {
    position: "relative",
    alignItems: "center",
    justifyContent: "center",
    height: 24,
  },
  tabLabel: {
    marginTop: 2,
    fontSize: 10.5,
    letterSpacing: 0.1,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -10,
    minWidth: 16,
    height: 16,
    paddingHorizontal: 4,
    borderRadius: 8,
    backgroundColor: PALETTE.badgeBg,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1.5,
    borderColor: "#FFFFFF",
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontFamily: "Poppins-SemiBold",
    lineHeight: 11,
  },
});
