import HatudMap from "@/components/HatudMap";
import type { LngLat } from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import { LocateFixed, Play, X } from "lucide-react-native";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

export default function Hatud() {
  const [pickup, setPickup] = useState<LngLat | null>(null);
  const [destination, setDestination] = useState<LngLat | null>(null);
  const [focus, setFocus] = useState<LngLat | null>(null);
  const [active, setActive] = useState<"pickup" | "destination">("pickup");

  const onMapPress = (p: LngLat) => {
    if (active === "pickup") {
      setPickup(p);
      setActive("destination");
    } else {
      setDestination(p);
    }
  };

  const useMyLocation = async () => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return;
    const pos = await Location.getCurrentPositionAsync({});
    const p: LngLat = [pos.coords.longitude, pos.coords.latitude];
    setPickup(p);
    setFocus(p);
    setActive("destination");
  };

  return (
    <View className="flex-1">
      <HatudMap
        pickup={pickup}
        destination={destination}
        focus={focus}
        onPress={onMapPress}
      />

      <View className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl px-5 pt-3 pb-5">
        <View className="self-center w-10 h-1 rounded-full bg-slate-300 mb-3" />

        <View className="flex-row items-center gap-3">
          <Pressable
            onPress={() => setActive("pickup")}
            className={`flex-1 flex-row items-center gap-3 py-3 border-b ${
              active === "pickup" ? "border-[#8CE052]" : "border-slate-200"
            }`}
          >
            <View className="w-3 h-3 rounded-full bg-green-500" />
            <Text
              className={`flex-1 font-poppins-medium ${
                pickup ? "text-slate-800" : "text-slate-400"
              }`}
            >
              {pickup ? "Pickup pinned" : "Pickup location"}
            </Text>
            {pickup && (
              <Pressable
                hitSlop={12}
                onPress={() => {
                  setPickup(null);
                  setActive("pickup");
                }}
              >
                <X size={18} color="#94A3B8" />
              </Pressable>
            )}
          </Pressable>
          <Pressable
            onPress={useMyLocation}
            className="w-11 h-11 rounded-full border border-slate-300 items-center justify-center"
          >
            <LocateFixed size={22} color="#132A1F" />
          </Pressable>
        </View>

        <Pressable
          onPress={() => setActive("destination")}
          className={`flex-row items-center gap-3 py-3 border-b ${
            active === "destination" ? "border-[#8CE052]" : "border-slate-200"
          }`}
        >
          <View className="w-3 h-3 rounded-full bg-rose-500" />
          <Text
            className={`flex-1 font-poppins-medium ${
              destination ? "text-slate-800" : "text-slate-400"
            }`}
          >
            {destination ? "Destination pinned" : "Select destination"}
          </Text>
          {destination && (
            <Pressable
              hitSlop={12}
              onPress={() => {
                setDestination(null);
                setActive("destination");
              }}
            >
              <X size={18} color="#94A3B8" />
            </Pressable>
          )}
        </Pressable>

        <Pressable className="flex-row items-center gap-3 mt-4 px-4 py-3 rounded-xl border border-slate-200">
          <Play size={16} color="#64748B" />
          <Text className="flex-1 font-poppins-medium text-slate-700">
            Try demo mode
          </Text>
          <Text className="text-xs font-poppins-medium text-slate-400">
            simulated trip
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
