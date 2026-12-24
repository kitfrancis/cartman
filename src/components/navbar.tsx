import { BARANGAYS } from "@/constants/barangay";
import { useCart } from "@/store/cart";
import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api";

export default function Navbar({
  showBarangayPicker = true,
}: {
  showBarangayPicker?: boolean;
}) {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { isSignedIn, user } = useUser();
  const router = useRouter();

  const displayName =
    user?.firstName ??
    user?.primaryEmailAddress?.emailAddress?.split("@")[0] ??
    "Account";
  const initial = displayName.charAt(0).toUpperCase();

  const unreadCount = useQuery(
    api.notification.unreadCount,
    isSignedIn ? {} : "skip",
  );
  const hasUnread = (unreadCount ?? 0) > 0;

  const [visible, setVisible] = useState(false);
  const [search, setSearch] = useState("");
  const selected = useCart((s) => s.barangay);
  const setSelected = useCart((s) => s.setBarangay);

  const filteredBarangays = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return BARANGAYS;
    return BARANGAYS.filter((b) => b.name.toLowerCase().includes(q));
  }, [search]);

  const progress = useSharedValue(0);

  const openSheet = () => {
    Haptics.selectionAsync();
    setSearch("");
    setVisible(true);
    progress.value = withTiming(1, {
      duration: 280,
      easing: Easing.out(Easing.cubic),
    });
  };

  const closeSheet = () => {
    progress.value = withTiming(
      0,
      { duration: 220, easing: Easing.in(Easing.cubic) },
      (finished) => {
        if (finished) runOnJS(setVisible)(false);
      },
    );
  };

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [height, 0]) },
    ],
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(progress.value, [0, 1], [0, 180])}deg` },
    ],
  }));

  return (
    <View
      className={`w-full gap-2.5 bg-white/95 px-4 pt-2.5 ${
        showBarangayPicker ? "pb-3" : "pb-2.5"
      }`}
      style={{
        borderBottomWidth: 0.5,
        borderBottomColor: "rgba(60, 60, 67, 0.14)",
      }}
    >
      {/* Navigation Header Row */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-2.5">
          <Image
            source={require("@/assets/images/cartman.jpg")}
            className="h-9 w-9 rounded-[11px] bg-[#F2F2F7]"
          />
          <View>
            <Text className="font-poppins-bold text-[16px] leading-[20px] text-[#1C1C1E]">
              Cartman
            </Text>
            <View className="flex-row items-center gap-1">
              <View className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
              <Text
                numberOfLines={1}
                className="font-poppins-medium text-[11px] text-[#8E8E93]"
              >
                San Jose, Antique
              </Text>
            </View>
          </View>
        </View>

        {isSignedIn ? (
          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={() => router.push("/notification")}
              className="h-9 w-9 items-center justify-center rounded-full bg-[#F2F2F7] active:opacity-75"
            >
              <Ionicons
                name="notifications-outline"
                size={20}
                color="#1C1C1E"
              />
              {hasUnread && (
                <View className="absolute -right-0.5 -top-0.5 h-[17px] min-w-[17px] items-center justify-center rounded-full border-[1.5px] border-white bg-[#FF3B30] px-1">
                  <Text
                    className="font-poppins-bold text-[9px] leading-[11px] text-white"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {(unreadCount ?? 0) > 9 ? "9+" : unreadCount}
                  </Text>
                </View>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Open account"
              onPress={() => router.push("/account")}
              className="active:opacity-80"
            >
              {user?.imageUrl ? (
                <Image
                  source={{ uri: user.imageUrl }}
                  className="h-9 w-9 rounded-full bg-[#F2F2F7]"
                  style={{
                    borderWidth: 1.5,
                    borderColor: "#16A34A",
                  }}
                />
              ) : (
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#16A34A]">
                  <Text className="font-poppins-semibold text-[14px] text-white">
                    {initial}
                  </Text>
                </View>
              )}
            </Pressable>
          </View>
        ) : (
          <Pressable
            accessibilityRole="button"
            onPress={() => router.push("/sign-in")}
            className="flex-row items-center gap-1.5 rounded-full bg-[#16A34A]/10 px-3.5 py-2 active:opacity-75"
          >
            <Ionicons name="person-outline" size={15} color="#16A34A" />
            <Text className="font-poppins-semibold text-[13px] text-[#16A34A]">
              Sign In
            </Text>
          </Pressable>
        )}
      </View>

      {showBarangayPicker && (
        <>
          {/* Delivery Barangay Pill */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Select delivery barangay"
            onPress={openSheet}
            className="flex-row items-center gap-2.5 rounded-[14px] bg-[#F2F2F7] px-3 py-2 active:opacity-75"
          >
            <View className="h-7 w-7 items-center justify-center rounded-full bg-[#16A34A]">
              <Ionicons name="location-sharp" size={14} color="#FFFFFF" />
            </View>

            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="font-poppins-semibold text-[13px] text-[#1C1C1E]"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {selected.name}
                <Text className="font-poppins text-[#8E8E93]">
                  {" "}
                  · ₱{selected.fee} · {selected.eta} min
                </Text>
              </Text>
            </View>

            <Animated.View style={chevronStyle}>
              <Ionicons name="chevron-down" size={16} color="#8E8E93" />
            </Animated.View>
          </Pressable>

          {/* iOS Barangay Sheet */}
          <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={closeSheet}
          >
            <View className="flex-1 justify-end">
              <Animated.View
                style={backdropStyle}
                className="absolute inset-0 bg-black/45"
              >
                <Pressable className="flex-1" onPress={closeSheet} />
              </Animated.View>

              <Animated.View
                style={sheetStyle}
                className="max-h-[82%] rounded-t-[26px] bg-[#F2F2F7] pt-2.5"
              >
                {/* Grabber Handle */}
                <View className="mb-3 items-center">
                  <View className="h-1 w-9 rounded-full bg-[#D1D1D6]" />
                </View>

                {/* Sheet Header */}
                <View className="flex-row items-center justify-between px-5 pb-3">
                  <View>
                    <Text className="font-poppins-semibold text-[11px] uppercase tracking-wider text-[#16A34A]">
                      San Jose de Buenavista
                    </Text>
                    <Text className="font-poppins-bold text-[19px] text-[#1C1C1E]">
                      Delivery Barangay
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={closeSheet}
                    className="h-8 w-8 items-center justify-center rounded-full bg-[#E5E5EA] active:opacity-75"
                  >
                    <Ionicons name="close" size={18} color="#636366" />
                  </Pressable>
                </View>

                {/* Search Field */}
                <View className="px-4 pb-3">
                  <View className="flex-row items-center gap-2 rounded-[12px] bg-[#E5E5EA]/80 px-3 py-2.5">
                    <Ionicons name="search" size={16} color="#8E8E93" />
                    <TextInput
                      value={search}
                      onChangeText={setSearch}
                      placeholder="Search barangay..."
                      placeholderTextColor="#8E8E93"
                      className="flex-1 font-poppins text-[14px] text-[#1C1C1E]"
                      returnKeyType="search"
                    />
                    {search.length > 0 && (
                      <Pressable
                        onPress={() => setSearch("")}
                        hitSlop={8}
                        className="active:opacity-70"
                      >
                        <Ionicons
                          name="close-circle"
                          size={16}
                          color="#8E8E93"
                        />
                      </Pressable>
                    )}
                  </View>
                </View>

                {/* Grouped Barangay List */}
                <FlatList
                  data={filteredBarangays}
                  keyExtractor={(item) => item.name}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{
                    paddingHorizontal: 16,
                    paddingBottom: Math.max(insets.bottom, 16) + 8,
                  }}
                  ListEmptyComponent={
                    <View className="items-center py-10">
                      <Text className="font-poppins-medium text-[13px] text-[#8E8E93]">
                        No barangay matching &ldquo;{search}&rdquo;
                      </Text>
                    </View>
                  }
                  renderItem={({ item, index }) => {
                    const active = item.name === selected.name;
                    const isFirst = index === 0;
                    const isLast = index === filteredBarangays.length - 1;

                    return (
                      <Pressable
                        onPress={() => {
                          Haptics.selectionAsync();
                          setSelected(item);
                          closeSheet();
                        }}
                        className={`flex-row items-center justify-between px-4 py-3.5 active:bg-[#E5E5EA]/60 ${
                          active ? "bg-[#16A34A]/[0.06]" : "bg-white"
                        } ${isFirst ? "rounded-t-[18px]" : ""} ${
                          isLast ? "rounded-b-[18px]" : ""
                        }`}
                        style={
                          isLast
                            ? undefined
                            : {
                                borderBottomWidth: 0.5,
                                borderBottomColor: "rgba(60, 60, 67, 0.12)",
                              }
                        }
                      >
                        <View className="flex-1 pr-3">
                          <Text
                            className={`text-[14px] ${
                              active
                                ? "font-poppins-semibold text-[#16A34A]"
                                : "font-poppins-medium text-[#1C1C1E]"
                            }`}
                          >
                            {item.name}
                          </Text>
                          <Text
                            className="font-poppins text-[12px] text-[#8E8E93]"
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            Est. {item.eta} min · San Jose
                          </Text>
                        </View>

                        <View className="flex-row items-center gap-2.5">
                          <Text
                            className="font-poppins-semibold text-[13px] text-[#1C1C1E]"
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            ₱{item.fee}
                          </Text>
                          {active && (
                            <Ionicons
                              name="checkmark-circle"
                              size={19}
                              color="#16A34A"
                            />
                          )}
                        </View>
                      </Pressable>
                    );
                  }}
                />
              </Animated.View>
            </View>
          </Modal>
        </>
      )}
    </View>
  );
}
