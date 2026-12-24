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
    color: "#C26A00",
    bg: "rgba(255, 149, 0, 0.14)",
    step: 0.12,
  },
  accepted: {
    label: "Rider accepted",
    color: "#007AFF",
    bg: "rgba(0, 122, 255, 0.12)",
    step: 0.35,
  },
  buying: {
    label: "Buying order",
    color: "#5856D6",
    bg: "rgba(88, 86, 214, 0.12)",
    step: 0.6,
  },
  on_the_way: {
    label: "On the Way",
    color: "#16A34A",
    bg: "rgba(22, 163, 74, 0.12)",
    step: 0.85,
  },
  delivered: {
    label: "Delivered",
    color: "#16A34A",
    bg: "rgba(22, 163, 74, 0.12)",
    step: 1,
  },
  cancelled: {
    label: "Cancelled",
    color: "#FF3B30",
    bg: "rgba(255, 59, 48, 0.12)",
    step: 0,
  },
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

const STATUS_ICON: Record<string, keyof typeof Ionicons.glyphMap> = {
  placed: "search-outline",
  accepted: "checkmark-circle-outline",
  buying: "bag-handle-outline",
  on_the_way: "bicycle-outline",
  delivered: "checkmark-done-outline",
  cancelled: "close-circle-outline",
};

const MAX_LINES = 3;
const shortId = (id: string) => `#${id.slice(-6).toUpperCase()}`;

