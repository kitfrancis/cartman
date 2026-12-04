import {
    Camera,
    Map,
    Marker,
    type LngLat,
} from "@maplibre/maplibre-react-native";
import { useState } from "react";
import { StyleSheet } from "react-native";

const SAN_JOSE: LngLat = [121.9415, 10.7467]; // [lng, lat]

export default function HatudMap() {
  const [pickup, setPickup] = useState<LngLat | null>(null);

  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      onPress={(e: any) => setPickup(e.nativeEvent.lngLat)}
    >
      <Camera initialViewState={{ center: SAN_JOSE, zoom: 13 }} />
      {pickup && (
        <Marker id="pickup" lngLat={pickup} anchor="bottom">
          <></>
        </Marker>
      )}
    </Map>
  );
}
