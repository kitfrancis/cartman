import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";

const STATUS: Record<
  string,
  { label: string; color: string; bg: string; step: number }
> = {
  placed: {
    label: "Finding rider",
    color: "#B45309",
    bg: "#FEF3C7",
    step: 0.1,
  },
  accepted: {
    label: "Rider accepted",
    color: "#1D4ED8",
    bg: "#DBEAFE",
    step: 0.3,
  },
  buying: {
    label: "Buying your order",
    color: "#6D28D9",
    bg: "#EDE9FE",
    step: 0.55,
  },
  on_the_way: {
    label: "On the Way",
    color: "#1E6F3D",
    bg: "#DCFCE7",
    step: 0.85,
  },
  delivered: { label: "Delivered", color: "#15803D", bg: "#DCFCE7", step: 1 },

  cancelled: { label: "Cancelled", color: "#B91C1C", bg: "#FEE2E2", step: 0 },
};

const FILTERS = [
  { key: "all", label: "All", match: (_s: string) => true },
  {
    key: "preparing",
    label: "Preparing",
    match: (s: string) => ["placed", "accepted", "buying"].includes(s),
  },
  {
    key: "on_the_way",
    label: "On the Way",
    match: (s: string) => s === "on_the_way",
  },
  {
    key: "delivered",
    label: "Delivered",
    match: (s: string) => s === "delivered",
  },
  {
    key: "cancelled",
    label: "Cancelled",
    match: (s: string) => s === "cancelled",
  },
];

const ACTIVE = ["placed", "accepted", "buying", "on_the_way"];

