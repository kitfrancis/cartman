import { Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import Navbar from "@/components/navbar";

export default function Home() {
  return (
    <SafeAreaView className="flex-1 bg-[#0F2A24]">
      <Navbar />

      <View className="flex-1 items-center justify-center bg-white p-4">
        <Text className="text-4xl font-bold text-blue-900">About</Text>
        <Text className="mt-2 text-xl text-green-600">This is a new page.</Text>
      </View>
    </SafeAreaView>
  );
}
