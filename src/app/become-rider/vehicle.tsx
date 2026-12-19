import OnboardingShell, { Field } from "@/components/rider/OnboardingShell";
import { useRiderForm } from "@/lib/rider-onboard";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

const VEHICLES = {
  pabakal: ["Motorcycle", "E-bike"],
  hatud: ["Tricycle", "Multicab/Jeep", "Sedan/Taxi"],
} as const;
const ABANTE = [500, 1000, 1500, 2000];

export default function Step2() {
  const router = useRouter();
  const { form, update } = useRiderForm();
  const valid = form.plate.trim() && form.vehicleModel.trim();

  const pickService = (service: "pabakal" | "hatud") =>
    update({ service, vehicleType: VEHICLES[service][0] });

  return (
    <OnboardingShell
      step={2}
      title="Service & Vehicle"
      nextLabel="Continue to Documents →"
      nextDisabled={!valid}
      onNext={() => router.push("/become-rider/documents")}
    >
      <View className="gap-3 rounded-2xl bg-white p-4">
        <View className="flex-row gap-3">
          {(
            [
              ["pabakal", "Pabakal / Delivery", "Motorcycle / E-bike"],
              ["hatud", "Hatud + Pabakal", "Tricycle / Jeep / Taxi"],
            ] as const
          ).map(([key, title, sub]) => (
            <Pressable
              key={key}
              onPress={() => pickService(key)}
              className={`flex-1 gap-1 rounded-xl border p-3 active:opacity-80 ${
                form.service === key
                  ? "border-[#1E6F3D] bg-green-50"
                  : "border-slate-200 bg-white"
              }`}
            >
              <Text className="font-poppins-bold text-sm text-slate-900">
                {title}
              </Text>
              <Text className="font-poppins text-[11px] text-slate-500">
                {sub}
              </Text>
            </Pressable>
          ))}
        </View>

        <View className="gap-1.5">
          <Text className="font-poppins-semibold text-[10px] uppercase text-slate-500">
            Vehicle type
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {VEHICLES[form.service].map((v) => (
              <Pressable
                key={v}
                onPress={() => update({ vehicleType: v })}
                className={`rounded-full px-4 py-2 ${
                  form.vehicleType === v ? "bg-[#132A1F]" : "bg-slate-100"
                }`}
              >
                <Text
                  className={`font-poppins-semibold text-xs ${
                    form.vehicleType === v ? "text-white" : "text-slate-700"
                  }`}
                >
                  {v}
                </Text>
              </Pressable>
            ))}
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

        <View className="gap-1.5">
          <Text className="font-poppins-semibold text-[10px] uppercase text-slate-500">
            Max Abante (cash-on-hand limit)
          </Text>
          <View className="flex-row gap-2">
            {ABANTE.map((a) => (
              <Pressable
                key={a}
                onPress={() => update({ maxAbante: a })}
                className={`flex-1 items-center rounded-xl border py-2.5 ${
                  form.maxAbante === a
                    ? "border-[#1E6F3D] bg-green-50"
                    : "border-slate-200 bg-slate-50"
                }`}
              >
                <Text
                  className={`font-poppins-bold text-xs ${
                    form.maxAbante === a ? "text-[#1E6F3D]" : "text-slate-800"
                  }`}
                >
                  ₱{a}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>
      </View>
    </OnboardingShell>
  );
}
