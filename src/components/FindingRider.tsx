import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect } from "react";
import { Image, Pressable, Text, View } from "react-native";
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

function Ring({ size, delay }: { size: number; delay: number }) {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withDelay(
      delay,
      withRepeat(
        withTiming(1, { duration: 2400, easing: Easing.out(Easing.quad) }),
        -1,
        false,
      ),
    );
  }, []);
  const style = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - t.value),
    transform: [{ scale: 0.4 + t.value * 0.7 }],
  }));
  return (
    <Animated.View
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: "#1d7e4f",
          backgroundColor: "rgba(29,126,79,0.08)",
        },
        style,
      ]}
    />
  );
}

function Dot({ className }: { className: string }) {
  return (
    <View
      className={`absolute h-9 w-9 items-center justify-center rounded-full bg-white ${className}`}
    >
      <MaterialCommunityIcons name="moped" size={20} color="#1d7e4f" />
    </View>
  );
}

type Props = {
  code: string;
  total: number;
  barangay: string;
  onCancel: () => void;
};

export default function FindingRider({
  code,
  total,
  barangay,
  onCancel,
}: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View className="flex-1 bg-[#EAF3EE]">
      <View className="flex-1 items-center justify-center">
        <View className="h-[300px] w-[300px] items-center justify-center">
          <Ring size={300} delay={0} />
          <Ring size={300} delay={800} />
          <Ring size={300} delay={1600} />
          <Image
            source={require("@/assets/images/cartman.jpg")}
            className="h-20 w-20 rounded-full border-4 border-white"
          />
        </View>
        <Dot className="right-[16%] top-[18%]" />
        <Dot className="left-[10%] top-[42%]" />
        <Dot className="bottom-[16%] right-[20%]" />
      </View>

      <View
        className="items-center gap-3 px-4"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Text className="text-lg font-poppins-bold text-slate-900">
          Finding a nearby Hatud Rider...
        </Text>
        <View className="flex-row items-center gap-1 rounded-full bg-green-100 px-3 py-1">
          <Ionicons name="time-outline" size={12} color="#1d7e4f" />
          <Text className="text-[11px] font-poppins-semibold text-green-800">
            Searching near San Jose Public Market
          </Text>
        </View>
        <Text className="text-center text-xs font-poppins text-slate-500">
          Please wait while we assign the nearest available tricycle or
          motorcycle rider (estimated 30s)
        </Text>

        <View className="w-full gap-1 rounded-2xl border border-slate-200 bg-white p-4">
          <Text className="text-sm font-poppins-bold text-slate-900">
            Order #{code} Received
          </Text>
          <View className="flex-row justify-between">
            <Text className="text-xs font-poppins text-slate-500">
              Total Amount
            </Text>
            <Text className="text-xs font-poppins-bold text-slate-900">
              ₱{total.toFixed(2)} (COD)
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="text-xs font-poppins text-slate-500">
              Delivery to
            </Text>
            <Text className="text-xs font-poppins-bold text-slate-900">
              {barangay}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onCancel}
          className="w-full items-center rounded-xl border border-slate-300 bg-white py-3 active:opacity-80"
        >
          <Text className="font-poppins-semibold text-slate-800">
            Cancel Order
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
