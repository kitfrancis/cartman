import { useSignIn, useSSO } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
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

WebBrowser.maybeCompleteAuthSession();

const tap = () => {
  if (Platform.OS !== "web") void Haptics.selectionAsync();
};

export default function Login() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { startSSOFlow } = useSSO();

  const passwordRef = useRef<ComponentRef<typeof TextInput>>(null);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [ssoLoading, setSsoLoading] = useState(false);
  const [error, setError] = useState("");

  const loading = fetchStatus === "fetching";
  const canSubmit =
    phone.length === 10 && !!password && !loading && !ssoLoading;

  const signInWith = async (strategy: "oauth_google") => {
    tap();
    setError("");
    setSsoLoading(true);
    try {
      const result = await startSSOFlow({ strategy });
      const { createdSessionId, setActive } = result;
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        if (Platform.OS !== "web") {
          void Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          );
        }
        router.replace("/(tabs)");
      } else {
        console.log(
          "SSO result:",
          result.authSessionResult?.type,
          result.signIn?.status,
          result.signUp?.status,
          result.signUp?.missingFields,
        );
        setError(
          `Google sign-in didn't finish (${result.authSessionResult?.type ?? "no result"}).`,
        );
      }
    } catch (err) {
      setError("Couldn't sign in with Google. Please try again.");
      console.error(JSON.stringify(err, null, 2));
    } finally {
      setSsoLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!canSubmit) return;
    tap();
    setError("");
    const { error } = await signIn.password({
      phoneNumber: `+63${phone}`,
      password,
    });
    if (error) {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      }
      setError(error.longMessage ?? error.message);
      return;
    }
    if (signIn.status === "complete") {
      if (Platform.OS !== "web") {
        void Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      await signIn.finalize({
        navigate: () => router.replace("/(tabs)"),
      });
    } else {
      setError("Additional verification is required for this account.");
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
            router.back();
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
            <Image
              source={require("@/assets/images/cartman.jpg")}
              className="h-16 w-16 rounded-[18px]"
            />
          </View>
          <View className="items-center gap-1">
            <Text className="font-poppins-bold text-[26px] tracking-tight text-slate-900">
              Welcome back
            </Text>
            <Text className="text-center font-poppins text-[13px] text-slate-500">
              Food, Pabakal & Hatud rides across San Jose
            </Text>
          </View>
        </View>

        {/* iOS Segmented Control */}
        <View className="flex-row rounded-[12px] bg-[#E5E5EA]/90 p-[3px]">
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
              Sign In
            </Text>
          </View>
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              tap();
              router.replace("/sign-up");
            }}
            className="flex-1 items-center rounded-[9px] py-2 active:opacity-70"
          >
            <Text className="font-poppins-medium text-[13px] text-slate-500">
              Create Account
            </Text>
          </Pressable>
        </View>

        {/* Grouped Inset Form (iOS Settings / Apple ID style) */}
        <View className="gap-2">
          <View className="overflow-hidden rounded-[18px] bg-white">
            {/* Phone Row */}
            <View className="flex-row items-center px-4 py-1">
              <View className="flex-row items-center gap-1.5 pr-3">
                <Text className="text-base">🇵🇭</Text>
                <Text className="font-poppins-semibold text-[15px] text-slate-900">
                  +63
                </Text>
              </View>
              <View className="h-5 w-px bg-black/[0.08]" />
              <TextInput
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
                onSubmitEditing={() => passwordRef.current?.focus()}
                maxLength={10}
                textAlignVertical="center"
                className="flex-1 py-3.5 pl-3 font-poppins text-[15px] text-slate-900"
              />
              {phone.length === 10 && (
                <Ionicons name="checkmark-circle" size={18} color="#34C759" />
              )}
            </View>

            {/* Hairline Inset Divider */}
            <View className="ml-4 h-px bg-black/[0.06]" />

            {/* Password Row */}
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
                placeholder="Password"
                placeholderTextColor="#8E8E93"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
                returnKeyType="done"
                onSubmitEditing={handleLogin}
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
          </View>

          {/* Inline Error Alert */}
          {!!error && (
            <View className="flex-row items-center gap-2 rounded-[12px] bg-[#FF3B30]/10 px-3.5 py-2.5">
              <Ionicons name="alert-circle" size={16} color="#FF3B30" />
              <Text className="flex-1 font-poppins-medium text-xs text-[#FF3B30]">
                {error}
              </Text>
            </View>
          )}
        </View>

        {/* Primary CTA */}
        <Pressable
          accessibilityRole="button"
          onPress={handleLogin}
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
              Sign In
            </Text>
          )}
        </Pressable>

        {/* Divider */}
        <View className="flex-row items-center gap-3">
          <View className="h-px flex-1 bg-black/[0.08]" />
          <Text className="font-poppins-medium text-xs text-slate-400">or</Text>
          <View className="h-px flex-1 bg-black/[0.08]" />
        </View>

        {/* Google SSO Button */}
        <Pressable
          accessibilityRole="button"
          disabled={ssoLoading || loading}
          onPress={() => signInWith("oauth_google")}
          className="flex-row items-center justify-center gap-2.5 rounded-[14px] bg-white py-3.5 active:opacity-80"
          style={{
            shadowColor: "#000",
            shadowOpacity: 0.04,
            shadowRadius: 6,
            shadowOffset: { width: 0, height: 2 },
            elevation: 1,
          }}
        >
          {ssoLoading ? (
            <ActivityIndicator size="small" color="#1C1C1E" />
          ) : (
            <>
              <Ionicons name="logo-google" size={18} color="#EA4335" />
              <Text className="font-poppins-semibold text-[15px] text-slate-900">
                Continue with Google
              </Text>
            </>
          )}
        </Pressable>

        {/* Footnote (iOS Grouped Footer Style) */}
        <Text className="px-2 text-center font-poppins text-xs leading-5 text-slate-400">
          Hatud places are saved on this device. Sign in to sync your orders and
          rewards.
        </Text>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
