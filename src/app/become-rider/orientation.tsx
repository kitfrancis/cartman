import OnboardingShell from "@/components/rider/OnboardingShell";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Alert, Pressable, Text, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  withSpring,
} from "react-native-reanimated";

type Rule = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  desc: string;
};

const RULES: Rule[] = [
  {
    icon: "camera-outline",
    title: "Pabakal Scale & Receipt Photos",
    desc: "Always snap the digital scale weight and paper receipt before starting delivery.",
  },
  {
    icon: "cash-outline",
    title: "Transparent Pricing",
    desc: "Never charge extra off-app fees; collect only the app-verified receipt + delivery fee.",
  },
  {
    icon: "timer-outline",
    title: "5-Minute No-Show & Cancel-Lock",
    desc: "Customer self-cancel locks once you start buying; use the 5-min timer if unreachable.",
  },
  {
    icon: "shield-checkmark-outline",
    title: "DICT PEMEDES & Road Safety",
    desc: "Wear helmets/gear and comply with San Jose municipal traffic & PEMEDES rules.",
  },
];

function CheckBadge({ checked }: { checked: boolean }) {
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(checked ? 1 : 0.92, { damping: 14 }) }],
  }));

  return (
    <Animated.View
      style={[
        animStyle,
        checked
          ? undefined
          : {
              borderWidth: 1.5,
              borderColor: "rgba(60, 60, 67, 0.22)",
            },
      ]}
      className={`h-6 w-6 items-center justify-center rounded-full ${
        checked ? "bg-[#16A34A]" : "bg-transparent"
      }`}
    >
      {checked && <Check size={13} color="#FFFFFF" strokeWidth={2.75} />}
    </Animated.View>
  );
}

export default function Step4() {
  const router = useRouter();
  const [acked, setAcked] = useState<boolean[]>(RULES.map(() => false));
  const [agree, setAgree] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const ackedCount = acked.filter(Boolean).length;
  const remainingRules = RULES.length - ackedCount;
  const allAcked = remainingRules === 0;
  const valid = allAcked && agree && !submitting;

  const toggleRule = (index: number) => {
    const next = acked.map((v, j) => (j === index ? !v : v));
    setAcked(next);

    if (next.every(Boolean) && !allAcked) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } else {
      Haptics.selectionAsync();
    }
  };

  const toggleAgree = () => {
    setAgree((prev) => !prev);
    Haptics.selectionAsync();
  };

  const nextLabel = submitting
    ? "Submitting..."
    : remainingRules > 0
      ? `Tap ${remainingRules} more ${remainingRules === 1 ? "rule" : "rules"} to continue`
      : !agree
        ? "Agree to Terms to Submit"
        : "Submit Application";

  const submit = async () => {
    if (submitting) return;
    setSubmitting(true);
    try {
      // TODO: upload docs + call convex riders.apply with the form
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/become-rider/status");
    } catch {
      setSubmitting(false);
      Alert.alert(
        "Submission failed",
        "Please check your connection and try again.",
      );
    }
  };

  return (
    <OnboardingShell
      step={4}
      title="Orientation & Rules"
      nextLabel={nextLabel}
      nextDisabled={!valid}
      onNext={submit}
    >
      {/* Section Header */}
      <View className="flex-row items-center justify-between px-1">
        <Text className="font-poppins-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
          Tap each rule to acknowledge
        </Text>
        <View
          className={`flex-row items-center gap-1 rounded-full px-2 py-0.5 ${
            allAcked ? "bg-[#16A34A]/12" : "bg-transparent"
          }`}
        >
          {allAcked && (
            <Ionicons name="checkmark-circle" size={12} color="#16A34A" />
          )}
          <Text
            className={`font-poppins-semibold text-[11px] ${
              allAcked ? "text-[#16A34A]" : "text-[#8E8E93]"
            }`}
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {allAcked ? "All acknowledged" : `${ackedCount}/${RULES.length}`}
          </Text>
        </View>
      </View>

      {/* Rules Grouped List (HIG: leading icon, copy, trailing checkmark) */}
      <View className="overflow-hidden rounded-[20px] bg-white">
        {RULES.map((r, i) => {
          const done = acked[i];
          const isLast = i === RULES.length - 1;

          return (
            <Pressable
              key={r.title}
              onPress={() => toggleRule(i)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={`${r.title}. ${r.desc}`}
              className={`flex-row items-center gap-3 px-4 py-3.5 active:bg-[#F2F2F7] ${
                done ? "bg-[#16A34A]/[0.04]" : "bg-white"
              }`}
              style={
                isLast
                  ? undefined
                  : {
                      borderBottomWidth: 0.5,
                      borderBottomColor: "rgba(60, 60, 67, 0.12)",
                    }
              }
            >
              <View
                className={`h-9 w-9 items-center justify-center rounded-[10px] ${
                  done ? "bg-[#16A34A]/12" : "bg-[#F2F2F7]"
                }`}
              >
                <Ionicons
                  name={r.icon}
                  size={18}
                  color={done ? "#16A34A" : "#636366"}
                />
              </View>

              <View className="flex-1 gap-0.5">
                <Text className="font-poppins-semibold text-[14px] text-[#1C1C1E]">
                  {r.title}
                </Text>
                <Text className="font-poppins text-[12px] leading-[17px] text-[#8E8E93]">
                  {r.desc}
                </Text>
              </View>

              <CheckBadge checked={done} />
            </Pressable>
          );
        })}
      </View>

      {/* Terms & Data Privacy Agreement */}
      <Pressable
        onPress={toggleAgree}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agree }}
        className="flex-row items-start gap-3 rounded-[20px] bg-white p-4 active:bg-[#F2F2F7]"
        style={{
          borderWidth: agree ? 1 : 0.5,
          borderColor: agree
            ? "rgba(22, 163, 74, 0.35)"
            : "rgba(60, 60, 67, 0.08)",
        }}
      >
        <View
          className={`mt-0.5 h-5 w-5 items-center justify-center rounded-[6px] ${
            agree ? "bg-[#16A34A]" : "bg-[#F2F2F7]"
          }`}
          style={
            agree
              ? undefined
              : {
                  borderWidth: 1,
                  borderColor: "rgba(60, 60, 67, 0.22)",
                }
          }
        >
          {agree && <Check size={12} color="#FFFFFF" strokeWidth={3} />}
        </View>

        <Text className="flex-1 font-poppins text-[12px] leading-[18px] text-[#636366]">
          I agree to Cartman&apos;s{" "}
          <Text
            onPress={() =>
              Alert.alert(
                "Rider Terms of Service",
                "Riders operate as independent delivery partners and agree to follow Cartman's pricing, safety, and receipt-verification standards.",
              )
            }
            className="font-poppins-semibold text-[#16A34A]"
          >
            Rider Terms of Service
          </Text>{" "}
          and{" "}
          <Text
            onPress={() =>
              Alert.alert(
                "Data Privacy (RA 10173)",
                "Your ID, vehicle documents, and selfie are used strictly for rider verification and safety compliance under the Philippine Data Privacy Act.",
              )
            }
            className="font-poppins-semibold text-[#16A34A]"
          >
            Philippine Data Privacy Act (RA 10173)
          </Text>{" "}
          verification policy.
        </Text>
      </Pressable>
    </OnboardingShell>
  );
}
