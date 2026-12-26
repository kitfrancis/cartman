import { useMutation, useQuery } from "convex/react";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import {
    Alert,
    Linking,
    Pressable,
    ScrollView,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";

type Ride = Doc<"hatudRides">;

const NEXT = {
  accepted: { status: "arriving", label: "I'm on the way" },
  arriving: { status: "in_progress", label: "Start trip" },
  in_progress: { status: "completed", label: "Complete trip" },
} as const;

const fail = (e: unknown) =>
  Alert.alert(
    "Something went wrong",
    e instanceof Error ? e.message : "Try again.",
  );

export default function Rider() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isRider = useQuery(api.hatud.isRider);

  return (
    <View className="flex-1 bg-[#F2F2F7]" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center gap-4 px-5 py-3">
        <Pressable onPress={() => router.back()} hitSlop={12}>
          <Text className="text-[15px] font-semibold text-[#007AFF]">Back</Text>
        </Pressable>
        <Text className="text-xl font-bold text-slate-900">Rider</Text>
      </View>
      {isRider === undefined ? (
        <Text className="px-5 text-slate-500">Loading...</Text>
      ) : isRider ? (
        <Jobs />
      ) : (
        <Text className="px-5 text-slate-500">
          Your account isn't an approved rider yet.
        </Text>
      )}
    </View>
  );
}

function Jobs() {
  const insets = useSafeAreaInsets();
  const jobs = useQuery(api.hatud.myJobs);
  const open = useQuery(api.hatud.available);
  const accept = useMutation(api.hatud.accept);
  const update = useMutation(api.hatud.updateProgress);
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);

  // Share GPS only while heading to a customer or driving them
  const tracked = jobs?.find(
    (r) =>
      r.status === "arriving" ||
      r.status === "in_progress" ||
      (r.status === "accepted" && r.mode === "now"),
  )?._id;

  useEffect(() => {
    if (!tracked) return;
    let stopped = false;
    let sub: Location.LocationSubscription | undefined;

    void (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") {
        Alert.alert("Turn on location so your customer can see you.");
        return;
      }
      const watcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        ({ coords }) => {
          void update({
            rideId: tracked,
            riderLocation: { lng: coords.longitude, lat: coords.latitude },
          }).catch(() => {});
        },
      );
      if (stopped) watcher.remove();
      else sub = watcher;
    })().catch(fail);

    return () => {
      stopped = true;
      sub?.remove();
    };
  }, [tracked, update]);

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  return (
    <ScrollView
      contentContainerStyle={{
        padding: 20,
        gap: 12,
        paddingBottom: insets.bottom + 20,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <TextInput
        value={phone}
        onChangeText={setPhone}
        placeholder="Your mobile number"
        placeholderTextColor="#8E8E93"
        keyboardType="phone-pad"
        maxLength={13}
        className="rounded-[14px] bg-white px-4 py-3.5 text-[15px] text-slate-900"
      />

      {!!jobs?.length && (
        <Text className="font-bold text-slate-900">My rides</Text>
      )}
      {jobs?.map((r) => {
        const next = NEXT[r.status as keyof typeof NEXT];
        const target = r.status === "in_progress" ? r.destination : r.pickup;
        return (
          <Card key={r._id} ride={r}>
            <Button
              label="Navigate"
              light
              onPress={() =>
                void Linking.openURL(
                  `https://www.google.com/maps/dir/?api=1&destination=${target.lat},${target.lng}`,
                )
              }
            />
            {next && (
              <Button
                label={next.label}
                onPress={() =>
                  void run(() => update({ rideId: r._id, status: next.status }))
                }
              />
            )}
          </Card>
        );
      })}

      <Text className="font-bold text-slate-900">Available rides</Text>
      {open?.length === 0 && (
        <Text className="text-slate-500">No rides right now.</Text>
      )}
      {open?.map((r) => (
        <Card key={r._id} ride={r}>
          <Button
            label="Accept"
            onPress={() => {
              if (phone.trim().length < 11) {
                Alert.alert("Enter your mobile number first.");
                return;
              }
              void run(() =>
                accept({ rideId: r._id, riderPhone: phone.trim() }),
              );
            }}
          />
        </Card>
      ))}
    </ScrollView>
  );
}

function Card({ ride, children }: { ride: Ride; children: React.ReactNode }) {
  return (
    <View className="gap-2 rounded-[18px] bg-white p-4">
      <View className="flex-row justify-between">
        <Text className="font-semibold capitalize text-slate-900">
          {ride.vehicle} • {ride.distanceKm.toFixed(1)} km
        </Text>
        <Text className="font-bold text-[#007AFF]">
          ₱{ride.fare} ({ride.paymentMethod === "cash" ? "Cash" : "GCash"})
        </Text>
      </View>
      <Text className="text-[13px] text-slate-600">
        From: {ride.pickup.label}
      </Text>
      <Text className="text-[13px] text-slate-600">
        To: {ride.destination.label}
      </Text>
      {ride.scheduledAt && (
        <Text className="text-[13px] font-semibold text-slate-900">
          Pickup: {new Date(ride.scheduledAt).toLocaleString()}
        </Text>
      )}
      {ride.notes.length > 0 && (
        <Text className="text-[13px] text-slate-500">
          {ride.notes.join(", ")}
        </Text>
      )}
      {children}
    </View>
  );
}

function Button({
  label,
  onPress,
  light,
}: {
  label: string;
  onPress: () => void;
  light?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      className={`items-center rounded-[14px] py-3.5 ${light ? "bg-[#F2F2F7]" : "bg-[#007AFF]"}`}
    >
      <Text
        className={`font-semibold ${light ? "text-slate-900" : "text-white"}`}
      >
        {label}
      </Text>
    </Pressable>
  );
}
