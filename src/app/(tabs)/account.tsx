import { useClerk } from "@clerk/expo";
import { useConvexAuth, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, Text, View } from "react-native";
import { api } from "../../../convex/_generated/api";

export default function Account() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const user = useQuery(api.users.current, isAuthenticated ? {} : "skip");
  const clerk = useClerk();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");

  const handleSignOut = async () => {
    setLogoutError("");
    setSigningOut(true);

    try {
      await clerk.signOut();
      router.replace("/(tabs)");
    } catch (error) {
      console.error("Failed to sign out", error);
      setLogoutError("Couldn't sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator color="#1E6F3D" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 px-6 gap-4">
        <Text className="text-center font-poppins text-slate-600">
          Sign in to view your account.
        </Text>
        <Pressable
          onPress={() => router.push("/sign-in")}
          className="w-full items-center rounded-xl bg-[#1E6F3D] py-3 active:opacity-80"
        >
          <Text className="font-poppins-bold text-white">Sign in</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 justify-center bg-slate-50 px-6 gap-3">
      {user === undefined ? (
        <ActivityIndicator color="#1E6F3D" />
      ) : user ? (
        <>
          <Text className="font-poppins-bold text-2xl text-slate-900">
            {user.name ?? "Cartman account"}
          </Text>
          <Text className="font-poppins text-slate-600">
            {user.email ??
              "No email address is available in the sign-in token."}
          </Text>
          {user.emailVerified !== undefined && (
            <Text className="font-poppins text-sm text-slate-500">
              Email {user.emailVerified ? "verified" : "not verified"}
            </Text>
          )}
        </>
      ) : (
        <Text className="text-center font-poppins text-slate-600">
          Your account is still being set up. If this continues, retry the
          database connection.
        </Text>
      )}
      {!!logoutError && (
        <Text className="font-poppins text-sm text-red-600">{logoutError}</Text>
      )}
      <Pressable
        accessibilityRole="button"
        onPress={handleSignOut}
        disabled={signingOut}
        className="mt-4 items-center rounded-xl bg-[#1E6F3D] py-3 active:opacity-80"
      >
        {signingOut ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text className="font-poppins-bold text-white">Log out</Text>
        )}
      </Pressable>
    </View>
  );
}
