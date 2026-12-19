import { useRouter } from "expo-router";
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
    <View className="flex-1 bg-slate-50">
      <View
        className="flex-row items-center justify-between rounded-b-3xl bg-[#132A1F] px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <View className="flex-row items-center gap-2">
          <View className="h-8 w-8 items-center justify-center rounded-lg bg-[#1E6F3D]">
            <ShoppingCart size={16} color="#fff" />
          </View>
          <Text className="font-poppins-bold text-base text-white">
            cartman
          </Text>
          <View className="rounded-md bg-[#1E6F3D] px-2 py-0.5">
            <Text className="font-poppins-bold text-[10px] text-green-100">
              ONBOARDING
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerClassName="gap-3 p-4"
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View className="gap-2 rounded-2xl bg-white p-4">
          <View className="flex-row justify-between">
            <Text className="font-poppins-bold text-xs text-[#1E6F3D]">
              Step {step} of 5
            </Text>
            <Text className="font-poppins-semibold text-xs text-slate-900">
              {title}
            </Text>
          </View>
          <View className="h-2 overflow-hidden rounded-full bg-slate-100">
            <View
              className="h-2 rounded-full bg-[#1E6F3D]"
              style={{ width: `${(step / 5) * 100}%` }}
            />
          </View>
        </View>

        {children}
      </ScrollView>

      <View
        className="flex-row gap-3 px-4 pt-2"
        style={{ paddingBottom: insets.bottom + 12 }}
      >
        {showBack && (
          <Pressable
            onPress={() => router.back()}
            className="items-center justify-center rounded-full border border-slate-200 bg-white px-6 py-3.5 active:opacity-80"
          >
            <Text className="font-poppins-semibold text-sm text-slate-800">
              ← Back
            </Text>
          </Pressable>
        )}
        <Pressable
          onPress={onNext}
          disabled={nextDisabled}
          className={`flex-1 items-center justify-center rounded-full py-3.5 active:opacity-80 ${
            nextDisabled ? "bg-slate-300" : "bg-[#1E6F3D]"
          }`}
        >
          <Text className="font-poppins-bold text-sm text-white">
            {nextLabel}
          </Text>
        </Pressable>
      </View>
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
    <View className="gap-1">
      <Text className="font-poppins-semibold text-[10px] uppercase text-slate-500">
        {label}
      </Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#94A3B8"
        keyboardType={keyboardType}
        maxLength={maxLength}
        className="rounded-xl bg-slate-100 px-3 py-3 font-poppins text-sm text-slate-900"
      />
    </View>
  );
}
