import { useSignUp } from "@clerk/expo";
import { Link, useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";

export default function SignUp() {
  const { signUp, fetchStatus } = useSignUp();
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const loading = fetchStatus === "fetching";

  const handleSignUp = async () => {
    setError("");
    const res = await signUp.password({ emailAddress: email.trim(), password });
    if (res.error) return setError(res.error.longMessage ?? res.error.message);

    const send = await signUp.verifications.sendEmailCode();
    if (send.error)
      return setError(send.error.longMessage ?? send.error.message);
    setPending(true);
  };

  const handleVerify = async () => {
    setError("");
    const res = await signUp.verifications.verifyEmailCode({ code });
    if (res.error) return setError(res.error.longMessage ?? res.error.message);

    if (signUp.status === "complete") {
      await signUp.finalize({
        navigate: () => router.replace("/(tabs)"),
      });
    } else {
      setError(
        "Sign-up isn't complete yet. Check your Clerk dashboard settings.",
      );
    }
  };

  const inputClass =
    "rounded-xl border border-slate-200 px-3 py-3 text-sm font-poppins text-slate-900";

  return (
    <View className="flex-1 justify-center bg-white px-6 gap-4">
      <Text className="text-2xl font-poppins-bold text-slate-900">
        {pending ? "Verify your email" : "Create your account"}
      </Text>

      {pending ? (
        <>
          <Text className="text-sm font-poppins text-slate-600">
            Enter the code we sent to {email}.
          </Text>
          <TextInput
            value={code}
            onChangeText={setCode}
            placeholder="Verification code"
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            className={inputClass}
          />
        </>
      ) : (
        <>
          <TextInput
            value={email}
            onChangeText={setEmail}
            placeholder="Email"
            placeholderTextColor="#94A3B8"
            autoCapitalize="none"
            keyboardType="email-address"
            className={inputClass}
          />
          <TextInput
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            placeholderTextColor="#94A3B8"
            secureTextEntry
            autoCapitalize="none"
            className={inputClass}
          />
        </>
      )}

      {!!error && (
        <Text className="text-xs font-poppins text-red-600">{error}</Text>
      )}

      <Pressable
        onPress={pending ? handleVerify : handleSignUp}
        disabled={loading}
        className="items-center rounded-xl bg-[#1E6F3D] py-3 active:opacity-80"
      >
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="text-base font-poppins-bold text-slate-100">
            {pending ? "Verify" : "Sign up"}
          </Text>
        )}
      </Pressable>

      <Link
        href="/sign-in"
        className="text-center text-sm font-poppins text-slate-600"
      >
        Have an account?{" "}
        <Text className="font-poppins-semibold text-green-800">Login</Text>
      </Link>
    </View>
  );
}
