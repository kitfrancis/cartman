import { Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Camera,
  GeoJSONSource,
  Layer,
  Map,
  Marker,
  type CameraRef,
  type LngLat,
} from "@maplibre/maplibre-react-native";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

type Props = {
  pickup: LngLat | null;
  destination: LngLat | null;
  focus: LngLat | null;
  driver?: LngLat | null;
  onPress: (p: LngLat) => void;
  onRoute?: (info: { km: number; minutes: number } | null) => void;
  /** Draw the route between these instead of pickup and destination */
  routeFrom?: LngLat | null;
  routeTo?: LngLat | null;
  /** Keep the camera on the driver */
  follow?: boolean;
};

const SAN_JOSE: LngLat = [121.9415, 10.7467]; // [lng, lat]
const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

const PIN_SHADOW = {
  shadowColor: "#000",
  shadowOpacity: 0.22,
  shadowRadius: 5,
  shadowOffset: { width: 0, height: 2 },
  elevation: 5,
} as const;

const PickupPin = () => {
  const t = useSharedValue(0);

  useEffect(() => {
    t.value = withRepeat(
      withTiming(1, { duration: 1800, easing: Easing.out(Easing.quad) }),
      -1,
      false,
    );
  }, [t]);

  const ring = useAnimatedStyle(() => ({
    transform: [{ scale: 1 + t.value * 1.8 }],
    opacity: 0.35 * (1 - t.value),
  }));

  return (
    <View
      style={{
        width: 56,
        height: 56,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Animated.View
        pointerEvents="none"
        style={[
          {
            position: "absolute",
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: "#16A34A",
          },
          ring,
        ]}
      />
      <View
        style={[
          {
            width: 22,
            height: 22,
            borderRadius: 11,
            backgroundColor: "#16A34A",
            borderWidth: 3,
            borderColor: "#FFFFFF",
          },
          PIN_SHADOW,
        ]}
      />
    </View>
  );
};

const DestinationPin = () => (
  <View
    style={[
      {
        width: 28,
        height: 28,
        borderRadius: 14,
        backgroundColor: "#FF3B30",
        borderWidth: 2,
        borderColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
      },
      PIN_SHADOW,
    ]}
  >
    <Ionicons name="location" size={14} color="#FFFFFF" />
  </View>
);

const DriverPin = () => (
  <View
    style={[
      {
        width: 32,
        height: 32,
        borderRadius: 16,
        backgroundColor: "#1C1C1E",
        borderWidth: 2,
        borderColor: "#FFFFFF",
        alignItems: "center",
        justifyContent: "center",
      },
      PIN_SHADOW,
    ]}
  >
    <MaterialCommunityIcons name="moped" size={15} color="#FFFFFF" />
  </View>
);

export default function HatudMap({
  pickup,
  destination,
  focus,
  driver,
  onPress,
  onRoute,
  routeFrom,
  routeTo,
  follow,
}: Props) {
  const cameraRef = useRef<CameraRef>(null);
  const onRouteRef = useRef(onRoute);
  onRouteRef.current = onRoute;

  const [route, setRoute] = useState<{
    key: string;
    coordinates: LngLat[];
  } | null>(null);

  const start = routeFrom ?? pickup;
  const end = routeTo ?? destination;
  const routeKey = start && end ? `${start.join(",")};${end.join(",")}` : null;

  const line: LngLat[] | null =
    route?.key === routeKey
      ? route.coordinates
      : start && end
        ? [start, end]
        : null;

  // Keyed on the coordinates, so a new array with the same points does nothing
  useEffect(() => {
    if (!start || !end || follow) return;
    const samePoint = start[0] === end[0] && start[1] === end[1];

    const t = setTimeout(() => {
      if (samePoint) {
        cameraRef.current?.flyTo({ center: start, zoom: 16, duration: 600 });
        return;
      }
      cameraRef.current?.fitBounds(
        [
          Math.min(start[0], end[0]),
          Math.min(start[1], end[1]),
          Math.max(start[0], end[0]),
          Math.max(start[1], end[1]),
        ],
        {
          padding: { top: 100, bottom: 420, left: 60, right: 60 },
          duration: 600,
        },
      );
    }, 150);
    return () => clearTimeout(t);
  }, [routeKey, follow]);

  const driverKey = driver ? driver.join(",") : null;
  useEffect(() => {
    if (!follow || !driver) return;
    cameraRef.current?.flyTo({
      center: driver,
      zoom: 16,
      padding: { top: 120, bottom: 320, left: 0, right: 0 },
      duration: 800,
    });
  }, [driverKey, follow]);

  const routing = !!(start && end);
  useEffect(() => {
    if (!focus || routing || follow) return;
    cameraRef.current?.flyTo({ center: focus, zoom: 16, duration: 800 });
  }, [focus, routing, follow]);

  // The recenter button also works while following
  useEffect(() => {
    if (!focus || !follow) return;
    cameraRef.current?.flyTo({ center: focus, zoom: 16, duration: 800 });
  }, [focus]);

  useEffect(() => {
    onRouteRef.current?.(null);
    if (!start || !end || !routeKey) return;

    const controller = new AbortController();
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${start[0]},${start[1]};${end[0]},${end[1]}` +
      `?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((r) => {
        if (!r.ok) {
          throw new Error(`Route request failed with status ${r.status}`);
        }
        return r.json();
      })
      .then((d) => {
        const r0 = d?.routes?.[0];
        if (!r0?.geometry?.coordinates) return;
        setRoute({
          key: routeKey,
          coordinates: r0.geometry.coordinates as LngLat[],
        });
        onRouteRef.current?.({
          km: r0.distance / 1000,
          minutes: r0.duration / 60,
        });
      })
      .catch(() => {
        // An aborted request is expected when the points change
        if (controller.signal.aborted) return;
        onRouteRef.current?.(null);
      });

    return () => controller.abort();
  }, [routeKey]);

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle={MAP_STYLE}
      onPress={(e) => onPress(e.nativeEvent.lngLat)}
    >
      <Camera
        ref={cameraRef}
        initialViewState={{ center: focus ?? SAN_JOSE, zoom: focus ? 16 : 14 }}
      />

      {line && (
        <GeoJSONSource
          id="route"
          data={{
            type: "Feature",
            properties: {},
            geometry: { type: "LineString", coordinates: line },
          }}
        >
          <Layer
            id="route-casing"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{
              "line-color": "#FFFFFF",
              "line-width": 7.5,
              "line-opacity": 0.9,
            }}
          />
          <Layer
            id="route-line"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{ "line-color": "#16A34A", "line-width": 4.5 }}
          />
        </GeoJSONSource>
      )}

      {pickup && (
        <Marker id="pickup" lngLat={pickup}>
          <PickupPin />
        </Marker>
      )}
      {destination && (
        <Marker id="destination" lngLat={destination}>
          <DestinationPin />
        </Marker>
      )}
      {driver && (
        <Marker id="driver" lngLat={driver}>
          <DriverPin />
        </Marker>
      )}
    </Map>
  );
}
