import { BARANGAYS } from "@/constants/barangay";
import { useCart } from "@/store/cart";
import { useUser } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
  FlatList,
  Image,
  Modal,
  Pressable,
  Text,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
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

  // avatar + display name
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

  // barangay picker
  const [visible, setVisible] = useState(false);
  const selected = useCart((s) => s.barangay);
  const setSelected = useCart((s) => s.setBarangay);

  // 0 = closed, 1 = open
  const progress = useSharedValue(0);

  const openSheet = () => {
    setVisible(true);
    progress.value = withTiming(1, { duration: 300 });
  };

  const closeSheet = () => {
    progress.value = withTiming(0, { duration: 250 }, (finished) => {
      if (finished) runOnJS(setVisible)(false);
    });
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
      className={`w-full gap-3 bg-white px-4 pt-3 ${
        showBarangayPicker ? "pb-4" : "pb-2"
      }`}
    >
      {/* header row */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row gap-2 items-center">
          <Image
            source={require("@/assets/images/cartman.jpg")}
            className="w-10 h-10 rounded-full"
          />
          <View className="flex-row items-center gap-1.5">
            <Text className="text-lg text-slate-900 font-poppins-bold">
              Cartman
            </Text>
            <View className="h-1.5 w-1.5 rounded-full bg-[#0B875B]" />
            <Text
              numberOfLines={1}
              className="text-xs font-poppins-medium text-slate-500"
            >
              San Jose, Antique
            </Text>
          </View>
        </View>

        {isSignedIn ? (
          <View className="flex-row items-center gap-2">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Notifications"
              onPress={() => router.push("/notification")}
              className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:opacity-80"
            >
              <Ionicons
                name="notifications-outline"
                size={22}
                color="#334155"
              />
              {hasUnread && (
                <View className="absolute right-1 top-1 h-4 min-w-4 items-center justify-center rounded-full bg-[#0B875B] px-1">
                  <Text className="text-[9px] leading-[11px] font-poppins-semibold text-white">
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
                  className="h-10 w-10 rounded-full border-2 border-[#0F9D6B] bg-slate-300"
                />
              ) : (
                <View className="h-10 w-10 items-center justify-center rounded-full border-2 border-[#0F9D6B] bg-[#0F9D6B]">
                  <Text className="text-sm font-poppins-bold text-slate-100">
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
            className="flex-row items-center gap-1 px-4 py-2 rounded-lg active:opacity-80"
          >
            <Ionicons name="log-in-outline" size={22} color="#0B875B" />
            <Text className="text-sm font-poppins-semibold text-[#0B875B]">
              Login/Sign up
            </Text>
          </Pressable>
        )}
      </View>

      {showBarangayPicker && (
        <>
          {/* deliver to */}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Select delivery barangay"
            onPress={openSheet}
            className="flex-row items-center gap-3 rounded-xl border border-[#BCE8D3] bg-[#E8F7EF] px-3 py-2 active:opacity-80"
          >
            <View className="h-7 w-7 items-center justify-center rounded-full bg-[#0F9D6B]">
              <Ionicons name="location-sharp" size={16} color="#FFFFFF" />
            </View>

            <View className="flex-1">
              <Text
                numberOfLines={1}
                className="text-sm font-poppins-semibold text-slate-900"
              >
                {selected.name} • ₱{selected.fee} • {selected.eta}m
              </Text>
            </View>

            <Animated.View style={chevronStyle}>
              <Ionicons name="chevron-down" size={18} color="#0F9D6B" />
            </Animated.View>
          </Pressable>

          {/* barangay picker */}
          <Modal
            visible={visible}
            transparent
            animationType="none"
            statusBarTranslucent
            navigationBarTranslucent
            onRequestClose={closeSheet}
          >
            <View className="flex-1 justify-end">
              {/* backdrop (fades) */}
              <Animated.View
                style={backdropStyle}
                className="absolute inset-0 bg-black/60"
              >
                <Pressable className="flex-1" onPress={closeSheet} />
              </Animated.View>

              {/* sheet (slides) */}
              <Animated.View
                style={sheetStyle}
                className="max-h-[80%] rounded-t-3xl bg-white px-5 pt-5"
              >
                <View className="flex-row items-start justify-between mb-4">
                  <View>
                    <Text className="text-xs font-poppins-semibold text-green-800 uppercase">
                      San Jose de Buenavista
                    </Text>
                    <Text className="text-xl font-poppins-bold text-slate-900">
                      Select Delivery Barangay
                    </Text>
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                    onPress={closeSheet}
                    className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:opacity-80"
                  >
                    <Ionicons name="close" size={22} color="#334155" />
                  </Pressable>
                </View>

                <FlatList
                  data={BARANGAYS}
                  keyExtractor={(item) => item.name}
                  contentContainerClassName="gap-3"
                  contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
                  renderItem={({ item, index }) => {
                    const active = item.name === selected.name;
                    return (
                      <Animated.View
                        entering={FadeInDown.delay(150 + index * 60).duration(
                          300,
                        )}
                      >
                        <Pressable
                          onPress={() => {
                            setSelected(item);
                            closeSheet();
                          }}
                          className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 active:opacity-80 ${
                            active
                              ? "border-green-800 bg-green-50"
                              : "border-slate-200 bg-white"
                          }`}
                        >
                          <View className="flex-1 pr-3">
                            <Text className="text-sm font-poppins-semibold text-slate-900">
                              {item.name}, San Jose
                            </Text>
                            <Text className="text-xs font-poppins text-slate-500">
                              Estimated arrival: {item.eta} min
                            </Text>
                          </View>
                          <Text className="text-sm font-poppins-bold text-green-800">
                            ₱{item.fee} fee
                          </Text>
                        </Pressable>
                      </Animated.View>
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
