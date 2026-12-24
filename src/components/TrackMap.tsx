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
    <View
      className="h-44 overflow-hidden rounded-[20px] bg-[#E8EFEA]"
      style={{
        borderWidth: 0.5,
        borderColor: "rgba(60, 60, 67, 0.12)",
      }}
    >
      {/* Map Roads */}
      <View className="absolute left-0 right-0 top-[38%] h-2.5 bg-white/90" />
      <View className="absolute left-0 right-0 top-[74%] h-1.5 bg-white/75" />
      <View className="absolute bottom-0 left-[30%] top-0 w-2.5 bg-white/90" />
      <View className="absolute bottom-0 left-[70%] top-0 w-1.5 bg-white/75" />

      {/* Active Route */}
      {showRider && (
        <View
          className="absolute left-[30%] right-[30%] top-[38%] h-2 rounded-full bg-[#16A34A]"
          style={{ marginTop: 1 }}
        />
      )}

      {/* Destination Pin */}
      <View
        className="absolute left-[30%] top-[38%] items-center"
        style={{ width: 80, marginLeft: -40, marginTop: -26 }}
      >
        <View
          className="h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#16A34A]"
          style={{
            shadowColor: "#000",
            shadowOpacity: 0.18,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 2 },
            elevation: 3,
          }}
        >
          <Ionicons name="location" size={14} color="#FFFFFF" />
        </View>
      </View>

      {/* Destination Label */}
      <View
        className="absolute left-[30%] top-[47%] items-center"
        style={{ width: 112, marginLeft: -56 }}
      >
        <View className="rounded-full bg-white/90 px-2 py-0.5">
          <Text
            numberOfLines={1}
            className="font-poppins-semibold text-[10px] text-[#1C1C1E]"
          >
            {destination}
          </Text>
        </View>
      </View>

      {/* Rider Marker */}
      {showRider && (
        <View
          className="absolute left-[70%] top-[38%] h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#1C1C1E]"
          style={{
            marginLeft: -16,
            marginTop: -11,
            shadowColor: "#000",
            shadowOpacity: 0.22,
            shadowRadius: 5,
            shadowOffset: { width: 0, height: 2 },
            elevation: 4,
          }}
        >
          <MaterialCommunityIcons name="moped" size={15} color="#FFFFFF" />
        </View>
      )}

      {/* Live Pill */}
      <View
        className="absolute left-2.5 top-2.5 flex-row items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1"
        style={{
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 6,
          shadowOffset: { width: 0, height: 2 },
          elevation: 2,
        }}
      >
        <View className="h-1.5 w-1.5 rounded-full bg-[#16A34A]" />
        <Text className="font-poppins-semibold text-[10px] tracking-wide text-[#1C1C1E]">
          LIVE
        </Text>
      </View>

      {/* Floating ETA Bar */}
      <View
        className="absolute bottom-2.5 left-2.5 right-2.5 flex-row items-center justify-between rounded-[12px] bg-white/95 px-3 py-2"
        style={{
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 8,
          shadowOffset: { width: 0, height: 2 },
          elevation: 3,
        }}
      >
        <View className="flex-row items-center gap-1.5">
          <Ionicons name="time" size={14} color="#16A34A" />
          <Text
            className="font-poppins-semibold text-[12px] text-[#1C1C1E]"
            style={{ fontVariant: ["tabular-nums"] }}
          >
            {eta ? `Arriving in ${eta} mins` : "Arriving soon"}
          </Text>
        </View>
        <Text
          className="font-poppins-medium text-[11px] text-[#8E8E93]"
          style={{ fontVariant: ["tabular-nums"] }}
        >
          ₱{fee} fee
        </Text>
      </View>
    </View>
  );
}
