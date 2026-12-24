import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { useCart } from "@/store/cart";
import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useFocusEffect, useRouter } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useMemo, useState } from "react";
import {
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";

export default function Pabakal() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const products = useQuery(api.product.list, {});
  const seed = useMutation(api.product.seed);

  const lines = useCart((s) => s.lines);
  const barangay = useCart((s) => s.barangay);
  const add = useCart((s) => s.add);
  const remove = useCart((s) => s.remove);

  const [category, setCategory] = useState("All");
  const [search, setSearch] = useState("");
  const tabPadding = useTabBarPadding();

  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle("light");
      return () => setStatusBarStyle("dark");
    }, []),
  );

  const categories = useMemo(
    () => [
      "All",
      ...Array.from(new Set((products ?? []).map((p) => p.category))),
    ],
    [products],
  );

  const visible = useMemo(
    () =>
      (products ?? []).filter(
        (p) =>
          (category === "All" || p.category === category) &&
          p.name.toLowerCase().includes(search.trim().toLowerCase()),
      ),
    [products, category, search],
  );

  const cartLines = Object.values(lines);
  const count = cartLines.reduce((n, l) => n + l.qty, 0);
  const subtotal = cartLines.reduce((n, l) => n + l.qty * l.price, 0);

  return (
    <View className="flex-1 bg-slate-50">
      <View
        className="bg-[#14633c] px-4 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Text
          accessibilityRole="header"
          className="text-[32px] font-poppins-bold text-white"
        >
          Pabakal
        </Text>
        <View className="mt-2 min-h-[44px] flex-row items-center gap-2 rounded-xl bg-white pl-3">
          <Ionicons name="search" size={18} color="#64748b" />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search groceries"
            placeholderTextColor="#64748b"
            returnKeyType="search"
            autoCorrect={false}
            accessibilityLabel="Search groceries"
            className="flex-1 text-[16px] font-poppins text-slate-900"
          />
          {!!search && (
            <Pressable
              onPress={() => setSearch("")}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
              className="h-[44px] w-[44px] items-center justify-center"
            >
              <Ionicons name="close-circle" size={18} color="#64748b" />
            </Pressable>
          )}
        </View>
      </View>

      {/* categories */}
      <View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerClassName="gap-2 px-4 py-3"
        >
          {categories.map((c) => {
            const active = c === category;
            return (
              <Pressable
                key={c}
                onPress={() => setCategory(c)}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                className={`min-h-[44px] justify-center rounded-full border px-4 active:opacity-70 ${
                  active
                    ? "border-green-800 bg-green-800"
                    : "border-slate-200 bg-white"
                }`}
              >
                <Text
                  className={`text-[13px] font-poppins-semibold ${active ? "text-white" : "text-slate-700"}`}
                >
                  {c}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={visible}
        keyExtractor={(p) => p._id}
        contentContainerClassName="gap-3 px-4"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        contentContainerStyle={{
          paddingBottom: tabPadding + (count > 0 ? 80 : 12),
        }}
        ListHeaderComponent={
          <Text className="pb-1 text-base font-poppins-bold text-slate-900">
            San Jose Flash Deals & Essentials
          </Text>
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
              {products.length === 0 && (
                // DEV ONLY
                <Pressable
                  onPress={() => seed()}
                  className="rounded-lg bg-green-800 px-4 py-2"
                >
                  <Text className="text-xs font-poppins-semibold text-white">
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
            <View className="flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3">
              {item.imageUrl ? (
                <Image
                  source={{ uri: item.imageUrl }}
                  className="h-16 w-16 rounded-xl bg-slate-100"
                />
              ) : (
                <View className="h-16 w-16 items-center justify-center rounded-xl bg-green-50">
                  <Ionicons name="basket-outline" size={28} color="#1d7e4f" />
                </View>
              )}
              <View className="flex-1">
                <Text className="text-[15px] font-poppins-semibold text-slate-900">
                  {item.name}
                </Text>
                <Text className="text-[15px] font-poppins-bold text-green-800">
                  {item.soldByWeight ? "~" : ""}₱{item.price.toFixed(2)}
                  <Text className="text-[13px] font-poppins text-slate-600">
                    {" "}
                    / {item.unit}
                  </Text>
                </Text>
                {!!item.discountPercent && (
                  <Text className="self-start rounded bg-orange-50 px-1.5 py-0.5 text-[12px] font-poppins-semibold text-orange-700">
                    {item.discountPercent}% off
                  </Text>
                )}
                {item.soldByWeight && (
                  <Text className="text-[12px] font-poppins text-slate-500">
                    Estimate, final price per receipt
                  </Text>
                )}
              </View>

              {!item.inStock ? (
                <Text className="text-[13px] font-poppins text-red-700">
                  Out of stock
                </Text>
              ) : qty === 0 ? (
                <Pressable
                  onPress={() => add(line)}
                  accessibilityRole="button"
                  accessibilityLabel={`Add ${item.name}`}
                  className="min-h-[44px] justify-center rounded-full border border-green-800 px-4 active:opacity-60"
                >
                  <Text className="text-[15px] font-poppins-semibold text-green-800">
                    Add
                  </Text>
                </Pressable>
              ) : (
                <View className="flex-row items-center">
                  <Pressable
                    onPress={() => remove(item._id)}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove one ${item.name}`}
                    className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
                  >
                    <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-slate-100">
                      <Ionicons
                        name={qty === 1 ? "trash-outline" : "remove"}
                        size={18}
                        color="#334155"
                      />
                    </View>
                  </Pressable>
                  <Text className="min-w-[20px] text-center text-[15px] font-poppins-semibold">
                    {qty}
                  </Text>
                  <Pressable
                    onPress={() => add(line)}
                    accessibilityRole="button"
                    accessibilityLabel={`Add one more ${item.name}`}
                    className="h-[44px] w-[44px] items-center justify-center active:opacity-60"
                  >
                    <View className="h-[32px] w-[32px] items-center justify-center rounded-full bg-green-800">
                      <Ionicons name="add" size={18} color="white" />
                    </View>
                  </Pressable>
                </View>
              )}

              {!item.inStock ? (
                <Text className="text-xs font-poppins text-red-500">
                  Out of stock
                </Text>
              ) : qty === 0 ? (
                <Pressable
                  onPress={() => add(line)}
                  className="rounded-lg border border-green-800 px-3 py-1.5 active:opacity-80"
                >
                  <Text className="text-xs font-poppins-semibold text-green-800">
                    + Add
                  </Text>
                </Pressable>
              ) : (
                <View className="flex-row items-center gap-3">
                  <Pressable
                    onPress={() => remove(item._id)}
                    className="h-7 w-7 items-center justify-center rounded-md bg-slate-100"
                  >
                    <Ionicons name="remove" size={16} color="#334155" />
                  </Pressable>
                  <Text className="w-4 text-center text-sm font-poppins-semibold">
                    {qty}
                  </Text>
                  <Pressable
                    onPress={() => add(line)}
                    className="h-7 w-7 items-center justify-center rounded-md bg-green-800"
                  >
                    <Ionicons name="add" size={16} color="white" />
                  </Pressable>
                </View>
              )}
            </View>
          );
        }}
      />

      {/* cart bar */}
      {count > 0 && (
        <View
          className="absolute left-4 right-4 flex-row items-center justify-between rounded-2xl bg-[#14633c] px-4 py-3"
          style={{ bottom: tabPadding - 4 }}
        >
          <Text className="text-sm font-poppins-semibold text-white">
            {count} item{count > 1 ? "s" : ""} added • ₱{subtotal}
          </Text>
          <Pressable
            onPress={() => router.push("/checkout")}
            className="rounded-lg bg-[#8CE052] px-3 py-1.5 active:opacity-80"
          >
            <Text className="text-xs font-poppins-bold text-green-900">
              View Cart →
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
