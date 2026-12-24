import { BARANGAYS } from "@/constants/barangay";
import { Ionicons } from "@expo/vector-icons";
import { useMutation } from "convex/react";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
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

  const canSubmit = !!storeName.trim() && items.length > 0 && !loading;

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
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />

      {/* iOS Navigation Bar */}
      <View
        className="flex-row items-center justify-between border-b border-black/[0.06] bg-white/95 px-4 pb-3"
        style={{ paddingTop: insets.top + 10 }}
      >
        <Pressable
          accessibilityLabel="Back"
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7] active:opacity-80"
        >
          <Ionicons name="chevron-back" size={22} color="#1C1C1E" />
        </Pressable>
        <Text className="font-poppins-bold text-[17px] text-slate-900">
          New Order
        </Text>
        <View className="h-10 w-10" />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView
          contentContainerClassName="gap-5 p-4"
          contentContainerStyle={{ paddingBottom: 32 }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Grouped Order Details */}
          <View className="gap-1.5">
            <Text className="px-1 font-poppins-semibold text-[11px] tracking-wider text-slate-400">
              ORDER DETAILS
            </Text>
            <View className="overflow-hidden rounded-[18px] bg-white">
              <View className="px-4 py-3">
                <Text className="mb-1 font-poppins-semibold text-[11px] text-slate-400">
                  Store or Stall
                </Text>
                <TextInput
                  value={storeName}
                  onChangeText={setStoreName}
                  placeholder="e.g. Jollibee, Aling Nena's Carinderia"
                  placeholderTextColor="#8E8E93"
                  returnKeyType="next"
                  className="p-0 font-poppins-medium text-[15px] text-slate-900"
                />
              </View>

              <View className="ml-4 h-px bg-black/[0.06]" />

              <View className="px-4 py-3">
                <View className="mb-1 flex-row items-center justify-between">
                  <Text className="font-poppins-semibold text-[11px] text-slate-400">
                    Items (one per line)
                  </Text>
                  {items.length > 0 && (
                    <Text
                      className="font-poppins-semibold text-[11px] text-[#16A34A]"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {items.length} {items.length === 1 ? "item" : "items"}
                    </Text>
                  )}
                </View>
                <TextInput
                  value={itemsText}
                  onChangeText={setItemsText}
                  multiline
                  placeholder={"2 Chickenjoy\n1 Peach Mango Pie"}
                  placeholderTextColor="#8E8E93"
                  className="min-h-[104px] p-0 font-poppins text-[15px] leading-6 text-slate-900"
                  textAlignVertical="top"
                />
              </View>

              <View className="ml-4 h-px bg-black/[0.06]" />

              <View className="px-4 py-3">
                <Text className="mb-1 font-poppins-semibold text-[11px] text-slate-400">
                  Notes (optional)
                </Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Landmark, no spicy, etc."
                  placeholderTextColor="#8E8E93"
                  className="p-0 font-poppins text-[15px] text-slate-900"
                />
              </View>
            </View>
          </View>

          {/* Delivery Location */}
          <View className="gap-1.5">
            <Text className="px-1 font-poppins-semibold text-[11px] tracking-wider text-slate-400">
              DELIVER TO
            </Text>
            <View className="rounded-[18px] bg-white p-3.5">
              <View className="flex-row flex-wrap gap-2">
                {BARANGAYS.map((b) => {
                  const active = b.name === barangay.name;
                  return (
                    <Pressable
                      key={b.name}
                      onPress={() => setBarangay(b)}
                      className={`rounded-full border px-3.5 py-2 active:opacity-80 ${
                        active
                          ? "border-[#16A34A] bg-[#16A34A]/10"
                          : "border-transparent bg-[#F2F2F7]"
                      }`}
                    >
                      <Text
                        className={`font-poppins-medium text-[13px] ${
                          active ? "text-[#16A34A]" : "text-slate-700"
                        }`}
                      >
                        {b.name}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </View>

          {/* Fee Summary */}
          <View className="gap-1.5">
            <Text className="px-1 font-poppins-semibold text-[11px] tracking-wider text-slate-400">
              PAYMENT SUMMARY
            </Text>
            <View className="rounded-[18px] bg-white px-4 py-3.5">
              <View className="flex-row items-center justify-between">
                <Text className="font-poppins-medium text-[14px] text-slate-600">
                  Delivery Fee ({barangay.name})
                </Text>
                <Text
                  className="font-poppins-bold text-[16px] text-[#16A34A]"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  ₱{barangay.fee}
                </Text>
              </View>
            </View>
            <Text className="px-1 font-poppins text-xs leading-4 text-slate-400">
              You pay the food cost to the rider on delivery, plus the delivery
              fee.
            </Text>
          </View>
        </ScrollView>

        {/* Sticky Bottom CTA */}
        <View
          className="border-t border-black/[0.06] bg-white px-4 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <Pressable
            onPress={submit}
            disabled={loading}
            className={`items-center rounded-[14px] py-4 active:opacity-85 ${
              canSubmit ? "bg-[#16A34A]" : "bg-[#E5E5EA]"
            }`}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text
                className={`font-poppins-semibold text-[15px] ${
                  canSubmit ? "text-white" : "text-slate-500"
                }`}
                style={{ fontVariant: ["tabular-nums"] }}
              >
                Place Order • ₱{barangay.fee} fee
              </Text>
            )}
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}
