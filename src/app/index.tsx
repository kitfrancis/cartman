import Navbar from "@/components/navbar";
import { Pressable, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function Home() {
  return (
    <SafeAreaView className="flex-1 bg-[#0F2A24]">
      <Navbar />
      <View className="flex-1 bg-slate-50 p-4">
        <View className="rounded-2xl bg-[#0F2A24] p-4 gap-3 items-start">
          <View className="gap-2">
            <Text className="text-2xl text-slate-100 font-bold">
              Up to 50% off on selected items!
            </Text>
            <Text className="text-base text-slate-200">
              Don't miss out on our exclusive deals and discounts. Shop now and
              save big!
            </Text>
          </View>
          <Pressable className="rounded-lg bg-green-800 px-4 py-2 active:opacity-80">
            <Text className="text-lg text-slate-100 font-bold">Shop Now</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
