import HatudMap from "@/components/HatudMap";
import type { LngLat } from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import { LocateFixed, Play, X } from "lucide-react-native";
import { useEffect, useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";

export default function Hatud() {
  const [pickup, setPickup] = useState<LngLat | null>(null);
  const [destination, setDestination] = useState<LngLat | null>(null);
  const [focus, setFocus] = useState<LngLat | null>(null);
  const [active, setActive] = useState<"pickup" | "destination">("pickup");
  const [driver, setDriver] = useState<LngLat | null>(null);
  const [demoRunning, setDemoRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const startDemo = () => {
    if (demoRunning) return;
    const from: LngLat = pickup ?? [121.9415, 10.7467];
    const to: LngLat = destination ?? [121.949, 10.753];
    setPickup(from);
    setDestination(to);
    setFocus(from);
    setDriver(from);
    setDemoRunning(true);

    const steps = 100;
    let step = 0;
    timer.current = setInterval(() => {
      step += 1;
      const t = step / steps;
      setDriver([
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
      ]);
      if (step >= steps && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
        setDemoRunning(false);
      }
    }, 100);
  };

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
        driver={driver}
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

        <Pressable
          onPress={startDemo}
          className="flex-row items-center gap-3 mt-4 px-4 py-3 rounded-xl border border-slate-200"
        >
          <Play size={16} color="#64748B" />
          <Text className="flex-1 font-poppins-medium text-slate-700">
            {demoRunning ? "Trip in progress..." : "Try demo mode"}
          </Text>
          <Text className="text-xs font-poppins-medium text-slate-400">
            simulated trip
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
