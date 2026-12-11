import { useConvexAuth } from "convex/react";
import { useRouter } from "expo-router";
import { Pressable, Text, View } from "react-native";

export default function Orders() {
  const { isLoading, isAuthenticated } = useConvexAuth();
  const router = useRouter();

  if (isLoading) return null;

  if (isAuthenticated) {
    return (
      <View className="flex-1 bg-slate-50 items-center justify-center p-4">
        <Text className="font-poppins-bold text-lg text-slate-800">
          No orders yet
        </Text>
        <Text className="font-poppins-medium text-sm text-slate-500 text-center mt-1">
          Your orders will show up here once you place one.
        </Text>
      </View>
    );
  }
  return (
    <View className="flex-1 bg-slate-50 ">
      <View className="p-4 pb-10">
        <View className="rounded-2xl bg-[#132A1F] py-5 px-7 gap-3 items-start">
          <View className=" w-full flex flex-col justify-center items-center gap-3">
            <Text className="font-poppins-bold text-xl text-slate-50 text-center">
              Sign in to view & track your orders{" "}
            </Text>
            <Text className="font-poppins-medium text-sm text-slate-400 text-center">
              Track your Cartman rider live from Dalipe or Poblacion, contact
              Kuya rider via VoIP, and reorder your Antoks & Regina's favorites
              in 1 tap.
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/sign-in")}
            className="bg-[#1E6F3D] rounded-lg py-2 w-full flex justify-center items-center"
          >
            <Text className="font-poppins-bold text-slate-50">
              Login to Order
            </Text>
          </Pressable>
        </View>
      </View>
    </View>
  );
}
