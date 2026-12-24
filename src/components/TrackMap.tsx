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
import { StyleSheet, Text, View } from "react-native";

const MAP_STYLE = "https://tiles.openfreemap.org/styles/positron";

// Default San Jose de Buenavista coordinates [lng, lat]
const DEFAULT_RIDER: LngLat = [121.9415, 10.7467]; // San Jose Public Market
const DEFAULT_DEST: LngLat = [121.9482, 10.7515];

type Props = {
  destination: string;
  eta?: string;
  fee: number;
  showRider: boolean;
  destinationCoords?: LngLat;
  riderCoords?: LngLat;
};

export default function TrackMap({
  destination,
  eta,
  fee,
  showRider,
  destinationCoords = DEFAULT_DEST,
  riderCoords = DEFAULT_RIDER,
}: Props) {
  const cameraRef = useRef<CameraRef>(null);
  const [route, setRoute] = useState<{
    key: string;
    coordinates: LngLat[];
  } | null>(null);

  const routeKey = showRider
    ? `${riderCoords.join(",")};${destinationCoords.join(",")}`
    : null;

  const line: LngLat[] | null =
    showRider && route?.key === routeKey
      ? route.coordinates
      : showRider
        ? [riderCoords, destinationCoords]
        : null;

  // Fetch road route from OSRM when rider is active
  useEffect(() => {
    if (!showRider || !routeKey) return;
    const controller = new AbortController();
    const url =
      `https://router.project-osrm.org/route/v1/driving/` +
      `${riderCoords[0]},${riderCoords[1]};${destinationCoords[0]},${destinationCoords[1]}` +
      `?overview=full&geometries=geojson`;

    fetch(url, { signal: controller.signal })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const coords = d?.routes?.[0]?.geometry?.coordinates;
        if (coords) {
          setRoute({ key: routeKey, coordinates: coords as LngLat[] });
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [showRider, routeKey, riderCoords, destinationCoords]);

  // Fit camera to rider + destination, or center on destination
  useEffect(() => {
    const t = setTimeout(() => {
      if (showRider) {
        cameraRef.current?.fitBounds(
          [
            Math.min(riderCoords[0], destinationCoords[0]),
            Math.min(riderCoords[1], destinationCoords[1]),
            Math.max(riderCoords[0], destinationCoords[0]),
            Math.max(riderCoords[1], destinationCoords[1]),
          ],
          {
            padding: { top: 44, bottom: 60, left: 48, right: 48 },
            duration: 600,
          },
        );
      } else {
        cameraRef.current?.flyTo({
          center: destinationCoords,
          zoom: 15,
          duration: 600,
        });
      }
    }, 150);

    return () => clearTimeout(t);
  }, [showRider, riderCoords, destinationCoords]);

  return (
    <View
      className="h-52 overflow-hidden rounded-[20px] bg-[#E8EFEA]"
      style={{
        borderWidth: 0.5,
        borderColor: "rgba(60, 60, 67, 0.12)",
      }}
    >
      <Map style={StyleSheet.absoluteFill} mapStyle={MAP_STYLE}>
        <Camera
          ref={cameraRef}
          initialViewState={{ center: destinationCoords, zoom: 14.5 }}
        />

        {line && (
          <GeoJSONSource
            id="track-route"
            data={{
              type: "Feature",
              properties: {},
              geometry: { type: "LineString", coordinates: line },
            }}
          >
            <Layer
              id="track-route-line"
              type="line"
              layout={{ "line-cap": "round", "line-join": "round" }}
              paint={{ "line-color": "#16A34A", "line-width": 4.5 }}
            />
          </GeoJSONSource>
        )}

        {/* Destination Pin */}
        <Marker id="track-destination" lngLat={destinationCoords}>
          <View className="items-center">
            <View
              className="h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#16A34A]"
              style={{
                shadowColor: "#000",
                shadowOpacity: 0.2,
                shadowRadius: 4,
                shadowOffset: { width: 0, height: 2 },
                elevation: 4,
              }}
            >
              <Ionicons name="location" size={14} color="#FFFFFF" />
            </View>
            <View className="mt-1 rounded-full bg-white/95 px-2 py-0.5">
              <Text
                numberOfLines={1}
                className="max-w-[110px] font-poppins-semibold text-[10px] text-[#1C1C1E]"
              >
                {destination}
              </Text>
            </View>
          </View>
        </Marker>

        {/* Rider Marker */}
        {showRider && (
          <Marker id="track-rider" lngLat={riderCoords}>
            <View
              className="h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#1C1C1E]"
              style={{
                shadowColor: "#000",
                shadowOpacity: 0.24,
                shadowRadius: 5,
                shadowOffset: { width: 0, height: 2 },
                elevation: 5,
              }}
            >
              <MaterialCommunityIcons name="moped" size={15} color="#FFFFFF" />
            </View>
          </Marker>
        )}
      </Map>

      {/* Live Pill */}
      <View
        pointerEvents="none"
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
        pointerEvents="none"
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
