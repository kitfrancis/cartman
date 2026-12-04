import HatudMap from "@/components/HatudMap";
import { Text, View } from "react-native";

export default function Hatud() {
  return (
    <View className="flex-1 bg-white px-5 py-3">
      <View className="flex flex-col gap-1">
        <View className="flex flex-row gap-2 mt-1">
          <Text className="text-slate-800 font-poppins-semibold text-xl">
            Hatud Passenger
          </Text>
          <Text className=" self-center font-poppins-medium text-[#132A1F] bg-[#8CE052] rounded-lg  text-xs py-0.5 px-2">
            San jose, Antique
          </Text>
        </View>
        <View className="">
          <Text className="text-slate-500 text-xs font-poppins-medium">
            Point-to-point passenger rides around San Jose de Buenavista
          </Text>
        </View>
      </View>
      {/*Map */}
      <View className="flex-1 mt-3 rounded-2xl overflow-hidden">
        <HatudMap />
      </View>
    </View>
  );
}
