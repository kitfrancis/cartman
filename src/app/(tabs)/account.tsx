import { api } from "../../../convex/_generated/api";
import { useConvexAuth, useQuery } from "convex/react";
import { ActivityIndicator, Text, View } from "react-native";

export default function Account() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const user = useQuery(api.users.current, isAuthenticated ? {} : "skip");

  if (isLoading || (isAuthenticated && user === undefined)) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator color="#1E6F3D" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 px-6">
        <Text className="text-center font-poppins text-slate-600">
          Sign in to view your account.
        </Text>
      </View>
    );
  }

  if (!user) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 px-6">
        <Text className="text-center font-poppins text-slate-600">
          Your account is still being set up. If this continues, retry the
          database connection.
        </Text>
      </View>
    );
  }

  return (
    <View className="flex-1 justify-center bg-slate-50 px-6 gap-2">
      <Text className="font-poppins-bold text-2xl text-slate-900">
        {user.name ?? "Cartman account"}
      </Text>
      <Text className="font-poppins text-slate-600">
        {user.email ?? "No email address is available in the sign-in token."}
      </Text>
      {user.emailVerified !== undefined && (
        <Text className="font-poppins text-sm text-slate-500">
          Email {user.emailVerified ? "verified" : "not verified"}
        </Text>
      )}
    </View>
  );
}
