import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ShoppingCart } from "lucide-react-native";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  step: number;
  title: string;
  children: ReactNode;
  nextLabel: string;
  onNext: () => void;
  nextDisabled?: boolean;
  showBack?: boolean;
};

export default function OnboardingShell({
  step,
  title,
  children,
  nextLabel,
  onNext,
  nextDisabled,
  showBack = true,
}: Props) {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />

      {/* iOS Navigation Bar */}
      <View
        className="flex-row items-center justify-between bg-white/95 px-4 pb-3"
        style={{
          paddingTop: insets.top + 10,
          borderBottomWidth: 0.5,
          borderBottomColor: "rgba(60, 60, 67, 0.14)",
        }}
      >
        <View className="flex-row items-center gap-2.5">
          <View className="h-8 w-8 items-center justify-center rounded-[10px] bg-[#16A34A]">
            <ShoppingCart size={15} color="#FFFFFF" />
          </View>
          <Text className="font-poppins-bold text-[16px] text-[#1C1C1E]">
            cartman
          </Text>
          <View className="rounded-full bg-[#16A34A]/10 px-2.5 py-0.5">
            <Text className="font-poppins-semibold text-[10px] tracking-wide text-[#16A34A]">
              ONBOARDING
            </Text>
          </View>
        </View>

        <Text
          className="font-poppins-semibold text-[12px] text-[#8E8E93]"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {step}/5
        </Text>
      </View>

      <ScrollView
        contentContainerClassName="gap-3.5 px-4 pt-3.5 pb-6"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Progress Card */}
        <View className="gap-2.5 rounded-[18px] bg-white p-4">
          <View className="flex-row items-center justify-between">
            <Text
              className="font-poppins-semibold text-[12px] text-[#16A34A]"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              Step {step} of 5
            </Text>
            <Text className="font-poppins-semibold text-[13px] text-[#1C1C1E]">
              {title}
            </Text>
          </View>
          <View className="h-1.5 overflow-hidden rounded-full bg-[#E5E5EA]">
            <View
              className="h-1.5 rounded-full bg-[#16A34A]"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </View>
        </View>

        {children}
      </ScrollView>

      {/* Bottom Action Bar */}
      <View
        className="flex-row gap-2.5 bg-white/95 px-4 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 12) + 4,
          borderTopWidth: 0.5,
          borderTopColor: "rgba(60, 60, 67, 0.14)",
        }}
      >
        {showBack && (
          <Pressable
            onPress={() => router.back()}
            className="flex-row items-center justify-center gap-1 rounded-[14px] bg-[#F2F2F7] px-5 py-3.5 active:opacity-75"
          >
            <Ionicons name="chevron-back" size={16} color="#1C1C1E" />
            <Text className="font-poppins-semibold text-[14px] text-[#1C1C1E]">
              Back
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={onNext}
          disabled={nextDisabled}
          className={`flex-1 items-center justify-center rounded-[14px] py-3.5 active:opacity-85 ${
            nextDisabled ? "bg-[#D1D1D6]" : "bg-[#16A34A]"
          }`}
        >
          <Text className="font-poppins-semibold text-[15px] text-white">
            {nextLabel}
          </Text>
        </Pressable>
      </View>

      {/* DEV ONLY: bypass validation and proceed to next step */}
      {__DEV__ && (
        <Pressable
          onPress={onNext}
          className="absolute right-4 rounded-full bg-black/75 px-3.5 py-2 active:opacity-80"
          style={{ top: insets.top + 60 }}
        >
          <Text className="font-poppins-semibold text-[11px] text-white">
            DEV: next step →
          </Text>
        </Pressable>
      )}
    </View>
  );
}

export function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "number-pad" | "phone-pad";
  maxLength?: number;
}) {
  return (
    <View className="gap-1.5">
      <Text className="px-0.5 font-poppins-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8E8E93"
        keyboardType={keyboardType}
        maxLength={maxLength}
        className="rounded-[12px] bg-[#F2F2F7] px-3.5 py-3 font-poppins text-[14px] text-[#1C1C1E]"
      />
    </View>
  );
}
