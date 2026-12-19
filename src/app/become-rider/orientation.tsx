import OnboardingShell from "@/components/rider/onBoardingShell";
import { useRouter } from "expo-router";
import { Check } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

const RULES = [
  {
    t: "Pabakal Scale & Receipt Photos",
    d: "Always snap the digital scale weight and paper receipt before starting delivery.",
  },
  {
    t: "Transparent Pricing",
    d: "Never charge extra off-app fees; collect only the app-verified receipt + delivery fee.",
  },
  {
    t: "5-Minute No-Show & Cancel-Lock",
    d: "Customer self-cancel locks once you start buying; use the 5-min timer if unreachable.",
  },
  {
    t: "DICT PEMEDES & Road Safety",
    d: "Wear helmets/gear and comply with San Jose municipal traffic & PEMEDES rules.",
  },
];

export default function Step4() {
  const router = useRouter();
  const [acked, setAcked] = useState<boolean[]>(RULES.map(() => false));
  const [agree, setAgree] = useState(false);
  const valid = acked.every(Boolean) && agree;

  const submit = async () => {
    // TODO: upload docs + call convex riders.apply with the form
    router.replace("/become-rider/status");
  };

  return (
    <OnboardingShell
      step={4}
      title="Orientation & Rules"
      nextLabel="Submit Application ✓"
      nextDisabled={!valid}
      onNext={submit}
    >
      {RULES.map((r, i) => (
        <Pressable
          key={r.t}
          onPress={() => setAcked((a) => a.map((v, j) => (j === i ? !v : v)))}
          className={`flex-row gap-3 rounded-2xl border p-4 ${
            acked[i]
              ? "border-[#1E6F3D] bg-green-50"
              : "border-transparent bg-white"
          }`}
        >
          <View
            className={`h-6 w-6 items-center justify-center rounded-full ${
              acked[i] ? "bg-[#1E6F3D]" : "bg-slate-200"
            }`}
          >
            {acked[i] ? (
              <Check size={14} color="#fff" />
            ) : (
              <Text className="font-poppins-bold text-xs text-slate-500">
                {i + 1}
              </Text>
            )}
          </View>
          <View className="flex-1">
            <Text className="font-poppins-bold text-sm text-slate-900">
              {i + 1}. {r.t}
            </Text>
            <Text className="font-poppins text-xs text-slate-600">{r.d}</Text>
          </View>
        </Pressable>
      ))}

      <Pressable
        onPress={() => setAgree((a) => !a)}
        className="flex-row items-center gap-3 rounded-2xl bg-white p-4"
      >
        <View
          className={`h-5 w-5 items-center justify-center rounded border ${
            agree ? "border-[#1E6F3D] bg-[#1E6F3D]" : "border-slate-400"
          }`}
        >
          {agree && <Check size={12} color="#fff" />}
        </View>
        <Text className="flex-1 font-poppins text-xs text-slate-700">
          I agree to Cartman's{" "}
          <Text className="font-poppins-bold">Rider Terms of Service</Text> and{" "}
          <Text className="font-poppins-bold">
            Philippine Data Privacy Act (RA 10173)
          </Text>{" "}
          verification policy.
        </Text>
      </Pressable>
    </OnboardingShell>
  );
}
