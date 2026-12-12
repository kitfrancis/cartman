import { useSignUp } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

export default function SignUp() {
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const otpRef = useRef<ComponentRef<typeof TextInput>>(null);

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const loading = fetchStatus === "fetching";
  const canSubmit =
    !!fullName.trim() &&
    !!email &&
    phone.length === 10 &&
    !!password &&
    !!confirm &&
    agreed;

  const handleSignUp = async () => {
    setError("");
    if (password !== confirm) return setError("Passwords don't match.");

    const [firstName, ...rest] = fullName.trim().split(/\s+/);
    const lastName = rest.join(" ") || undefined;

    const res = await signUp.password({
      emailAddress: email.trim(),
      phoneNumber: `+63${phone}`,
      password,
      firstName,
      lastName,
    });
    if (res.error) return setError(res.error.longMessage ?? res.error.message);

    const send = await signUp.verifications.sendPhoneCode();
    if (send.error)
      return setError(send.error.longMessage ?? send.error.message);
    setPending(true);
  };

  const handleVerify = async () => {
    setError("");
    const res = await signUp.verifications.verifyPhoneCode({ code });
    if (res.error) return setError(res.error.longMessage ?? res.error.message);

    if (signUp.status === "complete") {
      await signUp.finalize({ navigate: () => router.replace("/(tabs)") });
    } else {
      setError(
        "Sign-up isn't complete yet. Check your Clerk dashboard settings.",
      );
    }
  };

  const resend = async () => {
    setError("");
    const send = await signUp.verifications.sendPhoneCode();
    if (send.error) setError(send.error.longMessage ?? send.error.message);
  };

  const inputWrap = "flex-row items-center gap-2 rounded-xl bg-slate-100 px-3";
  const inputText = "flex-1 py-3 text-sm font-poppins text-slate-900";

  return (
    <ScrollView
      className="flex-1 bg-slate-50"
      contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
    >
      {/* header */}
      <View
        className="bg-[#132A1F] rounded-b-3xl px-5 pb-6 gap-4"
        style={{ paddingTop: insets.top + 12 }}
      >
        <Pressable
          onPress={() =>
            pending ? setPending(false) : router.replace("/sign-in")
          }
          className="flex-row items-center gap-1 self-start rounded-full bg-white/10 px-3 py-1.5 active:opacity-80"
        >
          <Ionicons name="arrow-back" size={16} color="#E2E8F0" />
          <Text className="text-xs font-poppins-semibold text-slate-200">
            Back
          </Text>
        </Pressable>

        <View className="flex-row items-center gap-3">
          <Image
            source={require("@/assets/images/cartman.jpg")}
            className="w-12 h-12 rounded-full"
          />
          <View className="flex-1">
            <Text className="text-xs font-poppins-semibold text-[#8CE052] uppercase">
              {pending ? "Verification" : "Cartman account"}
            </Text>
            <Text className="text-xl font-poppins-bold text-slate-100">
              {pending ? "Verify your phone" : "Create Account"}
            </Text>
            <Text className="text-xs font-poppins text-slate-300">
              {pending
                ? "Enter the 6-digit code"
                : "Start riding & ordering in San Jose"}
            </Text>
          </View>
        </View>
      </View>

      <View className="px-5 pt-5 gap-4">
        <View className="rounded-3xl bg-white p-4 gap-3 border border-slate-200">
          {pending ? (
            <>
              <View className="items-center gap-2 py-2">
                <View className="h-14 w-14 items-center justify-center rounded-full bg-green-50">
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={28}
                    color="#1E6F3D"
                  />
                </View>
                <Text className="text-center text-sm font-poppins text-slate-600">
                  We sent a code via SMS to{"\n"}
                  <Text className="font-poppins-semibold text-slate-900">
                    +63 {phone}
                  </Text>
                </Text>
              </View>

              <Pressable
                onPress={() => otpRef.current?.focus()}
                className="flex-row justify-center gap-2"
              >
                {Array.from({ length: 6 }).map((_, i) => (
                  <View
                    key={i}
                    className={`h-12 w-11 items-center justify-center rounded-xl border ${
                      i === code.length
                        ? "border-[#1E6F3D] bg-green-50"
                        : "border-slate-300 bg-white"
                    }`}
                  >
                    <Text className="text-xl font-poppins-bold text-slate-900">
                      {code[i] ?? ""}
                    </Text>
                  </View>
                ))}
              </Pressable>
              <TextInput
                ref={otpRef}
                value={code}
                onChangeText={(t) => setCode(t.replace(/\D/g, "").slice(0, 6))}
                keyboardType="number-pad"
                maxLength={6}
                autoFocus
                style={{
                  position: "absolute",
                  opacity: 0,
                  height: 1,
                  width: 1,
                }}
              />

              <Pressable onPress={resend} className="items-center py-1">
                <Text className="text-xs font-poppins text-slate-500">
                  Didn't receive the code?{" "}
                  <Text className="font-poppins-semibold text-[#1E6F3D]">
                    Resend
                  </Text>
                </Text>
              </Pressable>
            </>
          ) : (
            <>
              {/* full name */}
              <View className="gap-1">
                <Text className="text-xs font-poppins-semibold text-slate-800">
                  Full Name
                </Text>
                <View className={inputWrap}>
                  <Ionicons name="person-outline" size={16} color="#64748B" />
                  <TextInput
                    value={fullName}
                    onChangeText={setFullName}
                    placeholder="Juan dela Cruz"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="words"
                    autoComplete="name"
                    className={inputText}
                  />
                </View>
              </View>

              {/* phone */}
              <View className="gap-1">
                <Text className="text-xs font-poppins-semibold text-slate-800">
                  Phone Number
                </Text>
                <View className={inputWrap}>
                  <Text className="text-sm font-poppins-medium text-slate-700">
                    🇵🇭 +63
                  </Text>
                  <View className="h-5 w-px bg-slate-300" />
                  <TextInput
                    value={phone}
                    onChangeText={(t) =>
                      setPhone(t.replace(/\D/g, "").slice(0, 10))
                    }
                    placeholder="917 123 4567"
                    placeholderTextColor="#94A3B8"
                    keyboardType="number-pad"
                    autoComplete="tel"
                    maxLength={10}
                    className={inputText}
                  />
                </View>
              </View>

              {/* email */}
              <View className="gap-1">
                <Text className="text-xs font-poppins-semibold text-slate-800">
                  Email Address
                </Text>
                <View className={inputWrap}>
                  <Ionicons name="mail-outline" size={16} color="#64748B" />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="you@email.com"
                    placeholderTextColor="#94A3B8"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                    className={inputText}
                  />
                </View>
              </View>

              {/* password */}
              <View className="gap-1">
                <Text className="text-xs font-poppins-semibold text-slate-800">
                  Password
                </Text>
                <View className={inputWrap}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={16}
                    color="#64748B"
                  />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Create a password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    className={inputText}
                  />
                  <Pressable
                    onPress={() => setShowPassword((s) => !s)}
                    hitSlop={8}
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={18}
                      color="#64748B"
                    />
                  </Pressable>
                </View>
              </View>

              {/* confirm */}
              <View className="gap-1">
                <Text className="text-xs font-poppins-semibold text-slate-800">
                  Confirm Password
                </Text>
                <View className={inputWrap}>
                  <Ionicons
                    name="lock-closed-outline"
                    size={16}
                    color="#64748B"
                  />
                  <TextInput
                    value={confirm}
                    onChangeText={setConfirm}
                    placeholder="Repeat your password"
                    placeholderTextColor="#94A3B8"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    className={inputText}
                  />
                </View>
              </View>

              {/* terms */}
              <Pressable
                onPress={() => setAgreed((a) => !a)}
                className="flex-row items-center gap-2 py-1"
              >
                <Ionicons
                  name={agreed ? "checkbox" : "square-outline"}
                  size={20}
                  color={agreed ? "#1E6F3D" : "#94A3B8"}
                />
                <Text className="flex-1 text-xs font-poppins text-slate-600">
                  I agree to the{" "}
                  <Text className="font-poppins-semibold text-[#1E6F3D]">
                    Terms of Service
                  </Text>{" "}
                  &{" "}
                  <Text className="font-poppins-semibold text-[#1E6F3D]">
                    Privacy Policy
                  </Text>
                </Text>
              </Pressable>
            </>
          )}

          {!!error && (
            <Text className="text-xs font-poppins text-red-600">{error}</Text>
          )}

          <Pressable
            onPress={pending ? handleVerify : handleSignUp}
            disabled={
              pending ? code.length < 6 || loading : !canSubmit || loading
            }
            className={`items-center rounded-xl py-3.5 active:opacity-80 ${
              (pending ? code.length === 6 : canSubmit) && !loading
                ? "bg-[#1E6F3D]"
                : "bg-slate-300"
            }`}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-base font-poppins-bold text-white">
                {pending ? "Verify & Continue" : "Create Account"}
              </Text>
            )}
          </Pressable>
        </View>

        {!pending && (
          <Pressable
            onPress={() => router.replace("/sign-in")}
            className="items-center py-2"
          >
            <Text className="text-sm font-poppins text-slate-600">
              Already have an account?{" "}
              <Text className="font-poppins-semibold text-[#1E6F3D]">
                Sign in
              </Text>
            </Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}
