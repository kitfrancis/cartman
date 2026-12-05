import HatudMap from "@/components/HatudMap";
import type { LngLat } from "@maplibre/maplibre-react-native";
import * as Location from "expo-location";
import { LocateFixed, Play, X } from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, Text, View } from "react-native";

export default function Hatud() {
  const [pickup, setPickup] = useState<LngLat | null>(null);
  const [destination, setDestination] = useState<LngLat | null>(null);
  const [focus, setFocus] = useState<LngLat | null>(null);
  const [active, setActive] = useState<"pickup" | "destination">("pickup");
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locating, setLocating] = useState(true);
  const [driver, setDriver] = useState<LngLat | null>(null);
  const [demoRunning, setDemoRunning] = useState(false);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const pickupChosen = useRef(false);
  const locationErrorShown = useRef(false);
  const locationRequestInProgress = useRef(false);

  useEffect(() => {
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, []);

  const getCurrentLocation = useCallback(async (): Promise<LngLat | null> => {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== "granted") return null;
    if (!(await Location.hasServicesEnabledAsync())) return null;

    const pos = await Location.getCurrentPositionAsync({});
    return [pos.coords.longitude, pos.coords.latitude];
  }, []);

  const applyCurrentLocation = useCallback(
    (p: LngLat | null) => {
      if (!p) {
        if (!pickupChosen.current) {
          locationErrorShown.current = true;
          setLocationError(
            "Turn on device location and allow access. We'll retry when you return or tap locate.",
          );
        }
      } else if (!pickupChosen.current) {
        locationErrorShown.current = false;
        setLocationError(null);
        setPickup(p);
        setFocus(p);
        setActive("destination");
      }
      setLocating(false);
    },
    [],
  );

  const reportLocationError = useCallback((error: unknown) => {
    console.error("Failed to get the current location for pickup.", error);
    if (!pickupChosen.current) {
      locationErrorShown.current = true;
      setLocationError(
        "Couldn't get your location. Turn on device location and return here to retry.",
      );
    }
    setLocating(false);
  }, []);

  useEffect(() => {
    let cancelled = false;
    locationRequestInProgress.current = true;
    void getCurrentLocation()
      .then((p) => {
        if (!cancelled) applyCurrentLocation(p);
      })
      .catch((error: unknown) => {
        if (!cancelled && !pickupChosen.current) {
          reportLocationError(error);
        }
      })
      .finally(() => {
        locationRequestInProgress.current = false;
        if (!cancelled) setLocating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [applyCurrentLocation, getCurrentLocation, reportLocationError]);

  const retryPickupLocation = useCallback(async () => {
    if (
      locationRequestInProgress.current ||
      !locationErrorShown.current ||
      pickupChosen.current
    ) {
      return;
    }

    locationRequestInProgress.current = true;
    try {
      const [permission, servicesEnabled] = await Promise.all([
        Location.getForegroundPermissionsAsync(),
        Location.hasServicesEnabledAsync(),
      ]);
      if (permission.status !== "granted" || !servicesEnabled) return;

      locationErrorShown.current = false;
      setLocationError(null);
      setLocating(true);
      applyCurrentLocation(await getCurrentLocation());
    } catch (error) {
      reportLocationError(error);
    } finally {
      locationRequestInProgress.current = false;
      setLocating(false);
    }
  }, [applyCurrentLocation, getCurrentLocation, reportLocationError]);

  useEffect(() => {
    const retryOnForeground = (state: string) => {
      if (state === "active") void retryPickupLocation();
    };
    const appStateSubscription = AppState.addEventListener(
      "change",
      retryOnForeground,
    );
    const focusSubscription = AppState.addEventListener(
      "focus",
      () => void retryPickupLocation(),
    );

    return () => {
      appStateSubscription.remove();
      focusSubscription.remove();
    };
  }, [retryPickupLocation]);

  const requestPickupLocation = useCallback(() => {
    if (locationRequestInProgress.current) return;

    pickupChosen.current = false;
    locationErrorShown.current = false;
    setLocationError(null);
    setLocating(true);
    locationRequestInProgress.current = true;
    void getCurrentLocation()
      .then(applyCurrentLocation)
      .catch(reportLocationError)
      .finally(() => {
        locationRequestInProgress.current = false;
        setLocating(false);
      });
  }, [applyCurrentLocation, getCurrentLocation, reportLocationError]);

  const startDemo = () => {
    if (demoRunning) return;
    const from: LngLat = pickup ?? [121.9415, 10.7467];
    const to: LngLat = destination ?? [121.949, 10.753];
    pickupChosen.current = true;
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
      pickupChosen.current = true;
      locationErrorShown.current = false;
      setLocationError(null);
      setPickup(p);
      setActive("destination");
    } else {
      setDestination(p);
    }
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

        {locationError && (
          <Text className="mb-2 text-sm text-rose-600">{locationError}</Text>
        )}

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
              {pickup
                ? "Pickup pinned"
                : locating
                  ? "Getting current location..."
                  : "Pickup location"}
            </Text>
            {pickup && (
              <Pressable
                hitSlop={12}
                onPress={() => {
                  pickupChosen.current = true;
                  locationErrorShown.current = false;
                  setLocationError(null);
                  setPickup(null);
                  setActive("pickup");
                }}
              >
                <X size={18} color="#94A3B8" />
              </Pressable>
            )}
          </Pressable>
          <Pressable
            onPress={requestPickupLocation}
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
