import { api } from "../../convex/_generated/api";
import { useMutation, useConvexAuth } from "convex/react";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";

export default function AuthUserSync() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const ensureCurrentUser = useMutation(api.users.ensureCurrentUser);
  const [failed, setFailed] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    if (isLoading || !isAuthenticated) return;

    let cancelled = false;
    void ensureCurrentUser()
      .then(() => {
        if (!cancelled) setFailed(false);
      })
      .catch((error: unknown) => {
        console.error("Failed to sync the signed-in user with Convex", error);
        if (!cancelled) setFailed(true);
      });

    return () => {
      cancelled = true;
    };
  }, [ensureCurrentUser, isAuthenticated, isLoading, retryCount]);

  if (!failed || !isAuthenticated) return null;

  return (
    <View className="absolute bottom-24 left-4 right-4 z-50 rounded-xl bg-red-50 p-4">
      <Text className="font-poppins-semibold text-red-800">
        Your account could not be saved to the app database.
      </Text>
      <Pressable
        onPress={() => setRetryCount((count) => count + 1)}
        className="mt-2 self-start"
      >
        <Text className="font-poppins-semibold text-red-900">Retry</Text>
      </Pressable>
    </View>
  );
}
