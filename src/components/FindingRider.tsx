import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Camera,
  Map,
  type CameraRef,
  type LngLat,
} from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import { useEffect, useRef } from "react";
import { Image, Pressable, StyleSheet, Text, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const SAN_JOSE: LngLat = [121.9415, 10.7467]; // [lng, lat]
const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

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
  }, [delay, t]);

  const style = useAnimatedStyle(() => ({
    opacity: 0.55 * (1 - t.value),
    transform: [{ scale: 0.35 + t.value * 0.75 }],
  }));

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: "absolute",
          width: size,
          height: size,
          borderRadius: size / 2,
          borderWidth: 2,
          borderColor: "#16A34A",
          backgroundColor: "rgba(22, 163, 74, 0.14)",
        },
        style,
      ]}
    />
  );
}

function Dot({ className }: { className: string }) {
  return (
    <View
      pointerEvents="none"
      className={`absolute h-9 w-9 items-center justify-center rounded-full bg-white ${className}`}
      style={{
        shadowColor: "#000",
        shadowOpacity: 0.16,
        shadowRadius: 6,
        shadowOffset: { width: 0, height: 2 },
        elevation: 4,
      }}
    >
      <MaterialCommunityIcons name="moped" size={19} color="#16A34A" />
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
  const cameraRef = useRef<CameraRef>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted" || !active) return;

      const pos = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      if (!active) return;

      cameraRef.current?.flyTo({
        center: [pos.coords.longitude, pos.coords.latitude],
        zoom: 16,
        duration: 800,
      });
    })().catch(() => {}); // stay on San Jose if location fails

    return () => {
      active = false;
    };
  }, []);

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      {/* Real MapLibre Map + Radar Overlay */}
      <View className="flex-1 overflow-hidden">
        <Map style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE}>
          <Camera
            ref={cameraRef}
            initialViewState={{ center: SAN_JOSE, zoom: 15 }}
          />
        </Map>

        {/* Radar Rings + Center Cartman Logo + Nearby Riders */}
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View className="h-[280px] w-[280px] items-center justify-center">
            <Ring size={280} delay={0} />
            <Ring size={280} delay={800} />
            <Ring size={280} delay={1600} />
            <View
              className="rounded-full"
              style={{
                shadowColor: "#000",
                shadowOpacity: 0.22,
                shadowRadius: 10,
                shadowOffset: { width: 0, height: 4 },
                elevation: 8,
              }}
            >
              <Image
                source={require("@/assets/images/cartman.jpg")}
                className="h-20 w-20 rounded-full border-4 border-white"
              />
            </View>
          </View>
          <Dot className="right-[16%] top-[18%]" />
          <Dot className="left-[10%] top-[42%]" />
          <Dot className="bottom-[16%] right-[20%]" />
        </View>
      </View>

      {/* Bottom Sheet */}
      <View
        className="items-center gap-3 rounded-t-[28px] bg-white px-4 pt-5"
        style={{
          paddingBottom: insets.bottom + 16,
          marginTop: -20,
          shadowColor: "#000",
          shadowOpacity: 0.08,
          shadowRadius: 14,
          shadowOffset: { width: 0, height: -4 },
          elevation: 8,
        }}
      >
        <Text className="font-poppins-bold text-[18px] text-[#1C1C1E]">
          Finding a nearby Hatud Rider...
        </Text>

        <View className="flex-row items-center gap-1 rounded-full bg-[#16A34A]/10 px-3 py-1">
          <Ionicons name="time-outline" size={12} color="#16A34A" />
          <Text className="font-poppins-semibold text-[11px] text-[#16A34A]">
            Searching near San Jose Public Market
          </Text>
        </View>

        <Text className="px-2 text-center font-poppins text-[12px] text-[#8E8E93]">
          Please wait while we assign the nearest available tricycle or
          motorcycle rider (estimated 30s)
        </Text>

        <View className="w-full gap-1.5 rounded-[18px] bg-[#F2F2F7] p-4">
          <Text className="font-poppins-semibold text-[14px] text-[#1C1C1E]">
            Order #{code} Received
          </Text>
          <View className="flex-row justify-between">
            <Text className="font-poppins text-[12px] text-[#8E8E93]">
              Total Amount
            </Text>
            <Text
              className="font-poppins-semibold text-[12px] text-[#1C1C1E]"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              ₱{total.toFixed(2)} (COD)
            </Text>
          </View>
          <View className="flex-row justify-between">
            <Text className="font-poppins text-[12px] text-[#8E8E93]">
              Delivery to
            </Text>
            <Text className="font-poppins-semibold text-[12px] text-[#1C1C1E]">
              {barangay}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={onCancel}
          className="w-full items-center rounded-[14px] bg-[#FF3B30]/10 py-3.5 active:opacity-75"
        >
          <Text className="font-poppins-semibold text-[14px] text-[#FF3B30]">
            Cancel Order
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
