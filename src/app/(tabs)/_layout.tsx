import Navbar from "@/components/navbar";
import { LinearGradient } from "expo-linear-gradient";
import { Tabs } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { Car, Home, Receipt, ShoppingBasket, User } from "lucide-react-native";
import React, { useEffect, useState } from "react";

import {
  Keyboard,
  LayoutChangeEvent,
  Platform,
  Pressable,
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

// Only values that must be passed as props (icon colors, tab options)
const PALETTE = {
  active: "#0B875B",
  inactive: "#64748B",
};

const SPRING_CONFIG = {
  damping: 20,
  stiffness: 250,
  mass: 0.85,
};

const BAR_PADDING = 6;
const LINE_WIDTH = 28;

type FloatingTabButtonProps = {
  label: string;
  focused: boolean;
  badge?: string | number;
  icon?: React.ReactNode;
  accessibilityLabel?: string;
  testID?: string;
  onPress: () => void;
};

function FloatingTabButton({
  label,
  focused,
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

  const hasBadge = badge !== undefined && badge !== null && badge !== "";

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="tab"
      accessibilityState={{ selected: focused }}
      android_ripple={{ color: "rgba(11, 135, 91, 0.12)", borderless: true }}
      onPress={onPress}
      testID={testID}
      className="h-14 flex-1 items-center justify-center rounded-[28px] active:scale-95 active:opacity-80"
    >
      <Animated.View
        style={iconAnimatedStyle}
        className="relative h-6 items-center justify-center"
      >
        {icon}
        {hasBadge && (
          <View className="absolute -right-[10px] -top-1 h-4 min-w-4 items-center justify-center rounded-full border-[1.5px] border-white bg-[#EF4444] px-1">
            <Text className="text-[9px] leading-[11px] font-poppins-semibold text-white">
              {typeof badge === "number" && badge > 99 ? "99+" : badge}
            </Text>
          </View>
        )}
      </Animated.View>

      <Animated.Text
        maxFontSizeMultiplier={1.1}
        numberOfLines={1}
        style={labelAnimatedStyle}
        className={`mt-0.5 text-[10.5px] tracking-[0.1px] ${
          focused
            ? "font-poppins-semibold text-[#0B875B]"
            : "font-poppins-medium text-[#64748B]"
        }`}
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
  const innerWidth = Math.max(barWidth - BAR_PADDING * 2, 0);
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
    transform: [
      {
        translateX: activeIndex.value * tabWidth + (tabWidth - LINE_WIDTH) / 2,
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
      className="absolute left-[14px] right-[14px] z-50"
      style={[
        { bottom: Math.max(insets.bottom + 6, 14) },
        containerAnimatedStyle,
      ]}
    >
      <View
        onLayout={handleLayout}
        className="h-[68px] w-full flex-row items-center rounded-[34px] border border-[#DCEAE3] bg-white px-[6px] shadow-xl shadow-[#091E18]/20"
      >
        {tabWidth > 0 && (
          <Animated.View
            pointerEvents="none"
            style={indicatorStyle}
            className="absolute left-[6px] h-[54px]"
          >
            {/* glow */}
            <View
              className="absolute rounded-[30px] bg-[#34D399]/30"
              style={{
                top: -2,
                left: -2,
                right: -2,
                bottom: -2,
                shadowColor: "#0B875B",
                shadowOpacity: 0.4,
                shadowRadius: 8,
                shadowOffset: { width: 0, height: 2 },
              }}
            />
            {/* gradient pill */}
            <LinearGradient
              colors={["#E3F6ED", "#A7F3D0"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={{
                flex: 1,
                borderRadius: 27,
                borderWidth: 1,
                borderColor: "#BCE8D3",
              }}
            />
          </Animated.View>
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
            />
          );
        })}
      </View>
    </Animated.View>
  );
}

function HeaderWrapper({
  showBarangayPicker = true,
}: {
  showBarangayPicker?: boolean;
}) {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-white" style={{ paddingTop: insets.top }}>
      <StatusBar style="dark" />
      <Navbar showBarangayPicker={showBarangayPicker} />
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
          headerShown: false,
          tabBarIcon: ({ color, size, focused }) => (
            <Car color={color} size={size} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
      <Tabs.Screen
        name="order"
        options={{
          title: "Orders",
          header: () => <HeaderWrapper showBarangayPicker={false} />,
          tabBarBadge: 2, // replace with your active order count, undefined hides it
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
          headerShown: true,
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
          header: () => <HeaderWrapper showBarangayPicker={false} />,
          tabBarIcon: ({ color, size, focused }) => (
            <User color={color} size={size} strokeWidth={focused ? 2.4 : 1.8} />
          ),
        }}
      />
    </Tabs>
  );
}
