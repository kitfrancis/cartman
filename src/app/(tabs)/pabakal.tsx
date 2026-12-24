import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { useCart } from "@/store/cart";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";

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

  return (
    <View className="flex-1 bg-slate-50">
      {/* header */}
      <View className="px-6 pb-4" style={{ paddingTop: insets.top + 8 }}>
        <Text
          accessibilityRole="header"
          className="text-2xl font-poppins-bold text-slate-900"
        >
          Pabakal
        </Text>
        <Text className="text-base font-poppins text-slate-500">
          San Jose Market • Delivering to{" "}
          <Text className="font-poppins-semibold text-slate-900">
            {brgyName ? `Brgy. ${brgyName}` : "your barangay"}
          </Text>
          {fee !== undefined && ` (₱${fee})`}
        </Text>
        <View className="mt-5 min-h-10 flex-row items-center gap-3 rounded-2xl border border-slate-100 bg-white px-5">
          <Ionicons name="search-outline" size={20} color="#64748b" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search rice, eggs, oil, sardines..."
            placeholderTextColor="#94a3b8"
            returnKeyType="search"
            accessibilityLabel="Search groceries"
            className="flex-1 text-base font-poppins text-slate-900"
          />
        </View>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(p) => p._id}
        contentContainerClassName="gap-3 px-6"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{ paddingBottom: tabPadding + 12 }}
        ListFooterComponent={
          <View className="mt-3 rounded-[32px] border border-slate-200 bg-white p-6">
            <View className="flex-row items-center gap-3">
              <View className="flex-1">
                <Text className="text-[17px] font-poppins-semibold text-slate-900">
                  Market Budget Guard
                </Text>
                <Text className="text-[13px] font-poppins text-slate-500">
                  Rider texts before exceeding your cap
                </Text>
              </View>
              <View className="rounded-full bg-green-50 px-4 py-2">
                <Text className="text-[18px] font-poppins-bold text-green-700">
                  ₱{budget}
                </Text>
              </View>
            </View>

            <View
              className="mt-2 h-[44px] justify-center"
              onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
              onStartShouldSetResponder={() => true}
              onMoveShouldSetResponder={() => true}
              onResponderTerminationRequest={() => false}
              onResponderGrant={(e) => slide(e.nativeEvent.locationX)}
              onResponderMove={(e) => slide(e.nativeEvent.locationX)}
              accessible
              accessibilityRole="adjustable"
              accessibilityLabel="Budget cap"
              accessibilityValue={{ text: `${budget} pesos` }}
              accessibilityActions={[
                { name: "increment" },
                { name: "decrement" },
              ]}
              onAccessibilityAction={(e) =>
                setBudget((b) =>
                  e.nativeEvent.actionName === "increment"
                    ? Math.min(b + 50, MAX)
                    : Math.max(b - 50, MIN),
                )
              }
            >
              <View
                pointerEvents="none"
                className="h-[7px] rounded-full bg-slate-200"
              />
              <View
                pointerEvents="none"
                className="absolute h-[30px] w-[30px] rounded-full border-[3px] border-green-700 bg-white"
                style={{
                  left: `${percent}%`,
                  marginLeft: -(percent / 100) * 30,
                }}
              />
            </View>

            {subtotal > budget && (
              <Text className="mb-2 text-[13px] font-poppins text-red-700">
                Your items (₱{subtotal.toFixed(2)}) are over this cap.
              </Text>
            )}

            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/checkout",
                  params: { budget: String(budget) },
                })
              }
              disabled={count === 0}
              accessibilityRole="button"
              className={`mt-2 min-h-[60px] items-center justify-center rounded-full bg-green-700 active:opacity-70 ${
                count === 0 ? "opacity-50" : ""
              }`}
            >
              <Text className="text-[17px] font-poppins-semibold text-white">
                Place Pabakal Order
              </Text>
            </Pressable>
          </View>
        }
        ListEmptyComponent={
          products === undefined ? (
            <Text className="py-16 text-center font-poppins text-slate-500">
              Loading...
            </Text>
          ) : (
            <View className="items-center gap-3 py-16">
              <Text className="font-poppins text-slate-500">
                No items found
              </Text>
              {__DEV__ && products.length === 0 && (
                <Pressable
                  onPress={() => seed()}
                  accessibilityRole="button"
                  className="min-h-[44px] justify-center rounded-lg bg-green-700 px-4 active:opacity-70"
                >
                  <Text className="text-[13px] font-poppins-semibold text-white">
                    Add sample products
                  </Text>
                </Pressable>
              )}
            </View>
          )
        }
        renderItem={({ item }) => {
          const qty = lines[item._id]?.qty ?? 0;
          const line = {
            productId: item._id,
            name: item.name,
            price: item.price,
            unit: item.unit,
          };
          return (
            <View className="min-h-50 flex-row items-center gap-3 rounded-3xl border border-slate-100 bg-white px-4 py-3">
              <View className="flex-1">
                <Text className="text-lg font-poppins-semibold text-slate-900">
                  {item.name}
                </Text>
                <Text className="text-base font-poppins-semibold text-green-700">
                  {item.soldByWeight ? "~" : ""}₱{item.price}
                  <Text className="font-poppins-bold text-slate-500">
                    /{item.unit}
                  </Text>
                </Text>
              </View>

              {!item.inStock ? (
                <Text className="text-sm font-poppins text-red-700">
                  Out of stock
                </Text>
              ) : (
                <View className="flex-row items-center rounded-full bg-slate-100 px-1">
                  <Pressable
                    onPress={() => remove(item._id)}
                    disabled={qty === 0}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove one ${item.name}`}
                    className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
                  >
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-white">
                      <Ionicons name="remove" size={18} color="#0f172a" />
                    </View>
                  </Pressable>
                  <Text className="min-w-[28px] text-center text-[16px] font-poppins-semibold text-slate-900">
                    {qty}
                  </Text>
                  <Pressable
                    onPress={() => add(line)}
                    accessibilityRole="button"
                    accessibilityLabel={`Add one ${item.name}`}
                    className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
                  >
                    <View className="h-[36px] w-[36px] items-center justify-center rounded-full bg-green-700">
                      <Ionicons name="add" size={18} color="white" />
                    </View>
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />

      {/* cart bar */}
      {/* {count > 0 && (
        <View
          className="absolute left-6 right-6 flex-row items-center justify-between rounded-2xl bg-[#14633c] px-4 py-2.5"
          style={{ bottom: tabPadding - 4 }}
        >
          <Text className="text-[15px] font-poppins-semibold text-white">
            {count} item{count > 1 ? "s" : ""} • ₱{subtotal.toFixed(2)}
          </Text>
          <Pressable
            onPress={() => router.push("/checkout")}
            accessibilityRole="button"
            className="min-h-[44px] justify-center rounded-xl bg-[#8CE052] px-4 active:opacity-70"
          >
            <Text className="text-[15px] font-poppins-bold text-green-900">
              View Cart
            </Text>
          </Pressable>
        </View>
      )} */}
    </View>
  );
}
