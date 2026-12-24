import FindingRider from "@/components/FindingRider";
import TrackMap from "@/components/TrackMap";
import { BARANGAYS } from "@/constants/barangay";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  Alert,
  Linking,
  Pressable,
  ScrollView,
  Share,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

const STEPS = ["Placed", "Buying", "In Transit", "Delivered"];
const STEP_INDEX: Record<string, number> = {
  placed: 0,
  accepted: 1,
  buying: 1,
  on_the_way: 2,
  delivered: 3,
};
const HEADLINE: Record<string, string> = {
  accepted: "Rider accepted your order",
  buying: "Your rider is buying your items",
  on_the_way: "Rider is on the way to you!",
  delivered: "Order delivered",
  cancelled: "Order cancelled",
};

export default function Track() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const order = useQuery(
    api.order.getById,
    id ? { id: id as Id<"orders"> } : "skip",
  );
  const cancel = useMutation(api.order.cancel);
  const advance = useMutation(api.order.devAdvance);

  const code = `CTM-${(id ?? "").slice(-4).toUpperCase()}`;
  const placed = order?.status === "placed";
  const delivered = order?.status === "delivered";
  const cancelled = order?.status === "cancelled";
  const step = order ? (STEP_INDEX[order.status] ?? 0) : 0;
  const eta = BARANGAYS.find((b) => b.name === order?.barangay)?.eta;
  const first = order?.riderName?.split(" ")[0];

  const onCancel = () =>
    Alert.alert("Cancel order?", "This can't be undone.", [
      { text: "Keep order", style: "cancel" },
      {
        text: "Cancel order",
        style: "destructive",
        onPress: () => order && cancel({ id: order._id }),
      },
    ]);

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />

      {/* iOS Navigation Bar */}
      <View
        className="flex-row items-center justify-between border-b border-black/[0.06] bg-white/95 px-4 pb-3"
        style={{ paddingTop: insets.top + 10 }}
      >
        <Pressable
          accessibilityLabel="Back"
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7] active:opacity-80"
        >
          <Ionicons name="chevron-back" size={22} color="#1C1C1E" />
        </Pressable>
        <View className="flex-1 items-center">
          <Text className="font-poppins-bold text-[16px] text-slate-900">
            {placed ? "Processing Order" : `Order #${code}`}
          </Text>
          <Text className="font-poppins-medium text-[11px] text-[#16A34A]">
            {placed
              ? "Connecting with rider..."
              : cancelled
                ? "Cancelled"
                : delivered
                  ? "Completed"
                  : "Live Tracking"}
          </Text>
        </View>
        <View className="h-10 w-10" />
      </View>

      {!order ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#16A34A" />
        </View>
      ) : placed ? (
        <FindingRider
          code={code}
          total={order.total ?? order.deliveryFee}
          barangay={order.barangay}
          onCancel={onCancel}
        />
      ) : (
        <ScrollView
          contentContainerClassName="gap-3.5 p-4"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
          showsVerticalScrollIndicator={false}
        >
          {!cancelled && (
            <View className="overflow-hidden rounded-[22px] border border-black/[0.05]">
              <TrackMap
                destination={order.barangay}
                eta={eta}
                fee={order.deliveryFee}
                showRider={!!order.riderName && !delivered}
              />
            </View>
          )}

          {/* Status & Progress Card */}
          <View
            className="gap-4 rounded-[22px] border border-black/[0.05] bg-white p-4"
            style={{
              shadowColor: "#000",
              shadowOpacity: 0.04,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 2 },
              elevation: 2,
            }}
          >
            <View className="flex-row items-start gap-3">
              <View
                className={`h-10 w-10 items-center justify-center rounded-full ${
                  cancelled ? "bg-[#FF3B30]/10" : "bg-[#16A34A]/10"
                }`}
              >
                <Ionicons
                  name={cancelled ? "close-circle" : "checkmark-circle"}
                  size={22}
                  color={cancelled ? "#FF3B30" : "#16A34A"}
                />
              </View>
              <View className="flex-1">
                <Text className="font-poppins-bold text-[15px] text-slate-900">
                  {HEADLINE[order.status]}
                </Text>
                <Text className="mt-0.5 font-poppins text-xs text-slate-500">
                  {first
                    ? `${first} is handling your ${order.storeName} order`
                    : `From ${order.storeName}`}
                </Text>
              </View>
            </View>

            {!cancelled && (
              <View className="flex-row pt-1">
                {STEPS.map((label, i) => {
                  const done = delivered || i < step;
                  const current = !delivered && i === step;
                  return (
                    <View key={label} className="flex-1 items-center gap-1.5">
                      {i > 0 && (
                        <View
                          style={{
                            position: "absolute",
                            top: 10,
                            left: "-50%",
                            width: "100%",
                            height: 2,
                          }}
                          className={
                            delivered || i <= step
                              ? "bg-[#16A34A]"
                              : "bg-[#E5E5EA]"
                          }
                        />
                      )}
                      <View
                        className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
                          done
                            ? "border-[#16A34A] bg-[#16A34A]"
                            : current
                              ? "border-[#16A34A] bg-white"
                              : "border-[#D1D1D6] bg-white"
                        }`}
                      >
                        {done ? (
                          <Ionicons name="checkmark" size={12} color="white" />
                        ) : current ? (
                          <View className="h-2 w-2 rounded-full bg-[#16A34A]" />
                        ) : null}
                      </View>
                      <Text
                        className={`font-poppins-medium text-[10px] ${
                          done || current ? "text-slate-900" : "text-slate-400"
                        }`}
                      >
                        {label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Rider Card */}
          {!!order.riderName && (
            <View
              className="flex-row items-center gap-3 rounded-[22px] border border-black/[0.05] bg-white p-4"
              style={{
                shadowColor: "#000",
                shadowOpacity: 0.04,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              }}
            >
              <View className="h-12 w-12 items-center justify-center rounded-full bg-[#16A34A]/15">
                <Text className="font-poppins-bold text-base text-[#16A34A]">
                  {order.riderName.charAt(0)}
                </Text>
              </View>
              <View className="flex-1 gap-1">
                <Text className="font-poppins-bold text-[15px] text-slate-900">
                  {order.riderName}
                </Text>
                {!!order.riderVehicle && (
                  <View className="self-start rounded-md bg-[#F2F2F7] px-2 py-0.5">
                    <Text className="font-poppins-medium text-[11px] text-slate-600">
                      {order.riderVehicle}
                    </Text>
                  </View>
                )}
              </View>
              <Pressable
                accessibilityLabel="Call rider"
                onPress={() =>
                  order.riderPhone && Linking.openURL(`tel:${order.riderPhone}`)
                }
                className="h-10 w-10 items-center justify-center rounded-full bg-[#16A34A] active:opacity-80"
              >
                <Ionicons name="call" size={17} color="white" />
              </Pressable>
              <Pressable
                accessibilityLabel="Message rider"
                className="h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7] active:opacity-80"
              >
                <Ionicons name="chatbubble-outline" size={17} color="#1C1C1E" />
              </Pressable>
            </View>
          )}

          {/* Delivery Destination Card */}
          <View
            className="gap-2 rounded-[22px] border border-black/[0.05] bg-white p-4"
            style={{
              shadowColor: "#000",
              shadowOpacity: 0.04,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 2 },
              elevation: 2,
            }}
          >
            <Text className="font-poppins-semibold text-[11px] tracking-wider text-slate-400">
              DELIVERY DESTINATION
            </Text>
            <View className="flex-row items-center gap-2.5">
              <View className="h-8 w-8 items-center justify-center rounded-full bg-[#F2F2F7]">
                <Ionicons name="location" size={16} color="#16A34A" />
              </View>
              <Text className="flex-1 font-poppins-semibold text-[14px] text-slate-900">
                {order.barangay}, San Jose de Buenavista
              </Text>
            </View>
            {!!order.notes && (
              <Text className="rounded-[10px] bg-[#F2F2F7] px-3 py-2 font-poppins text-xs text-slate-500">
                Note: {order.notes}
              </Text>
            )}
            <View className="mt-1 flex-row items-center justify-between border-t border-black/[0.06] pt-2.5">
              <Text className="font-poppins text-xs text-slate-500">
                Cash on Delivery
              </Text>
              <Text
                className="font-poppins-bold text-[15px] text-slate-900"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                ₱{(order.total ?? order.deliveryFee).toFixed(2)}
              </Text>
            </View>
          </View>

          {/* Actions */}
          {!cancelled && (
            <View className="flex-row gap-2.5 pt-1">
              <Pressable
                onPress={() =>
                  Alert.alert(
                    "Coming soon",
                    "Live rider location needs the rider app.",
                  )
                }
                className="flex-1 items-center rounded-[14px] bg-[#16A34A] py-3.5 active:opacity-85"
              >
                <Text className="font-poppins-semibold text-[14px] text-white">
                  Track Live
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  Share.share({
                    message: `My Cartman order ${code} is being delivered to ${order.barangay}, San Jose de Buenavista.`,
                  })
                }
                className="flex-1 items-center rounded-[14px] bg-white py-3.5 active:opacity-85"
                style={{
                  shadowColor: "#000",
                  shadowOpacity: 0.04,
                  shadowRadius: 8,
                  shadowOffset: { width: 0, height: 2 },
                  elevation: 1,
                }}
              >
                <Text className="font-poppins-semibold text-[14px] text-slate-900">
                  Share Location
                </Text>
              </Pressable>
            </View>
          )}
        </ScrollView>
      )}

      {/* DEV ONLY: preview every status. Remove before release. */}
      {__DEV__ && order && !delivered && !cancelled && (
        <Pressable
          onPress={() => advance({ id: order._id })}
          className="absolute right-4 rounded-full bg-black/75 px-3.5 py-2 active:opacity-80"
          style={{ top: insets.top + 68 }}
        >
          <Text className="font-poppins-semibold text-[11px] text-white">
            DEV: next status
          </Text>
        </Pressable>
      )}
    </View>
  );
}