export default function Orders() {
  const router = useRouter();
  const data = useQuery(api.order.listMine);
  const orders = useMemo(() => data ?? [], [data]);
  const cancel = useMutation(api.order.cancel);
  const tabPadding = useTabBarPadding();
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");

  const counts = useMemo(
    () =>
      Object.fromEntries(
        FILTERS.map((f) => [
          f.key,
          orders.filter((o) => f.match(o.status)).length,
        ]),
      ),
    [orders],
  );

  const visible = useMemo(() => {
    const f = FILTERS.find((x) => x.key === filter) ?? FILTERS[0];
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        f.match(o.status) &&
        (!q ||
          o.storeName.toLowerCase().includes(q) ||
          o.items.some((i) => i.toLowerCase().includes(q)) ||
          o._id.toLowerCase().includes(q)),
    );
  }, [orders, filter, query]);

  const [cancelId, setCancelId] = useState<
    (typeof orders)[number]["_id"] | null
  >(null);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const cancelOrder = orders.find((o) => o._id === cancelId);

  const closeCancel = () => {
    if (cancelling) return;
    setCancelId(null);
    setCancelError("");
  };

  const handleCancel = async () => {
    if (!cancelId) return;
    setCancelling(true);
    setCancelError("");
    try {
      await cancel({ id: cancelId });
      setCancelId(null);
    } catch {
      setCancelError("A rider may have already accepted this order.");
    } finally {
      setCancelling(false);
    }
  };

  return (
    <View className="flex-1 bg-slate-50">
      <StatusBar style="dark" />

      {/* fixed header */}
      <View
        className="gap-3 border-b border-slate-200 bg-white px-4 pb-3"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center justify-between">
          <Text className="font-poppins-bold text-2xl text-slate-900">
            My Orders
          </Text>
          <Text className="font-poppins-medium text-xs text-slate-500">
            {orders.length} {orders.length === 1 ? "order" : "orders"}
          </Text>
        </View>

        <View className="flex-row items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-3">
          <Ionicons name="search-outline" size={18} color="#94A3B8" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search store, item, or order ID..."
            placeholderTextColor="#94A3B8"
            className="flex-1 py-3 font-poppins text-sm text-slate-900"
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-4 grow-0"
          contentContainerClassName="px-4 gap-2"
        >
          {FILTERS.map((f) => {
            const on = filter === f.key;
            return (
              <Pressable
                key={f.key}
                onPress={() => setFilter(f.key)}
                className={`flex-row items-center gap-1.5 rounded-full border px-4 py-2 active:opacity-80 ${
                  on
                    ? "border-[#1E6F3D] bg-[#1E6F3D]"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Text
                  className={`font-poppins-semibold text-xs ${
                    on ? "text-white" : "text-slate-700"
                  }`}
                >
                  {f.label}
                </Text>
                {f.key !== "all" && counts[f.key] > 0 && (
                  <View
                    className={`rounded-full px-1.5 ${
                      on ? "bg-white/25" : "bg-slate-100"
                    }`}
                  >
                    <Text
                      className={`font-poppins-semibold text-[10px] ${
                        on ? "text-white" : "text-slate-600"
                      }`}
                    >
                      {counts[f.key]}
                    </Text>
                  </View>
                )}
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(o) => o._id}
        contentContainerClassName="gap-3 px-4 pt-3"
        contentContainerStyle={{ paddingBottom: tabPadding }}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <Pressable
            onPress={() => router.push("/new-order")}
            className="items-center rounded-xl bg-[#1E6F3D] py-3 active:opacity-80"
          >
            <Text className="font-poppins-bold text-white">+ New Order</Text>
          </Pressable>
        }
        ListEmptyComponent={
          data === undefined ? (
            <ActivityIndicator
              color="#1E6F3D"
              style={{ paddingVertical: 64 }}
            />
          ) : (
            <Text className="py-16 text-center font-poppins text-sm text-slate-500">
              {orders.length === 0 ? "No orders yet" : "No matching orders"}
            </Text>
          )
        }
        renderItem={({ item }) => {
          const s = STATUS[item.status];
          const isActive = ACTIVE.includes(item.status);
          const showRider =
            !!item.riderName &&
            ["accepted", "buying", "on_the_way"].includes(item.status);

          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/track/[id]",
                  params: { id: item._id },
                })
              }
              className="gap-3 rounded-3xl border border-slate-200 bg-white p-4 active:opacity-90"
            >
              {/* header */}
              <View className="flex-row items-center justify-between border-b border-slate-100 pb-3">
                <Text
                  numberOfLines={1}
                  className="mr-2 flex-1 font-poppins-bold text-sm text-slate-900"
                >
                  {item.storeName}
                </Text>
                <View
                  className="rounded-full px-2.5 py-1"
                  style={{ backgroundColor: s.bg }}
                >
                  <Text
                    className="font-poppins-semibold text-[11px]"
                    style={{ color: s.color }}
                  >
                    {s.label}
                  </Text>
                </View>
              </View>

              {/* items */}
              <View className="gap-2.5">
                {item.lines
                  ? item.lines.map((l, i) => (
                      <View
                        key={i}
                        className="flex-row items-start justify-between gap-3"
                      >
                        <View className="flex-1">
                          <Text className="font-poppins-bold text-sm text-slate-900">
                            {l.name}
                          </Text>
                          <Text className="font-poppins text-xs text-slate-500">
                            ₱{l.price.toFixed(2)} / {l.unit}
                          </Text>
                        </View>
                        <Text className="font-poppins-semibold text-xs text-slate-500">
                          x{l.qty}
                        </Text>
                      </View>
                    ))
                  : item.items.map((it, i) => (
                      <Text
                        key={i}
                        className="font-poppins-medium text-sm text-slate-800"
                      >
                        • {it}
                      </Text>
                    ))}
                {!!item.notes && (
                  <Text className="font-poppins text-xs text-slate-400">
                    Note: {item.notes}
                  </Text>
                )}
              </View>

              {/* rider progress */}
              {showRider && (
                <View className="gap-2 rounded-2xl border border-green-200 bg-green-50 p-3">
                  <Text className="font-poppins-semibold text-xs text-slate-900">
                    🛵 Rider {item.riderName} • {s.label}
                  </Text>
                  <View className="h-1.5 overflow-hidden rounded-full bg-white">
                    <View
                      className="h-full rounded-full bg-[#1E6F3D]"
                      style={{ width: `${s.step * 100}%` }}
                    />
                  </View>
                </View>
              )}

              {/* footer */}
              <View className="flex-row items-end justify-between">
                <View>
                  <Text className="font-poppins text-xs text-slate-500">
                    {item.paymentMethod === "cod" || !item.paymentMethod
                      ? "Cash on Delivery"
                      : item.paymentMethod}
                  </Text>
                  <Text className="font-poppins text-xs text-slate-400">
                    {item.barangay}
                  </Text>
                </View>
                <View className="items-end">
                  <Text className="font-poppins text-xs text-slate-500">
                    {item.items.length}{" "}
                    {item.items.length === 1 ? "item" : "items"}
                    {" • "}₱{item.deliveryFee} fee
                  </Text>
                  {item.total != null && (
                    <Text className="font-poppins-bold text-lg text-slate-900">
                      ₱{item.total.toFixed(2)}
                    </Text>
                  )}
                </View>
              </View>

              {/* actions */}
              <View className="flex-row items-center justify-end gap-2">
                {item.status === "placed" && (
                  <Pressable
                    onPress={() => setCancelId(item._id)}
                    className="mr-auto active:opacity-80"
                  >
                    <Text className="font-poppins-semibold text-xs text-red-500">
                      Cancel order
                    </Text>
                  </Pressable>
                )}
                {showRider && !!item.riderPhone && (
                  <Pressable
                    onPress={() => Linking.openURL(`tel:${item.riderPhone}`)}
                    className="rounded-xl bg-slate-100 px-4 py-2.5 active:opacity-80"
                  >
                    <Text className="font-poppins-semibold text-sm text-slate-800">
                      Call Rider
                    </Text>
                  </Pressable>
                )}
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/track/[id]",
                      params: { id: item._id },
                    })
                  }
                  className="rounded-xl bg-[#1E6F3D] px-4 py-2.5 active:opacity-80"
                >
                  <Text className="font-poppins-semibold text-sm text-white">
                    {isActive ? "Track Live" : "View Details"}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          );
        }}
      />

      <Modal
        visible={!!cancelId}
        transparent
        animationType="fade"
        onRequestClose={closeCancel}
      >
        <View className="flex-1 items-center justify-center bg-black/50 px-6">
          <Pressable className="absolute inset-0" onPress={closeCancel} />
          <View className="w-full gap-4 rounded-3xl bg-white p-6">
            <View className="items-center gap-3">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-red-50">
                <Ionicons
                  name="close-circle-outline"
                  size={30}
                  color="#DC2626"
                />
              </View>
              <Text className="font-poppins-bold text-lg text-slate-900">
                Cancel this order?
              </Text>
              <Text className="text-center font-poppins text-sm text-slate-500">
                {cancelOrder
                  ? `Your order from ${cancelOrder.storeName} will be cancelled. This can't be undone.`
                  : "This can't be undone."}
              </Text>
              {!!cancelError && (
                <Text className="text-center font-poppins text-xs text-red-600">
                  {cancelError}
                </Text>
              )}
            </View>

            <View className="flex-row gap-3">
              <Pressable
                onPress={closeCancel}
                disabled={cancelling}
                className="flex-1 items-center rounded-xl bg-slate-100 py-3 active:opacity-80"
              >
                <Text className="font-poppins-semibold text-sm text-slate-800">
                  Keep order
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCancel}
                disabled={cancelling}
                className="flex-1 items-center rounded-xl bg-red-600 py-3 active:opacity-80"
              >
                {cancelling ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="font-poppins-semibold text-sm text-white">
                    Yes, cancel
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}