const fmtWhen = (ts: number) => {
  const d = new Date(ts);
  const now = new Date();
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  const time = d.toLocaleTimeString("en-PH", {
    hour: "numeric",
    minute: "2-digit",
  });
  if (d.toDateString() === now.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === yesterday.toDateString())
    return `Yesterday, ${time}`;
  return `${d.toLocaleDateString("en-PH", { month: "short", day: "numeric" })}, ${time}`;
};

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
    return orders
      .filter(
        (o) =>
          f.match(o.status) &&
          (!q ||
            o.storeName.toLowerCase().includes(q) ||
            o.items.some((i) => i.toLowerCase().includes(q)) ||
            o._id.toLowerCase().includes(q)),
      )
      .sort((a, b) => {
        const aa = ACTIVE.includes(a.status) ? 0 : 1;
        const bb = ACTIVE.includes(b.status) ? 0 : 1;
        return aa - bb || b._creationTime - a._creationTime;
      });
  }, [orders, filter, query]);

  const activeCount = orders.filter((o) => ACTIVE.includes(o.status)).length;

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
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />

      {/* iOS Navigation Header */}
      <View
        className="gap-3 border-b border-black/[0.06] bg-white/95 px-4 pb-3"
        style={{ paddingTop: insets.top + 10 }}
      >
        <View className="flex-row items-baseline justify-between">
          <Text className="font-poppins-bold text-[28px] tracking-tight text-slate-900">
            My Orders
          </Text>
          <Text
            className="font-poppins-medium text-xs text-slate-500"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {activeCount > 0
              ? `${activeCount} active • ${orders.length} total`
              : `${orders.length} ${orders.length === 1 ? "order" : "orders"}`}
          </Text>
        </View>

        {/* iOS Search Field */}
        <View className="flex-row items-center gap-2 rounded-[12px] bg-[#E5E5EA]/75 px-3">
          <Ionicons name="search" size={17} color="#8E8E93" />
          <TextInput
            value={query}
            onChangeText={setQuery}
            placeholder="Search store, item, or order ID"
            placeholderTextColor="#8E8E93"
            returnKeyType="search"
            autoCorrect={false}
            className="flex-1 py-2.5 font-poppins text-[15px] text-slate-900"
          />
          {query.length > 0 && (
            <Pressable
              hitSlop={12}
              accessibilityLabel="Clear search"
              onPress={() => setQuery("")}
            >
              <Ionicons name="close-circle" size={18} color="#8E8E93" />
            </Pressable>
          )}
        </View>

        {/* Filter Chips */}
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
                className={`flex-row items-center gap-1.5 rounded-full px-3.5 py-2 active:opacity-80 ${
                  on ? "bg-[#16A34A]" : "bg-[#F2F2F7]"
                }`}
              >
                <Text
                  className={`font-poppins-semibold text-[13px] ${
                    on ? "text-white" : "text-slate-700"
                  }`}
                >
                  {f.label}
                </Text>
                {f.key !== "all" && counts[f.key] > 0 && (
                  <View
                    className={`rounded-full px-1.5 py-0.5 ${
                      on ? "bg-white/25" : "bg-black/[0.06]"
                    }`}
                  >
                    <Text
                      className={`font-poppins-semibold text-[10px] ${
                        on ? "text-white" : "text-slate-600"
                      }`}
                      style={{ fontVariant: ["tabular-nums"] }}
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
        contentContainerClassName="gap-3 px-4 pt-3.5"
        contentContainerStyle={{ paddingBottom: tabPadding + 84 }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        ListEmptyComponent={
          data === undefined ? (
            <ActivityIndicator
              color="#16A34A"
              style={{ paddingVertical: 64 }}
            />
          ) : (
            <View className="items-center gap-3 py-16">
              <View className="h-16 w-16 items-center justify-center rounded-full bg-white">
                <Ionicons
                  name={
                    orders.length === 0
                      ? "bag-handle-outline"
                      : "search-outline"
                  }
                  size={28}
                  color="#8E8E93"
                />
              </View>
              <Text className="font-poppins-bold text-[17px] text-slate-900">
                {orders.length === 0 ? "No orders yet" : "No matching orders"}
              </Text>
              <Text className="px-8 text-center font-poppins text-[14px] leading-5 text-slate-500">
                {orders.length === 0
                  ? "Ask a rider to buy and deliver anything from the market or store."
                  : "Try a different search term or filter."}
              </Text>
              <Pressable
                onPress={() => {
                  if (orders.length === 0) {
                    router.push("/new-order");
                  } else {
                    setQuery("");
                    setFilter("all");
                  }
                }}
                className="mt-1 rounded-[14px] bg-[#16A34A] px-6 py-3.5 active:opacity-80"
              >
                <Text className="font-poppins-semibold text-[14px] text-white">
                  {orders.length === 0
                    ? "Place Your First Order"
                    : "Clear Filters"}
                </Text>
              </Pressable>
            </View>
          )
        }
        renderItem={({ item }) => {
          const s = STATUS[item.status] ?? STATUS.placed;
          const isActive = ACTIVE.includes(item.status);
          const showRider =
            !!item.riderName &&
            ["accepted", "buying", "on_the_way"].includes(item.status);
          const allLines = item.lines ?? item.items;
          const hiddenCount = allLines.length - MAX_LINES;

          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/track/[id]",
                  params: { id: item._id },
                })
              }
              className="gap-3.5 rounded-[22px] border border-black/[0.05] bg-white p-4 active:opacity-95"
              style={{
                shadowColor: "#000",
                shadowOpacity: 0.04,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 2 },
                elevation: 2,
              }}
            >
              {/* Card Header */}
              <View className="flex-row items-start justify-between gap-2 border-b border-black/[0.06] pb-3">
                <View className="flex-1">
                  <Text
                    numberOfLines={1}
                    className="font-poppins-bold text-[16px] text-slate-900"
                  >
                    {item.storeName}
                  </Text>
                  <Text
                    className="mt-0.5 font-poppins text-xs text-slate-400"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {shortId(item._id)} • {fmtWhen(item._creationTime)}
                  </Text>
                </View>
                <View
                  className="flex-row items-center gap-1 rounded-full px-2.5 py-1"
                  style={{ backgroundColor: s.bg }}
                >
                  <Ionicons
                    name={STATUS_ICON[item.status]}
                    size={12}
                    color={s.color}
                  />
                  <Text
                    className="font-poppins-semibold text-[11px]"
                    style={{ color: s.color }}
                  >
                    {s.label}
                  </Text>
                </View>
              </View>

              {/* Line Items */}
              <View className="gap-2">
                {item.lines
                  ? item.lines.slice(0, MAX_LINES).map((l, i) => (
                      <View
                        key={i}
                        className="flex-row items-start justify-between gap-3"
                      >
                        <View className="flex-1">
                          <Text className="font-poppins-semibold text-[14px] text-slate-900">
                            {l.name}
                          </Text>
                          <Text
                            className="font-poppins text-xs text-slate-500"
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            ₱{l.price.toFixed(2)} / {l.unit}
                          </Text>
                        </View>
                        <View className="rounded-md bg-[#F2F2F7] px-2 py-0.5">
                          <Text
                            className="font-poppins-semibold text-xs text-slate-600"
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            ×{l.qty}
                          </Text>
                        </View>
                      </View>
                    ))
                  : item.items.slice(0, MAX_LINES).map((it, i) => (
                      <View key={i} className="flex-row items-center gap-2">
                        <View className="h-1.5 w-1.5 rounded-full bg-slate-300" />
                        <Text className="flex-1 font-poppins-medium text-[14px] text-slate-800">
                          {it}
                        </Text>
                      </View>
                    ))}
                {hiddenCount > 0 && (
                  <Text className="font-poppins-semibold text-xs text-[#16A34A]">
                    +{hiddenCount} more {hiddenCount === 1 ? "item" : "items"}
                  </Text>
                )}
                {!!item.notes && (
                  <Text className="rounded-[10px] bg-[#F2F2F7] px-2.5 py-1.5 font-poppins text-xs text-slate-500">
                    Note: {item.notes}
                  </Text>
                )}
              </View>

              {/* Active Rider Progress */}
              {isActive && (
                <View className="gap-2 rounded-[14px] bg-[#16A34A]/[0.07] p-3">
                  <Text className="font-poppins-semibold text-xs text-[#14532D]">
                    {showRider
                      ? `🛵 Rider ${item.riderName} • ${s.label}`
                      : "Looking for a rider nearby..."}
                  </Text>
                  <View className="h-1.5 overflow-hidden rounded-full bg-black/[0.08]">
                    <View
                      className="h-full rounded-full bg-[#16A34A]"
                      style={{ width: `${s.step * 100}%` }}
                    />
                  </View>
                </View>
              )}

              {/* Footer Totals */}
              <View className="flex-row items-end justify-between border-t border-black/[0.05] pt-3">
                <View>
                  <Text className="font-poppins-medium text-xs text-slate-600">
                    {item.paymentMethod === "cod" || !item.paymentMethod
                      ? "Cash on Delivery"
                      : item.paymentMethod}
                  </Text>
                  <Text className="font-poppins text-xs text-slate-400">
                    {item.barangay}
                  </Text>
                </View>
                <View className="items-end">
                  <Text
                    className="font-poppins text-xs text-slate-500"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {item.items.length}{" "}
                    {item.items.length === 1 ? "item" : "items"}
                    {" • "}₱{item.deliveryFee} fee
                  </Text>
                  {item.total != null && (
                    <Text
                      className="font-poppins-bold text-[18px] text-slate-900"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      ₱{item.total.toFixed(2)}
                    </Text>
                  )}
                </View>
              </View>

              {/* Action Row */}
              <View className="flex-row items-center gap-2">
                {item.status === "placed" && (
                  <Pressable
                    onPress={() => setCancelId(item._id)}
                    className="rounded-[12px] bg-[#FF3B30]/10 px-4 py-3 active:opacity-80"
                  >
                    <Text className="font-poppins-semibold text-[13px] text-[#FF3B30]">
                      Cancel
                    </Text>
                  </Pressable>
                )}
                {showRider && !!item.riderPhone && (
                  <Pressable
                    accessibilityLabel="Call rider"
                    onPress={() => Linking.openURL(`tel:${item.riderPhone}`)}
                    className="h-11 w-11 items-center justify-center rounded-[12px] bg-[#F2F2F7] active:opacity-80"
                  >
                    <Ionicons name="call" size={18} color="#16A34A" />
                  </Pressable>
                )}
                <Pressable
                  onPress={() =>
                    router.push({
                      pathname: "/track/[id]",
                      params: { id: item._id },
                    })
                  }
                  className={`flex-1 items-center rounded-[12px] py-3 active:opacity-80 ${
                    isActive ? "bg-[#16A34A]" : "bg-[#F2F2F7]"
                  }`}
                >
                  <Text
                    className={`font-poppins-semibold text-[14px] ${
                      isActive ? "text-white" : "text-slate-900"
                    }`}
                  >
                    {isActive ? "Track Live" : "View Details"}
                  </Text>
                </Pressable>
              </View>
            </Pressable>
          );
        }}
      />

      {/* Floating New Order Pill */}
      <Pressable
        onPress={() => router.push("/new-order")}
        accessibilityLabel="New order"
        className="absolute right-4 flex-row items-center gap-1.5 rounded-full bg-[#16A34A] px-5 py-3.5 active:opacity-90"
        style={{
          bottom: tabPadding + 10,
          elevation: 8,
          shadowColor: "#16A34A",
          shadowOpacity: 0.32,
          shadowRadius: 12,
          shadowOffset: { width: 0, height: 6 },
        }}
      >
        <Ionicons name="add" size={20} color="#fff" />
        <Text className="font-poppins-semibold text-[15px] text-white">
          New Order
        </Text>
      </Pressable>

      {/* iOS Cancel Confirmation Sheet */}
      <Modal
        visible={!!cancelId}
        transparent
        animationType="fade"
        onRequestClose={closeCancel}
      >
        <View className="flex-1 items-center justify-center bg-black/45 px-6">
          <Pressable className="absolute inset-0" onPress={closeCancel} />
          <View
            className="w-full max-w-sm gap-4 rounded-[24px] bg-white p-6"
            style={{
              shadowColor: "#000",
              shadowOpacity: 0.16,
              shadowRadius: 24,
              shadowOffset: { width: 0, height: 10 },
              elevation: 12,
            }}
          >
            <View className="items-center gap-2.5">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-[#FF3B30]/10">
                <Ionicons name="close-circle" size={30} color="#FF3B30" />
              </View>
              <Text className="font-poppins-bold text-[18px] text-slate-900">
                Cancel this order?
              </Text>
              <Text className="text-center font-poppins text-[14px] leading-5 text-slate-500">
                {cancelOrder
                  ? `Your order from ${cancelOrder.storeName} will be cancelled. This can't be undone.`
                  : "This can't be undone."}
              </Text>
              {!!cancelError && (
                <Text className="text-center font-poppins-medium text-xs text-[#FF3B30]">
                  {cancelError}
                </Text>
              )}
            </View>

            <View className="flex-row gap-2.5 pt-1">
              <Pressable
                onPress={closeCancel}
                disabled={cancelling}
                className="flex-1 items-center rounded-[14px] bg-[#F2F2F7] py-3.5 active:opacity-80"
              >
                <Text className="font-poppins-semibold text-[14px] text-slate-800">
                  Keep Order
                </Text>
              </Pressable>
              <Pressable
                onPress={handleCancel}
                disabled={cancelling}
                className="flex-1 items-center rounded-[14px] bg-[#FF3B30] py-3.5 active:opacity-80"
              >
                {cancelling ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="font-poppins-semibold text-[14px] text-white">
                    Yes, Cancel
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
