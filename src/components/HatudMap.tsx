import {
    Camera,
    MapView,
    PointAnnotation,
    UserLocation,
} from "@maplibre/maplibre-react-native";
import { useState } from "react";
import { StyleSheet } from "react-native";

const SAN_JOSE: [number, number] = [121.9415, 10.7467]; // [lng, lat]

export default function HatudMap() {
  const [pickup, setPickup] = useState<[number, number] | null>(null);

  return (
    <MapView
      style={StyleSheet.absoluteFill}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      onPress={(e: any) => setPickup(e.geometry.coordinates)}
    >
      <Camera centerCoordinate={SAN_JOSE} zoomLevel={13} />
      <UserLocation />
      {pickup && (
        <PointAnnotation id="pickup" coordinate={pickup}>
          <></>
        </PointAnnotation>
      )}
    </MapView>
  );
}
