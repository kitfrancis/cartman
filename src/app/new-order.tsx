import { BARANGAYS } from "@/constants/barangay";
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
import { api } from "../../convex/_generated/api"; // adjust path if needed

export default function NewOrder() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const placeOrder = useMutation(api.order.placeOrder);

  const [storeName, setStoreName] = useState("");
  const [itemsText, setItemsText] = useState("");
  const [notes, setNotes] = useState("");
  const [barangay, setBarangay] = useState(BARANGAYS[0]);
  const [loading, setLoading] = useState(false);

  const items = itemsText
    .split("\n")
    .map((s) => s.trim())
    .filter(Boolean);

  const submit = async () => {
    if (!storeName.trim() || items.length === 0) {
      Alert.alert("Missing info", "Enter the store and at least one item.");
      return;
    }
    try {
      setLoading(true);
      await placeOrder({
        storeName: storeName.trim(),
        items,
        notes: notes.trim() || undefined,
        barangay: barangay.name,
        deliveryFee: barangay.fee,
      });
      router.replace("/order");
    } catch (e: any) {
      Alert.alert("Could not place order", e.message ?? "Try again");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View className="flex-1 bg-slate-50" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center gap-2 bg-[#1d7e4f] px-4 py-3">
        <Pressable
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center"
        >
          <Ionicons name="arrow-back" size={22} color="#E2E8F0" />
        </Pressable>
        <Text className="text-lg font-poppins-bold text-slate-100">
          New Order
        </Text>
      </View>

      <ScrollView
        contentContainerClassName="gap-4 p-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      >
        <View className="gap-1">
          <Text className="text-xs font-poppins-semibold text-slate-600">
            Store / stall
          </Text>
          <TextInput
            value={storeName}
            onChangeText={setStoreName}
            placeholder="e.g. Jollibee, Aling Nena's Carinderia"
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-poppins"
          />
        </View>

        <View className="gap-1">
          <Text className="text-xs font-poppins-semibold text-slate-600">
            Items (one per line)
          </Text>
          <TextInput
            value={itemsText}
            onChangeText={setItemsText}
            multiline
            placeholder={"2 Chickenjoy\n1 Peach Mango Pie"}
            className="min-h-[100px] rounded-xl border border-slate-200 bg-white px-3 py-2 font-poppins"
            textAlignVertical="top"
          />
        </View>

        <View className="gap-1">
          <Text className="text-xs font-poppins-semibold text-slate-600">
            Notes (optional)
          </Text>
          <TextInput
            value={notes}
            onChangeText={setNotes}
            placeholder="Landmark, no spicy, etc."
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 font-poppins"
          />
        </View>

        <View className="gap-2">
          <Text className="text-xs font-poppins-semibold text-slate-600">
            Deliver to
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {BARANGAYS.map((b) => {
              const active = b.name === barangay.name;
              return (
                <Pressable
                  key={b.name}
                  onPress={() => setBarangay(b)}
                  className={`rounded-full border px-3 py-1.5 ${active ? "border-green-800 bg-green-50" : "border-slate-200 bg-white"}`}
                >
                  <Text
                    className={`text-xs font-poppins-semibold ${active ? "text-green-800" : "text-slate-600"}`}
                  >
                    {b.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View className="flex-row justify-between rounded-xl bg-white p-3 border border-slate-200">
          <Text className="text-sm font-poppins text-slate-600">
            Delivery fee
          </Text>
          <Text className="text-sm font-poppins-bold text-green-800">
            ₱{barangay.fee}
          </Text>
        </View>
        <Text className="text-[11px] font-poppins text-slate-400">
          You pay the food cost to the rider on delivery, plus the fee.
        </Text>

        <Pressable
          onPress={submit}
          disabled={loading}
          className="items-center rounded-xl bg-[#1d7e4f] py-3 active:opacity-80"
        >
          <Text className="font-poppins-bold text-white">
            {loading ? "Placing..." : "Place Order"}
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
