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
        className="flex-row items-center gap-2 bg-[#1d7e4f] px-4 pb-3"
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
            <Text className="text-sm font-poppins-bold text-slate-900">
              Delivery Address
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {BARANGAYS.map((b) => {
                const active = b.name === barangay.name;
                return (
                  <Pressable
                    key={b.name}
                    onPress={() => setBarangay(b)}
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
            <TextInput
              value={notes}
              onChangeText={setNotes}
              placeholder="House near Brgy. Hall, green gate"
              placeholderTextColor="#94A3B8"
              className="rounded-xl border border-slate-200 px-3 py-2 font-poppins text-sm text-slate-900"
            />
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
                  ₱{l.qty * l.price}
                </Text>
              </View>
            ))}
          </View>

          {/* delivery + payment */}
          <View className="gap-2 rounded-2xl border border-slate-200 bg-white p-4">
            <View className="flex-row justify-between">
              <Text className="text-sm font-poppins-bold text-slate-900">
                Delivery Method
              </Text>
              <Text className="text-xs font-poppins text-slate-600">
                Standard • {barangay.eta} min • ₱{barangay.fee}
              </Text>
            </View>
            <View className="flex-row items-center justify-between">
              <Text className="text-sm font-poppins-bold text-slate-900">
                Payment
              </Text>
              <Text className="text-xs font-poppins-semibold text-green-800">
                Cash on Delivery
              </Text>
            </View>
          </View>

          {/* totals */}
          <View className="gap-1 rounded-2xl border border-slate-200 bg-white p-4">
            <View className="flex-row justify-between">
              <Text className="text-xs font-poppins text-slate-500">
                Subtotal
              </Text>
              <Text className="text-xs font-poppins text-slate-700">
                ₱{subtotal}
              </Text>
            </View>
            <View className="flex-row justify-between">
              <Text className="text-xs font-poppins text-slate-500">
                Delivery Fee
              </Text>
              <Text className="text-xs font-poppins text-slate-700">
                ₱{barangay.fee}
              </Text>
            </View>
            <View className="mt-1 flex-row justify-between border-t border-slate-100 pt-2">
              <Text className="text-sm font-poppins-bold text-slate-900">
                Estimated Total
              </Text>
              <Text className="text-base font-poppins-bold text-green-800">
                ₱{total}
              </Text>
            </View>
            <Text className="text-[11px] font-poppins text-slate-400">
              Final amount follows the receipt (market prices may vary).
            </Text>
          </View>

          <Pressable
            onPress={submit}
            disabled={loading}
            className="items-center rounded-xl bg-[#1d7e4f] py-3 active:opacity-80"
          >
            <Text className="font-poppins-bold text-white">
              {loading ? "Placing..." : `Place Order • ₱${total}`}
            </Text>
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}
