import { Ionicons } from "@expo/vector-icons";
import { Image, Pressable, Text, View } from "react-native";

export default function Navbar() {
  return (
    <View className="w-full flex-row items-center justify-between bg-[#0F2A24] px-4 py-3">
      <View className=" flex-row gap-2 items-center">
        <Image
          source={require("../../assets/images/cartman.jpg")}
          className="w-10 h-10 rounded-full"
        />
        <Text className="text-xl text-slate-100 font-bold">Cartman</Text>
      </View>
      <View className=" ml-4 flex-row gap-4">
        <Pressable className="flex-row items-center gap-1 px-4 py-2 rounded-lg">
          <Ionicons name="log-in-outline" size={22} color="#E2E8F0" />
          <Text className="text-md text-slate-200 font-bold">Login</Text>
        </Pressable>
      </View>
    </View>
  );
}
