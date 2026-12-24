import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

export type RiderStatus = "none" | "pending" | "approved" | "rejected";

const CONTENT = {
  none: {
    icon: "bicycle" as const,
    accent: "#16A34A",
    title: "Earn with Cartman",
    sub: "Deliver orders and Hatud rides in San Jose.",
    button: "Become a Rider",
    href: "/become-rider",
  },
  pending: {
    icon: "time-outline" as const,
    accent: "#FF9500",
    title: "Application under review",
    sub: "We're checking your documents. This usually takes 24–48 hrs.",
    button: "View Status",
    href: "/become-rider/status",
  },
  approved: {
    icon: "checkmark-circle-outline" as const,
    accent: "#34C759",
    title: "You're an approved rider",
    sub: "Go online to start receiving delivery jobs.",
    button: "Switch to Rider Mode",
    href: "/(rider)/(tabs)",
  },
  rejected: {
    icon: "alert-circle-outline" as const,
    accent: "#FF3B30",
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
    <View className="rounded-[20px] bg-[#132A1F] p-4">
      <View className="flex-row items-center gap-3">
        <View
          className="h-10 w-10 items-center justify-center rounded-[12px]"
          style={{ backgroundColor: `${c.accent}26` }}
        >
          <Ionicons name={c.icon} size={20} color={c.accent} />
        </View>
        <View className="flex-1">
          <Text className="font-poppins-bold text-[15px] text-white">
            {c.title}
          </Text>
          <Text className="mt-0.5 font-poppins text-[12px] leading-[17px] text-white/75">
            {c.sub}
          </Text>
        </View>
      </View>

      <Pressable
        onPress={() => router.push(c.href as any)}
        className="mt-3.5 flex-row items-center justify-center gap-1.5 rounded-[12px] bg-[#16A34A] py-3 active:opacity-85"
      >
        <Text className="font-poppins-semibold text-[13px] text-white">
          {c.button}
        </Text>
        <Ionicons name="arrow-forward" size={15} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}
