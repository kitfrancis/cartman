import OnboardingShell, { Field } from "@/components/rider/OnboardingShell";
import { useRiderForm } from "@/lib/rider-onboard";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

const VEHICLES = {
  pabakal: ["Motorcycle", "Tricycle"],
  hatud: ["Tricycle", "Multicab/Jeep", "Sedan/Taxi"],
} as const;

const ABANTE = [500, 1000, 1500, 2000];

const SERVICES = [
  {
    key: "pabakal" as const,
    icon: "bag-handle-outline" as const,
    title: "Pabakal / Delivery",
    sub: "Motorcycle · E-bike",
  },
  {
    key: "hatud" as const,
    icon: "car-outline" as const,
    title: "Hatud + Pabakal",
    sub: "Tricycle · Jeep · Taxi",
  },
];

export default function Step2() {
  const router = useRouter();
  const { form, update } = useRiderForm();
  const valid = Boolean(form.plate.trim() && form.vehicleModel.trim());

  const pickService = (service: "pabakal" | "hatud") =>
    update({ service, vehicleType: VEHICLES[service][0] });

  return (
    <OnboardingShell
      step={2}
      title="Service & Vehicle"
      nextLabel="Continue to Documents"
      nextDisabled={!valid}
      onNext={() => router.push("/become-rider/documents")}
    >
      {/* Service Selection */}
      <View className="gap-2.5 rounded-[20px] bg-white p-4">
        <Text className="px-0.5 font-poppins-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
          Service Type
        </Text>
        <View className="flex-row gap-2.5">
          {SERVICES.map((item) => {
            const selected = form.service === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => pickService(item.key)}
                className={`flex-1 gap-2 rounded-[14px] p-3.5 active:opacity-80 ${
                  selected ? "bg-[#16A34A]/10" : "bg-[#F2F2F7]"
                }`}
                style={{
                  borderWidth: selected ? 1.5 : 0.5,
                  borderColor: selected ? "#16A34A" : "rgba(60, 60, 67, 0.08)",
                }}
              >
                <View className="flex-row items-center justify-between">
                  <View
                    className={`h-8 w-8 items-center justify-center rounded-[10px] ${
                      selected ? "bg-[#16A34A]" : "bg-white"
                    }`}
                  >
                    <Ionicons
                      name={item.icon}
                      size={16}
                      color={selected ? "#FFFFFF" : "#1C1C1E"}
                    />
                  </View>
                  {selected && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#16A34A"
                    />
                  )}
                </View>
                <View className="gap-0.5">
                  <Text className="font-poppins-semibold text-[13px] text-[#1C1C1E]">
                    {item.title}
                  </Text>
                  <Text className="font-poppins text-[11px] text-[#8E8E93]">
                    {item.sub}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Vehicle Details */}
      <View className="gap-3.5 rounded-[20px] bg-white p-4">
        <View className="gap-2">
          <Text className="px-0.5 font-poppins-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
            Vehicle Type
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {VEHICLES[form.service].map((v) => {
              const selected = form.vehicleType === v;
              return (
                <Pressable
                  key={v}
                  onPress={() => update({ vehicleType: v })}
                  className={`rounded-full px-4 py-2 active:opacity-80 ${
                    selected ? "bg-[#16A34A]" : "bg-[#F2F2F7]"
                  }`}
                >
                  <Text
                    className={`font-poppins-semibold text-[12px] ${
                      selected ? "text-white" : "text-[#1C1C1E]"
                    }`}
                  >
                    {v}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <Field
          label="Plate number or tricycle body / TODA no."
          value={form.plate}
          onChangeText={(t) => update({ plate: t })}
          placeholder="TODA Body #118"
        />

        <Field
          label="Vehicle make / model / color"
          value={form.vehicleModel}
          onChangeText={(t) => update({ vehicleModel: t })}
          placeholder="Honda TMX 125 · Green/White"
        />
      </View>

      {/* Max Abante */}
      <View className="gap-2.5 rounded-[20px] bg-white p-4">
        <View className="gap-0.5 px-0.5">
          <Text className="font-poppins-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
            Max Abante
          </Text>
          <Text className="font-poppins text-[12px] text-[#8E8E93]">
            Maximum cash-on-hand you can advance for Pabakal orders
          </Text>
        </View>

        <View className="flex-row gap-2">
          {ABANTE.map((a) => {
            const selected = form.maxAbante === a;
            return (
              <Pressable
                key={a}
                onPress={() => update({ maxAbante: a })}
                className={`flex-1 items-center rounded-[12px] py-2.5 active:opacity-80 ${
                  selected ? "bg-[#16A34A]/10" : "bg-[#F2F2F7]"
                }`}
                style={{
                  borderWidth: selected ? 1.5 : 0.5,
                  borderColor: selected ? "#16A34A" : "rgba(60, 60, 67, 0.08)",
                }}
              >
                <Text
                  className={`font-poppins-semibold text-[13px] ${
                    selected ? "text-[#16A34A]" : "text-[#1C1C1E]"
                  }`}
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  ₱{a.toLocaleString()}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    </OnboardingShell>
  );
}
