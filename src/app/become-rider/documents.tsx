import OnboardingShell from "@/components/rider/OnboardingShell";
import { useRiderForm, type DocKey } from "@/lib/rider-onboard";
import { useRouter } from "expo-router";
import { Camera, Check } from "lucide-react-native";
import { Pressable, Text, View } from "react-native";

function CaptureButton({
  done,
  onPress,
}: {
  done: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`flex-row items-center gap-1.5 rounded-full px-4 py-2 active:opacity-80 ${
        done ? "bg-[#1E6F3D]" : "bg-[#132A1F]"
      }`}
    >
      {done ? (
        <Check size={14} color="#fff" />
      ) : (
        <Camera size={14} color="#fff" />
      )}
      <Text className="font-poppins-bold text-xs text-white">
        {done ? "Retake" : "Capture"}
      </Text>
    </Pressable>
  );
}

export default function Step3() {
  const router = useRouter();
  const { form, update } = useRiderForm();
  const isHatud = form.service === "hatud";

  const capture = async (key: DocKey) => {
    try {
      const ImagePicker = await import("expo-image-picker");
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return;
      const res = await ImagePicker.launchCameraAsync({ quality: 0.6 });
      if (!res.canceled) {
        update({ docs: { ...form.docs, [key]: res.assets[0].uri } });
      }
    } catch (e) {
      console.warn("Camera not available in this build", e);
    }
  };

  const required: DocKey[] = [
    "license",
    "selfie",
    "orcr",
    "vehiclePhotos",
    "clearance",
    ...(isHatud ? (["mtop"] as DocKey[]) : []),
  ];
  const valid = required.every((k) => !!form.docs[k]);

  const rows: { key: DocKey; title: string; hint: string }[] = [
    {
      key: "license",
      title: "Valid Driver's License (Front & Back)",
      hint: "Professional License Required",
    },
    {
      key: "selfie",
      title: "Selfie Holding Driver's License",
      hint: "Face & ID text must be readable",
    },
    {
      key: "orcr",
      title: "Latest Vehicle OR & CR",
      hint: "Matches entered plate / body #",
    },
    {
      key: "vehiclePhotos",
      title: "Vehicle Photos (Front, Side, Back)",
      hint: "Plate / TODA body # clearly visible",
    },
  ];

  return (
    <OnboardingShell
      step={3}
      title="Document Upload"
      nextLabel="Continue to Orientation →"
      nextDisabled={!valid}
      onNext={() => router.push("/become-rider/orientation")}
    >
      <Text className="font-poppins-semibold text-[10px] uppercase text-slate-500">
        Camera-first upload
      </Text>

      {rows.map((r) => (
        <View
          key={r.key}
          className="flex-row items-center gap-3 rounded-2xl bg-white p-4"
        >
          <View className="flex-1">
            <Text className="font-poppins-bold text-sm text-slate-900">
              {r.title}
            </Text>
            <Text className="font-poppins-medium text-xs text-[#1E6F3D]">
              {r.hint}
            </Text>
          </View>
          <CaptureButton
            done={!!form.docs[r.key]}
            onPress={() => capture(r.key)}
          />
        </View>
      ))}

      <Pressable
        onPress={() => update({ notInMyName: !form.notInMyName })}
        className="flex-row items-center justify-between rounded-2xl bg-white p-4"
      >
        <Text className="font-poppins-bold text-sm text-slate-900">
          Vehicle is not in my name
        </Text>
        <View
          className={`h-5 w-5 items-center justify-center rounded border ${
            form.notInMyName
              ? "border-[#1E6F3D] bg-[#1E6F3D]"
              : "border-slate-400"
          }`}
        >
          {form.notInMyName && <Check size={12} color="#fff" />}
        </View>
      </Pressable>

      <View className="gap-3 rounded-2xl bg-white p-4">
        <Text className="font-poppins-bold text-sm text-slate-900">
          Background Clearance
        </Text>
        <View className="flex-row gap-2 rounded-xl bg-slate-100 p-1">
          {(["NBI", "Police", "Barangay"] as const).map((c) => (
            <Pressable
              key={c}
              onPress={() => update({ clearanceType: c })}
              className={`flex-1 items-center rounded-lg py-2 ${
                form.clearanceType === c ? "bg-[#132A1F]" : ""
              }`}
            >
              <Text
                className={`font-poppins-semibold text-xs ${
                  form.clearanceType === c ? "text-white" : "text-slate-600"
                }`}
              >
                {c}
              </Text>
            </Pressable>
          ))}
        </View>
        <View className="flex-row items-center justify-between">
          <Text className="font-poppins-medium text-xs text-[#1E6F3D]">
            Tap to capture {form.clearanceType} Clearance
          </Text>
          <CaptureButton
            done={!!form.docs.clearance}
            onPress={() => capture("clearance")}
          />
        </View>
      </View>

      {isHatud && (
        <View className="flex-row items-center gap-3 rounded-2xl border border-green-200 bg-white p-4">
          <View className="flex-1">
            <Text className="font-poppins-bold text-sm text-slate-900">
              MTOP / TODA ID
            </Text>
            <Text className="font-poppins-medium text-xs text-[#1E6F3D]">
              Required for Hatud passenger trips
            </Text>
          </View>
          <CaptureButton
            done={!!form.docs.mtop}
            onPress={() => capture("mtop")}
          />
        </View>
      )}
    </OnboardingShell>
  );
}
