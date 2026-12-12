import { useSignIn, useSSO } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import * as AuthSession from "expo-auth-session";
import { useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useState } from "react";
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
WebBrowser.maybeCompleteAuthSession();

export default function Login() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { startSSOFlow } = useSSO();

  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const loading = fetchStatus === "fetching";
  const canSubmit = phone.length === 10 && !!password && !loading;

  const signInWith = async (strategy: "oauth_google" | "oauth_facebook") => {
    setError("");
    try {
      const redirectUrl = AuthSession.makeRedirectUri({
        scheme: "cartman",
        path: "sso-callback",
      });

      const { createdSessionId, setActive } = await startSSOFlow({
        strategy,
        redirectUrl,
      });
      if (createdSessionId && setActive) {
        await setActive({ session: createdSessionId });
        router.replace("/(tabs)");
      }
    } catch (err) {
      setError("Couldn't sign in. Please try again.");
      console.error(JSON.stringify(err, null, 2));
    }
  };

  const handleLogin = async () => {
    setError("");
    const { error } = await signIn.password({
      phoneNumber: `+63${phone}`,
      password,
    });
    if (error) {
      setError(error.longMessage ?? error.message);
      return;
    }
    if (signIn.status === "complete") {
      await signIn.finalize({
        navigate: () => router.replace("/(tabs)"),
      });
    } else {
      setError("Additional verification is required for this account.");
    }
  };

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
          onPress={() => router.back()}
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
              Cartman account
            </Text>
            <Text className="text-xl font-poppins-bold text-slate-100">
              Sign in to continue
            </Text>
            <Text className="text-xs font-poppins text-slate-300">
              Food, Pabakal & Hatud rides across San Jose
            </Text>
          </View>
        </View>
      </View>

      <View className="px-5 pt-5 gap-4">
        {/* info */}
        <View className="rounded-2xl border border-green-200 bg-green-50 px-4 py-3">
          <Text className="text-xs font-poppins-medium text-slate-700">
            Hatud places are saved on this device. Sign in to access your orders
            and rewards.
          </Text>
        </View>

        {/* card */}
        <View className="rounded-3xl bg-white p-4 gap-3 border border-slate-200">
          {/* social */}
          <Pressable
            onPress={() => signInWith("oauth_google")}
            className="flex-row items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 active:opacity-80"
          >
            <Ionicons name="logo-google" size={18} color="#EA4335" />
            <Text className="text-sm font-poppins-semibold text-slate-900">
              Continue with Google
            </Text>
          </Pressable>

          <Pressable
            onPress={() => signInWith("oauth_facebook")}
            className="flex-row items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white py-3 active:opacity-80"
          >
            <Ionicons name="logo-facebook" size={18} color="#1877F2" />
            <Text className="text-sm font-poppins-semibold text-slate-900">
              Continue with Facebook
            </Text>
          </Pressable>

          {/* divider */}
          <View className="flex-row items-center gap-3 py-1">
            <View className="h-px flex-1 bg-slate-200" />
            <Text className="text-[10px] font-poppins-semibold text-slate-500 uppercase">
              Or use phone
            </Text>
            <View className="h-px flex-1 bg-slate-200" />
          </View>

          {/* tabs */}
          <View className="flex-row rounded-xl bg-slate-100 p-1">
            <View className="flex-1 items-center rounded-lg bg-[#132A1F] py-2.5">
              <Text className="text-sm font-poppins-bold text-[#8CE052]">
                Sign In
              </Text>
            </View>
            <Pressable
              onPress={() => router.replace("/sign-up")}
              className="flex-1 items-center py-2.5"
            >
              <Text className="text-sm font-poppins-semibold text-slate-500">
                Create Account
              </Text>
            </Pressable>
          </View>

          {/* phone */}
          <View className="gap-1">
            <Text className="text-xs font-poppins-semibold text-slate-800">
              Phone Number
            </Text>
            <View className="flex-row items-center gap-2 rounded-xl bg-slate-100 px-3">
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
                textAlignVertical="center"
                className="flex-1 py-3 text-sm font-poppins text-slate-900"
              />
            </View>
          </View>

          {/* password */}
          <View className="gap-1">
            <Text className="text-xs font-poppins-semibold text-slate-800">
              Password
            </Text>
            <View className="flex-row items-center rounded-xl bg-slate-100 px-3">
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Your password"
                placeholderTextColor="#94A3B8"
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoComplete="password"
                textAlignVertical="center"
                className="flex-1 py-3 text-sm font-poppins text-slate-900"
              />
              <Pressable onPress={() => setShowPassword((s) => !s)} hitSlop={8}>
                <Ionicons
                  name={showPassword ? "eye-off-outline" : "eye-outline"}
                  size={18}
                  color="#64748B"
                />
              </Pressable>
            </View>
          </View>

          {!!error && (
            <Text className="text-xs font-poppins text-red-600">{error}</Text>
          )}

          <Pressable
            onPress={handleLogin}
            disabled={!canSubmit}
            className={`items-center rounded-xl py-3.5 active:opacity-80 ${
              canSubmit ? "bg-[#1E6F3D]" : "bg-slate-300"
            }`}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text className="text-base font-poppins-bold text-white">
                Sign In & Continue
              </Text>
            )}
          </Pressable>
        </View>

        <Pressable
          onPress={() => router.replace("/(tabs)")}
          className="items-center py-2"
        >
          <Text className="text-sm font-poppins-medium text-slate-600">
            Continue browsing San Jose as Guest →
          </Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
