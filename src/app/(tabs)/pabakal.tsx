import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { useCart } from "@/store/cart";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";

const BUDGET_PRESETS = [300, 500, 1000, 1500];

export default function Pabakal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const tabPadding = useTabBarPadding();
  const products = useQuery(api.product.list, {});
  const seed = useMutation(api.product.seedDeals);

  const lines = useCart((s) => s.lines);
  const barangay = useCart((s) => s.barangay);
  const add = useCart((s) => s.add);
  const remove = useCart((s) => s.remove);

  const [search, setSearch] = useState("");
  const [budget, setBudget] = useState(500);
  const [trackWidth, setTrackWidth] = useState(0);
  const [showBudget, setShowBudget] = useState(false);
  const [panelHeight, setPanelHeight] = useState(0);

  const MIN = 100;
  const MAX = 2000;
  const percent = ((budget - MIN) / (MAX - MIN)) * 100;

  const slide = (x: number) => {
    if (!trackWidth) return;
    const ratio = Math.min(Math.max(x / trackWidth, 0), 1);
    setBudget(Math.round((MIN + ratio * (MAX - MIN)) / 50) * 50);
  };

  const visible = useMemo(
    () =>
      (products ?? []).filter((p) =>
        p.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [products, search],
  );

  const brgy = barangay as unknown as
    string | { name: string; fee?: number } | null;
  const brgyName = typeof brgy === "string" ? brgy : brgy?.name;
  const fee = typeof brgy === "string" ? undefined : brgy?.fee;

  const cartLines = Object.values(lines);
  const count = cartLines.reduce((n, l) => n + l.qty, 0);
  const subtotal = cartLines.reduce((n, l) => n + l.qty * l.price, 0);

  const remaining = budget - subtotal;
  const overBudget = remaining < 0;
  const nearBudget = !overBudget && subtotal >= budget * 0.8;
  const spentPercent = Math.min((subtotal / budget) * 100, 100);
  const budgetColor = overBudget
    ? "#FF3B30"
    : nearBudget
      ? "#FF9500"
      : "#16A34A";

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />

      {/* iOS Header */}
      <View
        className="gap-2.5 bg-[#F2F2F7] px-4 pb-3"
        style={{
          paddingTop: insets.top + 8,
          borderBottomWidth: 0.5,
          borderBottomColor: "rgba(60, 60, 67, 0.14)",
        }}
      >
        <View>
          <Text
            accessibilityRole="header"
            className="font-poppins-bold text-[28px] leading-[34px] tracking-tight text-[#1C1C1E]"
          >
            Pabakal
          </Text>
          <Text className="font-poppins text-[13px] text-[#8E8E93]">
            San Jose Market •{" "}
            <Text className="font-poppins-semibold text-[#1C1C1E]">
              {brgyName ? `Brgy. ${brgyName}` : "Your barangay"}
            </Text>
            {fee !== undefined && ` (₱${fee})`}
          </Text>
        </View>

        {/* Native iOS Search Field */}
        <View className="flex-row items-center gap-2 rounded-[10px] bg-[#767680]/[0.12] px-3">
          <Ionicons name="search" size={16} color="#8E8E93" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search rice, eggs, oil, sardines..."
            placeholderTextColor="#8E8E93"
            returnKeyType="search"
            accessibilityLabel="Search groceries"
            className="flex-1 py-2 font-poppins text-[15px] text-[#1C1C1E]"
          />
          {search.length > 0 && (
            <Pressable
              hitSlop={10}
              accessibilityLabel="Clear search"
              onPress={() => setSearch("")}
            >
              <Ionicons name="close-circle" size={17} color="#8E8E93" />
            </Pressable>
          )}
        </View>

        {/* Compact Budget Tracker Card */}
        <View className="rounded-[14px] bg-white px-3.5 py-2.5">
          <Pressable
            onPress={() => setShowBudget((v) => !v)}
            accessibilityRole="button"
            accessibilityState={{ expanded: showBudget }}
            className="gap-2"
          >
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-1.5">
                <Ionicons name="wallet-outline" size={15} color={budgetColor} />
                <Text
                  className="font-poppins-semibold text-[13px] text-[#1C1C1E]"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  ₱{subtotal.toFixed(0)}{" "}
                  <Text className="font-poppins text-[#8E8E93]">
                    / ₱{budget}
                  </Text>
                </Text>
              </View>

              <View className="flex-row items-center gap-1">
                <Text
                  className="font-poppins-semibold text-[12px]"
                  style={{
                    color: budgetColor,
                    fontVariant: ["tabular-nums"],
                  }}
                >
                  {overBudget
                    ? `₱${Math.abs(remaining).toFixed(0)} over`
                    : `₱${remaining.toFixed(0)} left`}
                </Text>
                <Ionicons
                  name={showBudget ? "chevron-up" : "chevron-down"}
                  size={14}
                  color="#8E8E93"
                />
              </View>
            </View>

            {/* Live Spend Progress Bar */}
            <View className="h-[5px] overflow-hidden rounded-full bg-[#E5E5EA]">
              <View
                className="h-full rounded-full"
                style={{
                  width: `${spentPercent}%`,
                  backgroundColor: budgetColor,
                }}
              />
            </View>
          </Pressable>

          {/* Expandable Cap Slider + Quick Presets */}
          {showBudget && (
            <View className="mt-2.5 gap-2 border-t border-black/[0.06] pt-2.5">
              <View className="flex-row justify-between gap-1.5">
                {BUDGET_PRESETS.map((preset) => {
                  const active = budget === preset;
                  return (
                    <Pressable
                      key={preset}
                      onPress={() => setBudget(preset)}
                      className={`flex-1 items-center rounded-full py-1.5 ${
                        active ? "bg-[#16A34A]" : "bg-[#F2F2F7]"
                      }`}
                    >
                      <Text
                        className={`font-poppins-semibold text-[12px] ${
                          active ? "text-white" : "text-[#3C3C43]"
                        }`}
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        ₱{preset}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View
                className="h-[36px] justify-center"
                onLayout={(e) => {
                  e.stopPropagation();
                  setTrackWidth(e.nativeEvent.layout.width);
                }}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderTerminationRequest={() => false}
                onResponderGrant={(e) => slide(e.nativeEvent.locationX)}
                onResponderMove={(e) => slide(e.nativeEvent.locationX)}
              >
                <View
                  pointerEvents="none"
                  className="h-[5px] overflow-hidden rounded-full bg-[#E5E5EA]"
                >
                  <View
                    className="h-full rounded-full bg-[#16A34A]"
                    style={{ width: `${percent}%` }}
                  />
                </View>
                <View
                  pointerEvents="none"
                  className="absolute h-[24px] w-[24px] rounded-full bg-white"
                  style={{
                    left: `${percent}%`,
                    marginLeft: -(percent / 100) * 24,
                    shadowColor: "#000",
                    shadowOpacity: 0.2,
                    shadowRadius: 4,
                    shadowOffset: { width: 0, height: 2 },
                    elevation: 3,
                  }}
                />
              </View>
            </View>
          )}
        </View>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(p) => p._id}
        contentContainerClassName="gap-2.5 px-4 pt-3"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingBottom: tabPadding + (count > 0 ? panelHeight : 0) + 12,
        }}
        ListEmptyComponent={
          products === undefined ? (
            <ActivityIndicator
              color="#16A34A"
              style={{ paddingVertical: 64 }}
            />
          ) : (
            <View className="items-center gap-3 py-16">
              <Text className="font-poppins text-[14px] text-[#8E8E93]">
                No items found
              </Text>
              {__DEV__ && products.length === 0 && (
                <Pressable
                  onPress={() => seed()}
                  accessibilityRole="button"
                  className="min-h-[44px] justify-center rounded-[12px] bg-[#16A34A] px-4 active:opacity-80"
                >
                  <Text className="font-poppins-semibold text-[13px] text-white">
                    Add sample products
                  </Text>
                </Pressable>
              )}
            </View>
          )
        }
        renderItem={({ item }) => {
          const qty = lines[item._id]?.qty ?? 0;
          const wouldExceed = !overBudget && subtotal + item.price > budget;
          const line = {
            productId: item._id,
            name: item.name,
            price: item.price,
            unit: item.unit,
          };
          return (
            <View className="flex-row items-center gap-3 rounded-[16px] bg-white px-3.5 py-3">
              <View className="flex-1">
                <Text className="font-poppins-semibold text-[14px] text-[#1C1C1E]">
                  {item.name}
                </Text>
                <View className="flex-row items-center gap-1.5">
                  <Text
                    className="font-poppins-semibold text-[13px] text-[#16A34A]"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {item.soldByWeight ? "~" : ""}₱{item.price}
                    <Text className="font-poppins text-[12px] text-[#8E8E93]">
                      /{item.unit}
                    </Text>
                  </Text>
                  {wouldExceed && (
                    <Text className="font-poppins-medium text-[11px] text-[#FF9500]">
                      • exceeds cap
                    </Text>
                  )}
                </View>
              </View>

              {!item.inStock ? (
                <View className="rounded-full bg-[#FF3B30]/10 px-2.5 py-1">
                  <Text className="font-poppins-semibold text-[11px] text-[#FF3B30]">
                    Out of stock
                  </Text>
                </View>
              ) : (
                <View className="flex-row items-center rounded-full bg-[#F2F2F7] p-[3px]">
                  <Pressable
                    onPress={() => remove(item._id)}
                    disabled={qty === 0}
                    hitSlop={{ top: 9, bottom: 9, left: 9, right: 4 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove one ${item.name}`}
                    className={`h-7 w-7 items-center justify-center rounded-full bg-white active:opacity-60 ${
                      qty === 0 ? "opacity-40" : ""
                    }`}
                  >
                    <Ionicons name="remove" size={14} color="#1C1C1E" />
                  </Pressable>
                  <Text
                    className="min-w-[26px] text-center font-poppins-semibold text-[14px] text-[#1C1C1E]"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {qty}
                  </Text>
                  <Pressable
                    onPress={() => add(line)}
                    hitSlop={{ top: 9, bottom: 9, left: 4, right: 9 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Add one ${item.name}`}
                    className="h-7 w-7 items-center justify-center rounded-full bg-[#16A34A] active:opacity-70"
                  >
                    <Ionicons name="add" size={14} color="#FFFFFF" />
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />

      {/* Floating Cart Sheet */}
      {count > 0 && (
        <View
          onLayout={(e) => setPanelHeight(e.nativeEvent.layout.height)}
          className="absolute left-4 right-4 rounded-[22px] border border-black/[0.06] bg-white p-3.5"
          style={{
            bottom: tabPadding - 4,
            shadowColor: "#000",
            shadowOpacity: 0.08,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 4 },
            elevation: 6,
          }}
        >
          <View className="flex-row items-center justify-between px-0.5">
            <Text
              className="font-poppins-semibold text-[14px] text-[#1C1C1E]"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {count} item{count > 1 ? "s" : ""} • ₱{subtotal.toFixed(2)}
            </Text>
            <Pressable
              onPress={() => setShowBudget((v) => !v)}
              className="rounded-full px-2.5 py-1"
              style={{
                backgroundColor: overBudget
                  ? "rgba(255, 59, 48, 0.10)"
                  : nearBudget
                    ? "rgba(255, 149, 0, 0.12)"
                    : "rgba(22, 163, 74, 0.10)",
              }}
            >
              <Text
                className="font-poppins-semibold text-[12px]"
                style={{
                  color: budgetColor,
                  fontVariant: ["tabular-nums"],
                }}
              >
                {overBudget
                  ? `Over by ₱${Math.abs(remaining).toFixed(0)}`
                  : `₱${remaining.toFixed(0)} left`}
              </Text>
            </Pressable>
          </View>

          <Pressable
            onPress={() =>
              router.push({
                pathname: "/checkout",
                params: { budget: String(budget) },
              })
            }
            accessibilityRole="button"
            className="mt-2.5 min-h-[48px] items-center justify-center rounded-[14px] bg-[#16A34A] active:opacity-85"
          >
            <Text className="font-poppins-semibold text-[15px] text-white">
              Place Pabakal Order
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
