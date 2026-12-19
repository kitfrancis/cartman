import { useRiderForm } from "@/lib/rider-onboard";
import { useRouter } from "expo-router";
import { Clock } from "lucide-react-native";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const DOCS = [
  "Driver's License",
  "Selfie with License",
  "Vehicle OR & CR",
  "Vehicle Photos",
  "NBI Clearance",
  "MTOP / TODA Permit",
];

export default function Status() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { form } = useRiderForm();

  return (
    <View className="flex-1 bg-slate-50">
      <View
        className="flex-row items-center gap-2 rounded-b-3xl bg-[#132A1F] px-4 pb-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Text className="font-poppins-bold text-base text-white">cartman</Text>
        <View className="rounded-md bg-amber-300 px-2 py-0.5">
          <Text className="font-poppins-bold text-[10px] text-amber-900">
            PENDING REVIEW
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerClassName="gap-3 p-4"
        showsVerticalScrollIndicator={false}
      >
        <View className="items-center gap-2 rounded-2xl border border-amber-200 bg-amber-50 p-4">
          <View className="h-12 w-12 items-center justify-center rounded-2xl bg-amber-100">
            <Clock size={24} color="#B45309" />
          </View>
          <Text className="font-poppins-bold text-lg text-slate-900">
            Application Under Review
          </Text>
          <Text className="text-center font-poppins text-xs text-slate-600">
            Usually takes <Text className="font-poppins-bold">24–48 hrs</Text>.
            Jobs, Earnings, and Profile unlock automatically once verified.
          </Text>
          <View className="w-full gap-1 rounded-xl bg-white p-3">
            <Text className="font-poppins text-xs text-slate-800">
              <Text className="font-poppins-bold">Applicant: </Text>
              {form.fullName || "—"}
            </Text>
            <Text className="font-poppins text-xs text-slate-800">
              <Text className="font-poppins-bold">Service: </Text>
              {form.service === "hatud" ? "Hatud + Pabakal" : "Pabakal"} (
              {form.vehicleType})
            </Text>
            <Text className="font-poppins text-xs text-slate-800">
              <Text className="font-poppins-bold">Plate / Body: </Text>
              {form.plate || "—"}
            </Text>
          </View>
        </View>

        <View className="gap-2 rounded-2xl bg-white p-4">
          <Text className="font-poppins-semibold text-[10px] uppercase text-slate-500">
            Submitted documents checklist
          </Text>
          {DOCS.filter(
            (d) => form.service === "hatud" || !d.startsWith("MTOP"),
          ).map((d) => (
            <View
              key={d}
              className="flex-row items-center justify-between border-b border-slate-100 py-2"
            >
              <Text className="font-poppins-medium text-sm text-slate-800">
                {d}
              </Text>
              <View className="rounded-full bg-amber-100 px-2.5 py-1">
                <Text className="font-poppins-bold text-[10px] text-amber-800">
                  Pending Review
                </Text>
              </View>
            </View>
          ))}
        </View>

        <Pressable
          onPress={() => router.replace("/(tabs)")}
          className="items-center rounded-full bg-[#1E6F3D] py-3.5 active:opacity-80"
        >
          <Text className="font-poppins-bold text-sm text-white">
            Back to Cartman
          </Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}
