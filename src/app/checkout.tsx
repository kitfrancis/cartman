import { BARANGAYS } from "@/constants/barangay";
import { useCart } from "@/store/cart";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    Alert,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api";
import type { Id } from "../../convex/_generated/dataModel";

const peso = (n: number) => `₱${n.toFixed(2)}`;
export default function Checkout() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const placeOrder = useMutation(api.order.placePabakalOrder);

  const lines = useCart((s) => s.lines);
  const barangay = useCart((s) => s.barangay);
  const setBarangay = useCart((s) => s.setBarangay);
  const clear = useCart((s) => s.clear);

  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [picking, setPicking] = useState(false);

  const list = Object.values(lines);
  const subtotal = list.reduce((n, l) => n + l.qty * l.price, 0);
  const total = subtotal + barangay.fee;

  const submit = async () => {
    try {
      setLoading(true);
      const id = await placeOrder({
        lines: list.map((l) => ({
          productId: l.productId as Id<"products">,
          qty: l.qty,
        })),
        notes: notes.trim() || undefined,
        barangay: barangay.name,
        deliveryFee: barangay.fee,
      });
      clear();
      router.replace({ pathname: "/track/[id]", params: { id } });
    } catch (e: any) {
      Alert.alert("Could not place order", e.message ?? "Try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-slate-50">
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
            Checkout
          </Text>
          <Text className="text-xs font-poppins text-[#8CE052]">
            Review your order
          </Text>
        </View>
      </View>

      {list.length === 0 ? (
        <Text className="p-8 text-center font-poppins text-slate-500">
          Your cart is empty
        </Text>
      ) : (
        <ScrollView
          contentContainerClassName="gap-3 p-4"
          contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
        >
          {/* address */}
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-poppins-bold text-slate-900">
                Delivery Address
              </Text>
              <Pressable onPress={() => setPicking((p) => !p)}>
                <Text className="text-xs font-poppins-semibold text-green-800">
                  {picking ? "Done" : "Change"}
                </Text>
              </Pressable>
            </View>
            <View className="flex-row items-center gap-2">
              <Ionicons name="location-outline" size={16} color="#64748B" />
              <Text className="flex-1 text-xs font-poppins-semibold text-slate-800">
                {barangay.name}, San Jose de Buenavista
              </Text>
            </View>
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="House near Brgy. Hall, green gate"
              placeholderTextColor="#94A3B8"
              className="px-6 py-1 font-poppins text-xs text-slate-600"
            />
            {picking && (
              <View className="flex-row flex-wrap gap-2 pt-1">
                {BARANGAYS.map((b) => {
                  const active = b.name === barangay.name;
                  return (
                    <Pressable
                      key={b.name}
                      onPress={() => {
                        setBarangay(b);
                        setPicking(false);
                      }}
                      className={`rounded-full border px-3 py-1.5 ${
                        active
                          ? "border-green-800 bg-green-50"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <Text
                        className={`text-xs font-poppins-semibold ${
                          active ? "text-green-800" : "text-slate-600"
                        }`}
                      >
                        {b.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          {/* summary */}
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-poppins-bold text-slate-900">
              Order Summary (Pabakal)
            </Text>
            {list.map((l) => (
              <View key={l.productId} className="flex-row justify-between">
                <Text className="flex-1 text-xs font-poppins text-slate-600">
                  {l.qty}x {l.name}
                </Text>
                <Text className="text-xs font-poppins text-slate-600">
                  {peso(l.qty * l.price)}
                </Text>
              </View>
            ))}
          </View>

          {/* delivery method */}
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-poppins-bold text-slate-900">
              Delivery Method
            </Text>
            <View className="flex-row justify-between">
              <Text className="flex-1 text-xs font-poppins text-slate-600">
                Standard Hatud Delivery ({barangay.eta} mins)
              </Text>
              <Text className="text-xs font-poppins text-slate-600">
                {peso(barangay.fee)}
              </Text>
            </View>
          </View>

          {/* payment */}
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <Text className="text-sm font-poppins-bold text-slate-900">
              Payment Method
            </Text>
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <Ionicons name="cash-outline" size={18} color="#1d7e4f" />
                <Text className="text-xs font-poppins text-slate-600">
                  Cash on Delivery (COD)
                </Text>
              </View>
              <View className="rounded-md bg-green-100 px-2 py-0.5">
                <Text className="text-[10px] font-poppins-semibold text-green-800">
                  Selected
                </Text>
              </View>
            </View>
          </View>

          {/* totals */}
          <View className="gap-1.5 rounded-2xl border border-slate-200 bg-slate-100/60 p-4">
            <View className="flex-row justify-between">
              <Text className="text-xs font-poppins text-slate-500">
                Subtotal
              </Text>
              <Text className="text-xs font-poppins text-slate-700">
                {peso(subtotal)}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-xs font-poppins text-slate-500">
                Delivery Fee
              </Text>
              <Text className="text-xs font-poppins text-slate-700">
                {peso(barangay.fee)}
              </Text>
            </View>
            <View className="mt-1 flex-row items-center justify-between border-t border-slate-200 pt-2">
              <Text className="text-base font-poppins-bold text-slate-900">
                Total
              </Text>
              <Text className="text-xl font-poppins-bold text-green-800">
                {peso(total)}
              </Text>
            </View>
            <Text className="text-[11px] font-poppins text-slate-400">
              Final amount follows the receipt (market prices may vary).
            </Text>
          </View>

          <Pressable
            onPress={submit}
            disabled={loading}
            className="flex-row items-center justify-center gap-2 rounded-xl bg-[#1d7e4f] py-3.5 active:opacity-80"
          >
            <Text className="font-poppins-bold text-white">
              {loading ? "Placing..." : `Place Order • ${peso(total)}`}
            </Text>
            {!loading && (
              <Ionicons name="arrow-forward" size={18} color="white" />
            )}
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}
