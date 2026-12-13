import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";
import type { Id } from "../../../convex/_generated/dataModel";

const STEPS = ["Placed", "Accepted", "On the way", "Delivered"];
const STEP_INDEX: Record<string, number> = {
  placed: 0,
  accepted: 1,
  buying: 1,
  on_the_way: 2,
  delivered: 3,
};
const HEADLINE: Record<string, string> = {
  placed: "Finding a rider for you",
  accepted: "A rider accepted your order",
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

  const step = order ? (STEP_INDEX[order.status] ?? 0) : 0;
  const cancelled = order?.status === "cancelled";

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
      <View
        className="flex-row items-center gap-2 bg-[#1d7e4f] px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center"
        >
          <Ionicons name="arrow-back" size={22} color="#E2E8F0" />
        </Pressable>
        <View>
          <Text className="text-lg font-poppins-bold text-slate-100">
            Order #{id?.slice(-4).toUpperCase()}
          </Text>
          <Text className="text-xs font-poppins text-[#8CE052]">
            Order Status & Tracking
          </Text>
        </View>
      </View>

      {!order ? (
        <Text className="p-6 text-center font-poppins text-slate-500">
          Loading...
        </Text>
      ) : (
        <ScrollView
          contentContainerClassName="gap-3 p-4"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        >
          {/* status */}
          <View className="gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-poppins-bold text-slate-900">
              {HEADLINE[order.status]}
            </Text>
            <Text className="text-xs font-poppins text-slate-500">
              From {order.storeName}
            </Text>
            {order.status === "placed" && (
              <View className="flex-row items-center gap-2 rounded-xl bg-green-50 p-3">
                <ActivityIndicator color="#1d7e4f" />
                <Text className="flex-1 text-xs font-poppins text-slate-600">
                  Searching for a nearby rider. This usually takes under a
                  minute.
                </Text>
              </View>
            )}
            {!cancelled && (
              <View className="flex-row justify-between">
                {STEPS.map((label, i) => {
                  const done = i <= step;
                  return (
                    <View key={label} className="flex-1 items-center gap-1">
                      <View
                        className={`h-5 w-5 items-center justify-center rounded-full ${done ? "bg-[#1d7e4f]" : "bg-slate-200"}`}
                      >
                        {done && (
                          <Ionicons name="checkmark" size={12} color="white" />
                        )}
                      </View>
                      <Text
                        className={`text-[10px] font-poppins ${done ? "text-slate-900" : "text-slate-400"}`}
                      >
                        {label}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* deliver to */}
          <View className="gap-1 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-poppins-bold text-slate-900">
              Deliver to
            </Text>
            <Text className="text-xs font-poppins text-slate-600">
              {order.barangay}, San Jose de Buenavista
            </Text>
            {!!order.notes && (
              <Text className="text-xs font-poppins text-slate-400">
                {order.notes}
              </Text>
            )}
          </View>

          {/* items */}
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-poppins-bold text-slate-900">
              Order Items • {order.storeName}
            </Text>
            {order.lines
              ? order.lines.map((l, i) => (
                  <View key={i} className="flex-row justify-between">
                    <Text className="text-xs font-poppins text-slate-600">
                      {l.qty}x {l.name}
                    </Text>
                    <Text className="text-xs font-poppins text-slate-600">
                      ₱{l.price * l.qty}
                    </Text>
                  </View>
                ))
              : order.items.map((it, i) => (
                  <Text key={i} className="text-xs font-poppins text-slate-600">
                    • {it}
                  </Text>
                ))}
            <View className="mt-1 gap-1 border-t border-slate-100 pt-2">
              <View className="flex-row justify-between">
                <Text className="text-xs font-poppins text-slate-600">
                  Delivery fee
                </Text>
                <Text className="text-xs font-poppins-semibold text-slate-900">
                  ₱{order.deliveryFee}
                </Text>
              </View>
              {order.total !== undefined && (
                <View className="flex-row justify-between">
                  <Text className="text-xs font-poppins-bold text-slate-900">
                    Estimated total (COD)
                  </Text>
                  <Text className="text-sm font-poppins-bold text-green-800">
                    ₱{order.total}
                  </Text>
                </View>
              )}
            </View>
            <Text className="text-[11px] font-poppins text-slate-400">
              Pay the food cost + fee in cash on delivery.
            </Text>
          </View>

          {order.status === "placed" && (
            <Pressable
              onPress={onCancel}
              className="items-center rounded-xl border border-red-300 bg-white py-3 active:opacity-80"
            >
              <Text className="font-poppins-semibold text-red-500">
                Cancel Order
              </Text>
            </Pressable>
          )}
        </ScrollView>
      )}
    </View>
  );
}
