import { useSignIn } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

export default function Login() {
  const { signIn, fetchStatus } = useSignIn();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const loading = fetchStatus === "fetching";

  const handleLogin = async () => {
    setError("");
    const { error } = await signIn.password({
      emailAddress: email.trim(),
      password,
    });
    if (error) {
      setError(error.longMessage ?? error.message);
      return;
    }
    if (signIn.status === "complete") {
      await signIn.finalize({ navigate: () => router.replace("/") });
    } else {
      setError("Additional verification is required for this account.");
    }
  };

  return (
    <View className="flex-1 justify-center bg-white px-6 gap-4">
      <View>
        <Text className="text-xs font-poppins-semibold text-green-800 uppercase">
          Welcome back
        </Text>
        <Text className="text-2xl font-poppins-bold text-slate-900">
          Login to Cartman
        </Text>
      </View>

      <View className="flex-row items-center gap-2 rounded-xl border border-slate-200 px-3">
        <Ionicons name="mail-outline" size={18} color="#64748B" />
        <TextInput
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          placeholderTextColor="#94A3B8"
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          className="flex-1 py-3 text-sm font-poppins text-slate-900"
        />
      </View>

      <View className="flex-row items-center gap-2 rounded-xl border border-slate-200 px-3">
        <Ionicons name="lock-closed-outline" size={18} color="#64748B" />
        <TextInput
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor="#94A3B8"
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoComplete="password"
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

      {!!error && (
        <Text className="text-xs font-poppins text-red-600">{error}</Text>
      )}

      <Pressable
        onPress={handleLogin}
        disabled={!email || !password || loading}
        className={`items-center rounded-xl py-3 active:opacity-80 ${
          email && password && !loading ? "bg-[#1E6F3D]" : "bg-slate-300"
        }`}
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-base font-poppins-bold text-slate-100">
            Login
          </Text>
        )}
      </Pressable>

      <Link
        href="/sign-up"
        className="text-center text-sm font-poppins text-slate-600"
      >
        No account?{" "}
        <Text className="font-poppins-semibold text-green-800">Sign up</Text>
      </Link>
    </View>
  );
}
