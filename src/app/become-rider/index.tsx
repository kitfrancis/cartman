import OnboardingShell, { Field } from "@/components/rider/OnboardingShell";
import { useRiderForm } from "@/lib/rider-onboard";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

function formatDate(t: string) {
  const d = t.replace(/\D/g, "").slice(0, 8);
  if (d.length > 4) return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
  if (d.length > 2) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return d;
}

function isAdult(s: string) {
  const m = s.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return false;
  const [, d, mo, y] = m;
  const b = new Date(+y, +mo - 1, +d);
  if (b.getMonth() !== +mo - 1) return false;
  const t = new Date();
  let age = t.getFullYear() - b.getFullYear();
  if (t < new Date(t.getFullYear(), b.getMonth(), b.getDate())) age--;
  return age >= 18;
}

export default function Step1() {
  const router = useRouter();
  const { form, update } = useRiderForm();

  const valid =
    form.phone.length === 10 &&
    form.fullName.trim().length > 2 &&
    isAdult(form.birthdate) &&
    form.barangay.trim().length > 0 &&
    form.emergencyContact.trim().length > 4 &&
    form.gcash.length === 11;

  return (
    <OnboardingShell
      step={1}
      title="Account & Personal Info"
      nextLabel="Continue to Step 2 →"
      nextDisabled={!valid}
      showBack={false}
      onNext={() => router.push("/become-rider/vehicle")}
    >
      <View className="gap-3 rounded-2xl bg-white p-4">
        <View className="gap-1">
          <Text className="font-poppins-semibold text-[10px] uppercase text-slate-500">
            Mobile number (+63)
          </Text>
          <View className="flex-row gap-2">
            <View className="flex-1 flex-row items-center gap-2 rounded-xl bg-slate-100 px-3">
              <Text className="font-poppins-medium text-sm text-slate-700">
                +63
              </Text>
              <View className="h-5 w-px bg-slate-300" />
              <Field
                label=""
                value={form.phone}
                onChangeText={(t) =>
                  update({ phone: t.replace(/\D/g, "").slice(0, 10) })
                }
                placeholder="917 123 4567"
                keyboardType="number-pad"
                maxLength={10}
              />
            </View>
            {/* TODO: wire to Clerk phone verification */}
            <Pressable className="items-center justify-center rounded-xl bg-[#132A1F] px-4 active:opacity-80">
              <Text className="font-poppins-bold text-xs text-white">
                Send OTP
              </Text>
            </Pressable>
          </View>
        </View>

        <Field
          label="Full legal name"
          value={form.fullName}
          onChangeText={(t) => update({ fullName: t })}
          placeholder="Juan dela Cruz"
        />
        <View className="flex-row gap-3">
          <View className="flex-1">
            <Field
              label="Birthdate (18+)"
              value={form.birthdate}
              onChangeText={(t) => update({ birthdate: formatDate(t) })}
              placeholder="DD/MM/YYYY"
              keyboardType="number-pad"
              maxLength={10}
            />
          </View>
          <View className="flex-1">
            <Field
              label="Home barangay"
              value={form.barangay}
              onChangeText={(t) => update({ barangay: t })}
              placeholder="Brgy. Funda-Dalipe"
            />
          </View>
        </View>
        <Field
          label="Emergency contact"
          value={form.emergencyContact}
          onChangeText={(t) => update({ emergencyContact: t })}
          placeholder="Name (0918 123 4567)"
        />
        <Field
          label="GCash number (payouts)"
          value={form.gcash}
          onChangeText={(t) =>
            update({ gcash: t.replace(/\D/g, "").slice(0, 11) })
          }
          placeholder="09171234567"
          keyboardType="number-pad"
          maxLength={11}
        />
      </View>
    </OnboardingShell>
  );
}
