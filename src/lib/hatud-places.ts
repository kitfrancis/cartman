import type { LngLat } from "@maplibre/maplibre-react-native";
import { Platform } from "react-native";

const STORAGE_KEY = "hatud-places-v1";

export type HatudPlace = {
  id: string;
  name: string;
  coordinate: LngLat;
};

export type HatudPlaces = {
  saved: HatudPlace[];
  recent: HatudPlace[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isPlace(value: unknown): value is HatudPlace {
  if (!isRecord(value) || !Array.isArray(value.coordinate)) return false;

  return (
    typeof value.id === "string" &&
    typeof value.name === "string" &&
    value.coordinate.length === 2 &&
    typeof value.coordinate[0] === "number" &&
    Number.isFinite(value.coordinate[0]) &&
    typeof value.coordinate[1] === "number" &&
    Number.isFinite(value.coordinate[1])
  );
}

function isPlaces(value: unknown): value is HatudPlaces {
  return (
    isRecord(value) &&
    Array.isArray(value.saved) &&
    value.saved.every(isPlace) &&
    Array.isArray(value.recent) &&
    value.recent.every(isPlace)
  );
}

async function getStoredValue(): Promise<string | null> {
  if (Platform.OS === "web") {
    return globalThis.localStorage.getItem(STORAGE_KEY);
  }
  const SecureStore = await import("expo-secure-store");
  return SecureStore.getItemAsync(STORAGE_KEY);
}

async function setStoredValue(value: string): Promise<void> {
  if (Platform.OS === "web") {
    globalThis.localStorage.setItem(STORAGE_KEY, value);
    return;
  }
  const SecureStore = await import("expo-secure-store");
  await SecureStore.setItemAsync(STORAGE_KEY, value);
}

export async function loadHatudPlaces(): Promise<HatudPlaces> {
  const value = await getStoredValue();
  if (!value) return { saved: [], recent: [] };

  const parsed: unknown = JSON.parse(value);
  if (!isPlaces(parsed)) {
    throw new Error("Stored Hatud places have an invalid format.");
  }
  return parsed;
}

export async function storeHatudPlaces(places: HatudPlaces): Promise<void> {
  await setStoredValue(JSON.stringify(places));
}
