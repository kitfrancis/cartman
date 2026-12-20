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
};

const SAN_JOSE: LngLat = [121.9415, 10.7467]; // [lng, lat]

const Pin = ({ color }: { color: string }) => (
  <View
    style={{
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: color,
      borderWidth: 3,
      borderColor: "white",
    }}
  />
);

const PickupPin = () => {
  const t = useSharedValue(0);
  useEffect(() => {
    t.value = withRepeat(withTiming(1, { duration: 1600 }), -1, false);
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
        style={[
          {
            position: "absolute",
            width: 28,
            height: 28,
            borderRadius: 14,
            backgroundColor: "#22c55e",
          },
          ring,
        ]}
      />
      <Pin color="#22c55e" />
    </View>
  );
};

export default function HatudMap({
  pickup,
  destination,
  focus,
  driver,
  onPress,
  onRoute,
}: Props) {
  const cameraRef = useRef<CameraRef>(null);
  const [route, setRoute] = useState<{
    key: string;
    coordinates: LngLat[];
  } | null>(null);

  const routeKey =
    pickup && destination
      ? `${pickup.join(",")};${destination.join(",")}`
      : null;
  const line: LngLat[] | null =
    route?.key === routeKey
      ? route.coordinates
      : pickup && destination
        ? [pickup, destination]
        : null;

  useEffect(() => {
    if (!pickup || !destination) return;
    const t = setTimeout(() => {
      cameraRef.current?.fitBounds(
        [
          Math.min(pickup[0], destination[0]),
          Math.min(pickup[1], destination[1]),
          Math.max(pickup[0], destination[0]),
          Math.max(pickup[1], destination[1]),
        ],
        {
          padding: { top: 100, bottom: 420, left: 60, right: 60 },
          duration: 600,
        },
      );
      const routing = !!(pickup && destination);
      useEffect(() => {
        if (!focus || routing) return;
        cameraRef.current?.flyTo({ center: focus, zoom: 16, duration: 800 });
      }, [focus, routing]);
    }, 150);
    return () => clearTimeout(t);
  }, [pickup, destination]);

  useEffect(() => {
    onRoute?.(null);
    if (!pickup || !destination) return;
    const controller = new AbortController();
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${pickup[0]},${pickup[1]};${destination[0]},${destination[1]}` +
      `?overview=full&geometries=geojson`;
    fetch(url, { signal: controller.signal })
      .then((r) => {
        if (!r.ok)
          throw new Error(`Route request failed with status ${r.status}`);
        return r.json();
      })
      .then((d) => {
        const r0 = d?.routes?.[0];
        if (!r0?.geometry?.coordinates) return;
        setRoute({
          key: routeKey!,
          coordinates: r0.geometry.coordinates as LngLat[],
        });
        onRoute?.({ km: r0.distance / 1000, minutes: r0.duration / 60 });
      })
      .catch((error) => {
        if (error instanceof DOMException && error.name === "AbortError")
          return;
        onRoute?.(null);
      });
    return () => controller.abort();
  }, [pickup, destination, routeKey, onRoute]);
  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      onPress={(e: any) => onPress(e.nativeEvent.lngLat)}
    >
      <Camera
        ref={cameraRef}
        key={pickup && destination ? "route" : focus ? focus.join(",") : "init"}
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
            id="route-line"
            type="line"
            layout={{ "line-cap": "round", "line-join": "round" }}
            paint={{ "line-color": "#1E6F3D", "line-width": 5 }}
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
          <Pin color="#f43f5e" />
        </Marker>
      )}
      {driver && (
        <Marker id="driver" lngLat={driver}>
          <Pin color="#3b82f6" />
        </Marker>
      )}
    </Map>
  );
}
