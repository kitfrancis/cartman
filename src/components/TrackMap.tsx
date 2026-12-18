import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { Text, View } from "react-native";

type Props = {
  destination: string;
  eta?: string;
  fee: number;
  showRider: boolean;
};

export default function TrackMap({ destination, eta, fee, showRider }: Props) {
  return (
    <View className="h-44 overflow-hidden rounded-2xl border border-slate-200 bg-[#E3EEE8]">
      {/* roads */}
      <View className="absolute left-0 right-0 top-[38%] h-2 bg-white/80" />
      <View className="absolute left-0 right-0 top-[74%] h-1.5 bg-white/70" />
      <View className="absolute bottom-0 top-0 left-[30%] w-2 bg-white/80" />
      <View className="absolute bottom-0 top-0 left-[70%] w-1.5 bg-white/70" />

      {/* route */}
      {showRider && (
        <View className="absolute left-[30%] right-[30%] top-[38%] h-2 rounded-full bg-[#1d7e4f]" />
      )}

      {/* destination pin */}
      <View
        className="absolute left-[30%] top-[38%] items-center"
        style={{ width: 80, marginLeft: -40, marginTop: -28 }}
      >
        <Ionicons name="location-sharp" size={26} color="#1d7e4f" />
      </View>
      <View
        className="absolute left-[30%] top-[47%] items-center"
        style={{ width: 100, marginLeft: -50 }}
      >
        <Text
          numberOfLines={1}
          className="text-[9px] font-poppins-bold text-slate-800"
        >
          {destination}
        </Text>
      </View>

      {/* rider */}
      {showRider && (
        <View
          className="absolute left-[70%] top-[38%] h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#1d7e4f]"
          style={{ marginLeft: -16, marginTop: -12 }}
        >
          <MaterialCommunityIcons name="moped" size={16} color="white" />
        </View>
      )}

      {/* live badge */}
      <View className="absolute left-2 top-2 flex-row items-center gap-1 rounded-md bg-[#1d7e4f] px-2 py-0.5">
        <View className="h-1.5 w-1.5 rounded-full bg-white" />
        <Text className="text-[9px] font-poppins-bold text-white">
          LIVE TRACKING
        </Text>
      </View>

      {/* eta baar */}
      <View className="absolute bottom-2 left-2 right-2 flex-row items-center justify-between rounded-lg bg-white px-3 py-1.5">
        <View className="flex-row items-center gap-1">
          <Ionicons name="time-outline" size={13} color="#334155" />
          <Text className="text-[11px] font-poppins-semibold text-slate-800">
            {eta ? `Arriving in ${eta} mins` : "Arriving soon"}
          </Text>
        </View>
        <Text className="text-[11px] font-poppins text-slate-500">
          Delivery fee ₱{fee}
        </Text>
      </View>
    </View>
  );
}
