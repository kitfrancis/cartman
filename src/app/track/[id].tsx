import FindingRider from "@/components/FindingRider";
import TrackMap from "@/components/TrackMap";
import { BARANGAYS } from "@/constants/barangay";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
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

const STEPS = ["Order Placed", "Buying", "In Transit", "Delivered"];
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
    <View className="flex-1 bg-slate-50">
      {/* header */}
      <View
        className="flex-row items-center bg-[#1d7e4f] px-2 pb-3"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center"
        >
          <Ionicons name="chevron-back" size={24} color="#E2E8F0" />
        </Pressable>
        <View className="flex-1 items-center pr-10">
          <Text className="text-lg font-poppins-bold text-slate-100">
            {placed ? "Processing Order" : `Order #${code}`}
          </Text>
          <Text className="text-xs font-poppins text-[#8CE052]">
            {placed
              ? "Connecting with driver..."
              : "Order Status & Live Tracking"}
          </Text>
        </View>
      </View>

      {!order ? (
        <Text className="p-6 text-center font-poppins text-slate-500">
          Loading...
        </Text>
      ) : placed ? (
        <FindingRider
          code={code}
          total={order.total ?? order.deliveryFee}
          barangay={order.barangay}
          onCancel={onCancel}
        />
      ) : (
        <ScrollView
          contentContainerClassName="gap-3 p-4"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        >
          {!cancelled && (
            <TrackMap
              destination={order.barangay}
              eta={eta}
              fee={order.deliveryFee}
              showRider={!!order.riderName && !delivered}
            />
          )}

          {/* status */}
          <View className="gap-4 rounded-2xl border border-slate-200 bg-white p-4">
            <View className="flex-row items-start gap-2">
              <Ionicons
                name={cancelled ? "close-circle" : "checkmark-circle"}
                size={20}
                color={cancelled ? "#EF4444" : "#1d7e4f"}
              />
              <View className="flex-1">
                <Text className="text-sm font-poppins-bold text-slate-900">
                  {HEADLINE[order.status]}
                </Text>
                <Text className="text-xs font-poppins text-slate-500">
                  {first
                    ? `${first} is handling your ${order.storeName} order`
                    : `From ${order.storeName}`}
                </Text>
              </View>
            </View>

            {!cancelled && (
              <View className="flex-row">
                {STEPS.map((label, i) => {
                  const done = delivered || i < step;
                  const current = !delivered && i === step;
                  return (
                    <View key={label} className="flex-1 items-center gap-1">
                      {i > 0 && (
                        <View
                          style={{
                            position: "absolute",
                            top: 9,
                            left: "-50%",
                            width: "100%",
                            height: 2,
                          }}
                          className={
                            delivered || i <= step
                              ? "bg-[#1d7e4f]"
                              : "bg-slate-200"
                          }
                        />
                      )}
                      <View
                        className={`h-5 w-5 items-center justify-center rounded-full border-2 ${
                          done
                            ? "border-[#1d7e4f] bg-[#1d7e4f]"
                            : current
                              ? "border-[#1d7e4f] bg-white"
                              : "border-slate-300 bg-white"
                        }`}
                      >
                        {done ? (
                          <Ionicons name="checkmark" size={12} color="white" />
                        ) : current ? (
                          <View className="h-2 w-2 rounded-full bg-[#1d7e4f]" />
                        ) : null}
                      </View>
                      <Text
                        className={`text-[10px] font-poppins ${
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

          {/* rider */}
          {!!order.riderName && (
            <View className="flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <View className="h-12 w-12 items-center justify-center rounded-full bg-green-100">
                <Text className="text-base font-poppins-bold text-green-800">
                  {order.riderName.charAt(0)}
                </Text>
              </View>
              <View className="flex-1 gap-1">
                <Text className="text-sm font-poppins-bold text-slate-900">
                  {order.riderName}
                </Text>
                {!!order.riderVehicle && (
                  <View className="self-start rounded-md bg-slate-100 px-2 py-0.5">
                    <Text className="text-[10px] font-poppins text-slate-600">
                      {order.riderVehicle}
                    </Text>
                  </View>
                )}
              </View>
              <Pressable
                onPress={() =>
                  order.riderPhone && Linking.openURL(`tel:${order.riderPhone}`)
                }
                className="h-10 w-10 items-center justify-center rounded-lg bg-[#1d7e4f] active:opacity-80"
              >
                <Ionicons name="call-outline" size={18} color="white" />
              </Pressable>
              <Pressable className="h-10 w-10 items-center justify-center rounded-lg bg-[#1d7e4f] active:opacity-80">
                <Ionicons name="chatbubble-outline" size={18} color="white" />
              </Pressable>
            </View>
          )}

          {/* destination */}
          <View className="gap-1 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-poppins-bold text-slate-900">
              Delivery Destination
            </Text>
            <View className="flex-row items-center gap-2">
              <Ionicons name="location-outline" size={16} color="#64748B" />
              <Text className="flex-1 text-xs font-poppins text-slate-600">
                {order.barangay}, San Jose de Buenavista
              </Text>
            </View>
            {!!order.notes && (
              <Text className="pl-6 text-xs font-poppins text-slate-400">
                {order.notes}
              </Text>
            )}
            <Text className="pt-1 text-[11px] font-poppins text-slate-400">
              Pay ₱{(order.total ?? order.deliveryFee).toFixed(2)} • Cash on
              Delivery
            </Text>
          </View>

          {/* actions */}
          {!cancelled && (
            <View className="flex-row gap-3">
              <Pressable
                onPress={() =>
                  Alert.alert(
                    "Coming soon",
                    "Live rider location needs the rider app.",
                  )
                }
                className="flex-1 items-center rounded-xl bg-[#1d7e4f] py-3 active:opacity-80"
              >
                <Text className="font-poppins-semibold text-white">
                  Track Live
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  Share.share({
                    message: `My Cartman order ${code} is being delivered to ${order.barangay}, San Jose de Buenavista.`,
                  })
                }
                className="flex-1 items-center rounded-xl border border-slate-300 bg-white py-3 active:opacity-80"
              >
                <Text className="font-poppins-semibold text-slate-800">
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
          className="absolute right-4 rounded-full bg-black/70 px-3 py-2"
          style={{ top: insets.top + 80 }}
        >
          <Text className="text-[10px] font-poppins-semibold text-white">
            DEV: next status
          </Text>
        </Pressable>
      )}
    </View>
  );
}
