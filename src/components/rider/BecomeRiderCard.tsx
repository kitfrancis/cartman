import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

export type RiderStatus = "none" | "pending" | "approved" | "rejected";

const CONTENT = {
  none: {
    icon: "bicycle",
    title: "Earn with Cartman",
    sub: "Deliver orders and Hatud rides in San Jose.",
    button: "Become a rider",
    href: "/become-rider",
  },
  pending: {
    icon: "time-outline",
    title: "Application under review",
    sub: "We are checking your documents. This usually takes 24–48 hrs.",
    button: "View status",
    href: "/become-rider/status",
  },
  approved: {
    icon: "checkmark-circle-outline",
    title: "You are an approved rider",
    sub: "Go online to start receiving delivery jobs.",
    button: "Switch to rider mode",
    href: "/(rider)/(tabs)",
  },
  rejected: {
    icon: "alert-circle-outline",
    title: "Application not approved",
    sub: "Check the reason and reapply.",
    button: "Reapply",
    href: "/become-rider/status",
  },
} as const;

export default function BecomeRiderCard({ status }: { status: RiderStatus }) {
  const router = useRouter();
  const c = CONTENT[status];

  return (
    <View className="rounded-2xl bg-[#132A1F] p-4">
      <View className="mb-1 flex-row items-center gap-2">
        <Ionicons name={c.icon} size={20} color="#8CE052" />
        <Text className="font-poppins-bold text-base text-white">
          {c.title}
        </Text>
      </View>
      <Text className="mb-3 font-poppins text-xs text-slate-300">{c.sub}</Text>
      <Pressable
        onPress={() => router.push(c.href as any)}
        className="flex-row items-center gap-1.5 self-start rounded-xl bg-[#8CE052] px-4 py-2.5 active:opacity-80"
      >
        <Text className="font-poppins-semibold text-sm text-[#132A1F]">
          {c.button}
        </Text>
        <Ionicons name="arrow-forward" size={16} color="#132A1F" />
      </Pressable>
    </View>
  );
}
