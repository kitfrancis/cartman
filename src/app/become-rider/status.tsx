import { useRiderForm } from "@/lib/rider-onboard";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ShoppingCart } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function Status() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { form } = useRiderForm();

  const docs = [
    "Driver's License",
    "Selfie with License",
    "Vehicle OR & CR",
    "Vehicle Photos",
    `${form.clearanceType || "NBI"} Clearance`,
    ...(form.service === "hatud" ? ["MTOP / TODA Permit"] : []),
  ];

  const details = [
    { label: "Applicant", value: form.fullName || "—" },
    {
      label: "Service",
      value: `${form.service === "hatud" ? "Hatud + Pabakal" : "Pabakal"} · ${form.vehicleType}`,
    },
    { label: "Plate / Body", value: form.plate || "—" },
  ];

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
        </View>

        <View className="flex-row items-center gap-1.5 rounded-full bg-[#FF9500]/12 px-2.5 py-1">
          <View className="h-1.5 w-1.5 rounded-full bg-[#FF9500]" />
          <Text className="font-poppins-semibold text-[10px] tracking-wide text-[#B45309]">
            PENDING REVIEW
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerClassName="gap-3.5 px-4 pt-3.5 pb-6"
        showsVerticalScrollIndicator={false}
      >
        {/* Hero Status Card */}
        <View className="items-center gap-3 rounded-[20px] bg-white p-5">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-[#FF9500]/12">
            <Ionicons name="time-outline" size={28} color="#FF9500" />
          </View>

          <View className="items-center gap-1">
            <Text className="font-poppins-bold text-[18px] text-[#1C1C1E]">
              Application Under Review
            </Text>
            <Text className="px-2 text-center font-poppins text-[12px] leading-[18px] text-[#8E8E93]">
              Usually takes{" "}
              <Text className="font-poppins-semibold text-[#1C1C1E]">
                24–48 hrs
              </Text>
              . Jobs, Earnings, and Profile unlock automatically once verified.
            </Text>
          </View>

          {/* Applicant Summary */}
          <View className="mt-1 w-full overflow-hidden rounded-[14px] bg-[#F2F2F7]">
            {details.map((row, index) => (
              <View
                key={row.label}
                className="flex-row items-center justify-between px-3.5 py-2.5"
                style={
                  index === details.length - 1
                    ? undefined
                    : {
                        borderBottomWidth: 0.5,
                        borderBottomColor: "rgba(60, 60, 67, 0.1)",
                      }
                }
              >
                <Text className="font-poppins text-[12px] text-[#8E8E93]">
                  {row.label}
                </Text>
                <Text
                  numberOfLines={1}
                  className="max-w-[65%] font-poppins-semibold text-[12px] text-[#1C1C1E]"
                >
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Submitted Documents Checklist */}
        <View className="gap-2">
          <View className="flex-row items-center justify-between px-1">
            <Text className="font-poppins-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
              Submitted Documents
            </Text>
            <Text
              className="font-poppins-semibold text-[11px] text-[#8E8E93]"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {docs.length} items
            </Text>
          </View>

          <View className="overflow-hidden rounded-[20px] bg-white">
            {docs.map((doc, index) => {
              const isLast = index === docs.length - 1;
              return (
                <View
                  key={doc}
                  className="flex-row items-center justify-between px-4 py-3.5"
                  style={
                    isLast
                      ? undefined
                      : {
                          borderBottomWidth: 0.5,
                          borderBottomColor: "rgba(60, 60, 67, 0.12)",
                        }
                  }
                >
                  <View className="flex-row items-center gap-2.5">
                    <View className="h-8 w-8 items-center justify-center rounded-[9px] bg-[#F2F2F7]">
                      <Ionicons
                        name="document-text-outline"
                        size={16}
                        color="#636366"
                      />
                    </View>
                    <Text className="font-poppins-medium text-[14px] text-[#1C1C1E]">
                      {doc}
                    </Text>
                  </View>

                  <View className="rounded-full bg-[#FF9500]/12 px-2.5 py-1">
                    <Text className="font-poppins-semibold text-[10px] text-[#B45309]">
                      Pending
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      </ScrollView>

      {/* Bottom Action Bar */}
      <View
        className="bg-white/95 px-4 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 12) + 4,
          borderTopWidth: 0.5,
          borderTopColor: "rgba(60, 60, 67, 0.14)",
        }}
      >
        <Pressable
          onPress={() => router.replace("/(tabs)")}
          className="items-center justify-center rounded-[14px] bg-[#16A34A] py-3.5 active:opacity-85"
        >
          <Text className="font-poppins-semibold text-[15px] text-white">
            Back to Cartman
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
