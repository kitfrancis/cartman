import {
    Camera,
    Map,
    Marker,
    type LngLat,
} from "@maplibre/maplibre-react-native";
import { StyleSheet, View } from "react-native";

type Props = {
  pickup: LngLat | null;
  destination: LngLat | null;
  focus: LngLat | null;
  driver?: LngLat | null;
  onPress: (p: LngLat) => void;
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

export default function HatudMap({
  pickup,
  destination,
  focus,
  driver,
  onPress,
}: Props) {
  return (
    <Map
      style={StyleSheet.absoluteFill}
      mapStyle="https://tiles.openfreemap.org/styles/liberty"
      onPress={(e: any) => onPress(e.nativeEvent.lngLat)}
    >
      <Camera
        key={focus ? focus.join(",") : "init"}
        initialViewState={{ center: focus ?? SAN_JOSE, zoom: focus ? 16 : 14 }}
      />
      {pickup && (
        <Marker id="pickup" lngLat={pickup}>
          <Pin color="#22c55e" />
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
