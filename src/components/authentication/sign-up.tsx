import { useSignUp } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import { useRef, useState, type ComponentRef } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const tap = () => {
  if (Platform.OS !== "web") void Haptics.selectionAsync();
};

const notify = (type: Haptics.NotificationFeedbackType) => {
  if (Platform.OS !== "web") void Haptics.notificationAsync(type);
};

export default function SignUp() {
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const otpRef = useRef<ComponentRef<typeof TextInput>>(null);
  const phoneRef = useRef<ComponentRef<typeof TextInput>>(null);
  const emailRef = useRef<ComponentRef<typeof TextInput>>(null);
  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const confirmRef = useRef<ComponentRef<typeof TextInput>>(null);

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
    !!email.trim() &&
    phone.length === 10 &&
    !!password &&
    !!confirm &&
    agreed &&
    !loading;

  const handleSignUp = async () => {
    if (!canSubmit) return;
    tap();
    setError("");

    if (password !== confirm) {
      notify(Haptics.NotificationFeedbackType.Error);
      return setError("Passwords don't match.");
    }

    const [firstName, ...rest] = fullName.trim().split(/\s+/);
    const lastName = rest.join(" ") || undefined;

    const res = await signUp.password({
      emailAddress: email.trim(),
      phoneNumber: `+63${phone}`,
      password,
      firstName,
      lastName,
    });
    if (res.error) {
      notify(Haptics.NotificationFeedbackType.Error);
      return setError(res.error.longMessage ?? res.error.message);
    }

    const send = await signUp.verifications.sendPhoneCode();
    if (send.error) {
      notify(Haptics.NotificationFeedbackType.Error);
      return setError(send.error.longMessage ?? send.error.message);
    }

    notify(Haptics.NotificationFeedbackType.Success);
    setPending(true);
  };

  const handleVerify = async () => {
    if (code.length < 6 || loading) return;
    tap();
    setError("");

    const res = await signUp.verifications.verifyPhoneCode({ code });
    if (res.error) {
      notify(Haptics.NotificationFeedbackType.Error);
      return setError(res.error.longMessage ?? res.error.message);
    }

    if (signUp.status === "complete") {
      notify(Haptics.NotificationFeedbackType.Success);
      await signUp.finalize({ navigate: () => router.replace("/(tabs)") });
    } else {
      setError(
        "Sign-up isn't complete yet. Check your Clerk dashboard settings.",
      );
    }
  };

  const resend = async () => {
    tap();
    setError("");
    const send = await signUp.verifications.sendPhoneCode();
    if (send.error) {
      notify(Haptics.NotificationFeedbackType.Error);
      setError(send.error.longMessage ?? send.error.message);
    } else {
      notify(Haptics.NotificationFeedbackType.Success);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      className="flex-1 bg-[#F2F2F7]"
    >
      {/* iOS Navigation Bar */}
      <View
        className="flex-row items-center justify-between px-4 pb-2"
        style={{ paddingTop: insets.top + 8 }}
      >
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back"
          onPress={() => {
            tap();
            if (pending) {
              setPending(false);
              setError("");
            } else {
              router.replace("/sign-in");
            }
          }}
          hitSlop={12}
          className="h-10 w-10 items-center justify-center rounded-full bg-white active:opacity-70"
          style={{
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 2,
          }}
        >
          <Ionicons name="chevron-back" size={22} color="#1C1C1E" />
        </Pressable>

        {!pending && (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap();
              router.replace("/(tabs)");
            }}
            hitSlop={12}
            className="rounded-full px-3 py-1.5 active:opacity-60"
          >
            <Text className="font-poppins-semibold text-sm text-[#1E6F3D]">
              Skip
            </Text>
          </Pressable>
        )}
      </View>

      <ScrollView
        className="flex-1"
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 12,
          paddingBottom: insets.bottom + 32,
          gap: 20,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* Brand Identity & Large Title */}
        <View className="items-center gap-3 pt-2">
          <View
            className="rounded-[22px] bg-white p-1.5"
            style={{
              shadowColor: "#000",
              shadowOpacity: 0.08,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 4 },
              elevation: 4,
            }}
          >
            {pending ? (
              <View className="h-16 w-16 items-center justify-center rounded-[18px] bg-[#1E6F3D]/10">
                <Ionicons
                  name="chatbubble-ellipses-outline"
                  size={30}
                  color="#1E6F3D"
                />
              </View>
            ) : (
              <Image
                source={require("@/assets/images/cartman.jpg")}
                className="h-16 w-16 rounded-[18px]"
              />
            )}
          </View>
          <View className="items-center gap-1">
            <Text className="font-poppins-bold text-[26px] tracking-tight text-slate-900">
              {pending ? "Verify your phone" : "Create account"}
            </Text>
            <Text className="text-center font-poppins text-[13px] text-slate-500">
              {pending
                ? `Enter the 6-digit code sent to +63 ${phone}`
                : "Start riding & ordering across San Jose"}
            </Text>
          </View>
        </View>

        {pending ? (
          /* OTP Verification View */
          <View className="gap-5">
            <Pressable
              onPress={() => otpRef.current?.focus()}
              className="flex-row justify-center gap-2.5"
            >
              {Array.from({ length: 6 }).map((_, i) => {
                const active = i === code.length;
                const filled = Boolean(code[i]);
                return (
                  <View
                    key={i}
                    className={`h-14 w-12 items-center justify-center rounded-[14px] border bg-white ${
                      active
                        ? "border-[#1E6F3D]"
                        : filled
                          ? "border-black/15"
                          : "border-black/[0.06]"
                    }`}
                    style={
                      active
                        ? {
                            shadowColor: "#1E6F3D",
                            shadowOpacity: 0.14,
                            shadowRadius: 6,
                            shadowOffset: { width: 0, height: 2 },
                            elevation: 2,
                          }
                        : undefined
                    }
                  >
                    <Text
                      className="font-poppins-bold text-2xl text-slate-900"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {code[i] ?? ""}
                    </Text>
                  </View>
                );
              })}
            </Pressable>

            <TextInput
              ref={otpRef}
              value={code}
              onChangeText={(t) => {
                setError("");
                setCode(t.replace(/\D/g, "").slice(0, 6));
              }}
              keyboardType="number-pad"
              textContentType="oneTimeCode"
              autoComplete="sms-otp"
              maxLength={6}
              autoFocus
              style={{
                position: "absolute",
                opacity: 0,
                height: 1,
                width: 1,
              }}
            />

            {!!error && (
              <View className="flex-row items-center gap-2 rounded-[12px] bg-[#FF3B30]/10 px-3.5 py-2.5">
                <Ionicons name="alert-circle" size={16} color="#FF3B30" />
                <Text className="flex-1 font-poppins-medium text-xs text-[#FF3B30]">
                  {error}
                </Text>
              </View>
            )}

            <Pressable
              accessibilityRole="button"
              onPress={handleVerify}
              disabled={code.length < 6 || loading}
              className={`items-center justify-center rounded-[14px] py-4 active:opacity-85 ${
                code.length === 6 && !loading ? "bg-[#1E6F3D]" : "bg-[#E5E5EA]"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text
                  className={`font-poppins-semibold text-[16px] ${
                    code.length === 6 ? "text-white" : "text-slate-400"
                  }`}
                >
                  Verify & Continue
                </Text>
              )}
            </Pressable>

            <Pressable
              accessibilityRole="button"
              onPress={resend}
              className="items-center py-1 active:opacity-70"
            >
              <Text className="font-poppins text-xs text-slate-500">
                Didn&apos;t receive the code?{" "}
                <Text className="font-poppins-semibold text-[#1E6F3D]">
                  Resend SMS
                </Text>
              </Text>
            </Pressable>
          </View>
        ) : (
          /* Registration Form */
          <>
            {/* iOS Segmented Control */}
            <View className="flex-row rounded-[12px] bg-[#E5E5EA]/90 p-[3px]">
              <Pressable
                accessibilityRole="button"
                onPress={() => {
                  tap();
                  router.replace("/sign-in");
                }}
                className="flex-1 items-center rounded-[9px] py-2 active:opacity-70"
              >
                <Text className="font-poppins-medium text-[13px] text-slate-500">
                  Sign In
                </Text>
              </Pressable>
              <View
                className="flex-1 items-center rounded-[9px] bg-white py-2"
                style={{
                  shadowColor: "#000",
                  shadowOpacity: 0.08,
                  shadowRadius: 3,
                  shadowOffset: { width: 0, height: 1 },
                  elevation: 2,
                }}
              >
                <Text className="font-poppins-semibold text-[13px] text-slate-900">
                  Create Account
                </Text>
              </View>
            </View>

            {/* Grouped Section 1: Personal Details */}
            <View className="gap-2">
              <Text className="px-2 font-poppins-semibold text-[11px] uppercase tracking-wider text-slate-400">
                Personal details
              </Text>
              <View className="overflow-hidden rounded-[18px] bg-white">
                {/* Full Name */}
                <View className="flex-row items-center px-4 py-1">
                  <Ionicons
                    name="person-outline"
                    size={18}
                    color="#8E8E93"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    value={fullName}
                    onChangeText={(t) => {
                      setError("");
                      setFullName(t);
                    }}
                    placeholder="Full name"
                    placeholderTextColor="#8E8E93"
                    autoCapitalize="words"
                    autoComplete="name"
                    returnKeyType="next"
                    onSubmitEditing={() => phoneRef.current?.focus()}
                    textAlignVertical="center"
                    className="flex-1 py-3.5 font-poppins text-[15px] text-slate-900"
                  />
                </View>

                <View className="ml-4 h-px bg-black/[0.06]" />

                {/* Phone */}
                <View className="flex-row items-center px-4 py-1">
                  <View className="flex-row items-center gap-1.5 pr-3">
                    <Text className="text-base">🇵🇭</Text>
                    <Text className="font-poppins-semibold text-[15px] text-slate-900">
                      +63
                    </Text>
                  </View>
                  <View className="h-5 w-px bg-black/[0.08]" />
                  <TextInput
                    ref={phoneRef}
                    value={phone}
                    onChangeText={(t) => {
                      setError("");
                      setPhone(t.replace(/\D/g, "").slice(0, 10));
                    }}
                    placeholder="917 123 4567"
                    placeholderTextColor="#8E8E93"
                    keyboardType="number-pad"
                    autoComplete="tel"
                    returnKeyType="next"
                    onSubmitEditing={() => emailRef.current?.focus()}
                    maxLength={10}
                    textAlignVertical="center"
                    className="flex-1 py-3.5 pl-3 font-poppins text-[15px] text-slate-900"
                  />
                  {phone.length === 10 && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#34C759"
                    />
                  )}
                </View>

                <View className="ml-4 h-px bg-black/[0.06]" />

                {/* Email */}
                <View className="flex-row items-center px-4 py-1">
                  <Ionicons
                    name="mail-outline"
                    size={18}
                    color="#8E8E93"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    ref={emailRef}
                    value={email}
                    onChangeText={(t) => {
                      setError("");
                      setEmail(t);
                    }}
                    placeholder="Email address"
                    placeholderTextColor="#8E8E93"
                    autoCapitalize="none"
                    keyboardType="email-address"
                    autoComplete="email"
                    returnKeyType="next"
                    onSubmitEditing={() => passwordRef.current?.focus()}
                    textAlignVertical="center"
                    className="flex-1 py-3.5 font-poppins text-[15px] text-slate-900"
                  />
                </View>
              </View>
            </View>

            {/* Grouped Section 2: Security */}
            <View className="gap-2">
              <Text className="px-2 font-poppins-semibold text-[11px] uppercase tracking-wider text-slate-400">
                Security
              </Text>
              <View className="overflow-hidden rounded-[18px] bg-white">
                {/* Password */}
                <View className="flex-row items-center px-4 py-1">
                  <Ionicons
                    name="lock-closed-outline"
                    size={18}
                    color="#8E8E93"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    ref={passwordRef}
                    value={password}
                    onChangeText={(t) => {
                      setError("");
                      setPassword(t);
                    }}
                    placeholder="Create a password"
                    placeholderTextColor="#8E8E93"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    returnKeyType="next"
                    onSubmitEditing={() => confirmRef.current?.focus()}
                    textAlignVertical="center"
                    className="flex-1 py-3.5 font-poppins text-[15px] text-slate-900"
                  />
                  <Pressable
                    accessibilityLabel={
                      showPassword ? "Hide password" : "Show password"
                    }
                    onPress={() => {
                      tap();
                      setShowPassword((s) => !s);
                    }}
                    hitSlop={10}
                    className="pl-2"
                  >
                    <Ionicons
                      name={showPassword ? "eye-off-outline" : "eye-outline"}
                      size={20}
                      color="#8E8E93"
                    />
                  </Pressable>
                </View>

                <View className="ml-4 h-px bg-black/[0.06]" />

                {/* Confirm Password */}
                <View className="flex-row items-center px-4 py-1">
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={18}
                    color="#8E8E93"
                    style={{ marginRight: 10 }}
                  />
                  <TextInput
                    ref={confirmRef}
                    value={confirm}
                    onChangeText={(t) => {
                      setError("");
                      setConfirm(t);
                    }}
                    placeholder="Confirm password"
                    placeholderTextColor="#8E8E93"
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    returnKeyType="done"
                    onSubmitEditing={handleSignUp}
                    textAlignVertical="center"
                    className="flex-1 py-3.5 font-poppins text-[15px] text-slate-900"
                  />
                  {!!confirm && confirm === password && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color="#34C759"
                    />
                  )}
                </View>
              </View>
            </View>

            {/* Terms Agreement */}
            <Pressable
              accessibilityRole="checkbox"
              accessibilityState={{ checked: agreed }}
              onPress={() => {
                tap();
                setAgreed((a) => !a);
              }}
              className="flex-row items-center gap-3 px-1"
            >
              <View
                className={`h-6 w-6 items-center justify-center rounded-md border ${
                  agreed
                    ? "border-[#1E6F3D] bg-[#1E6F3D]"
                    : "border-slate-300 bg-white"
                }`}
              >
                {agreed && <Ionicons name="checkmark" size={16} color="#fff" />}
              </View>
              <Text className="flex-1 font-poppins text-xs leading-5 text-slate-500">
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

            {/* Inline Error Alert */}
            {!!error && (
              <View className="flex-row items-center gap-2 rounded-[12px] bg-[#FF3B30]/10 px-3.5 py-2.5">
                <Ionicons name="alert-circle" size={16} color="#FF3B30" />
                <Text className="flex-1 font-poppins-medium text-xs text-[#FF3B30]">
                  {error}
                </Text>
              </View>
            )}

            {/* Primary CTA */}
            <Pressable
              accessibilityRole="button"
              onPress={handleSignUp}
              disabled={!canSubmit}
              className={`items-center justify-center rounded-[14px] py-4 active:opacity-85 ${
                canSubmit ? "bg-[#1E6F3D]" : "bg-[#E5E5EA]"
              }`}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text
                  className={`font-poppins-semibold text-[16px] ${
                    canSubmit ? "text-white" : "text-slate-400"
                  }`}
                >
                  Create Account
                </Text>
              )}
            </Pressable>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
