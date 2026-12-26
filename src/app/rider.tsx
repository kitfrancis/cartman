import HatudMap from "@/components/HatudMap";
import type { LngLat } from "@maplibre/maplibre-react-native";
import { useMutation, useQuery } from "convex/react";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useRouter } from "expo-router";
import * as SecureStore from "expo-secure-store";
import {
    ArrowLeft,
    Bike,
    CalendarClock,
    Car,
    CarTaxiFront,
    Check,
    LocateFixed,
    Navigation,
    Phone,
    Power,
    Radar,
    ShieldAlert,
    X,
} from "lucide-react-native";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Linking,
    Modal,
    Platform,
    Pressable,
    Text,
    TextInput,
    View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api";
import type { Doc } from "../../convex/_generated/dataModel";

type Ride = Doc<"hatudRides">;

const PHONE_KEY = "hatud-rider-phone";

const NEXT = {
  accepted: {
    status: "arriving",
    label: "I'm on the way",
    color: "bg-[#007AFF]",
  },
  arriving: {
    status: "in_progress",
    label: "Picked up • Start trip",
    color: "bg-[#16A34A]",
  },
  in_progress: {
    status: "completed",
    label: "Complete trip",
    color: "bg-[#16A34A]",
  },
} as const;

const VEHICLE_ICON = {
  motorcycle: Bike,
  tricycle: CarTaxiFront,
  car: Car,
} as const;

// Rough distance, good enough for short hops
const metersBetween = (a: LngLat, b: LngLat) =>
  Math.hypot((a[0] - b[0]) * Math.cos((a[1] * Math.PI) / 180), a[1] - b[1]) *
  111_320;

const tap = () => {
  if (Platform.OS !== "web") void Haptics.selectionAsync();
};

const notifySuccess = () => {
  if (Platform.OS !== "web") {
    void Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }
};

const fail = (e: unknown) =>
  Alert.alert(
    "Something went wrong",
    e instanceof Error ? e.message : "Try again.",
  );

export default function Rider() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const isRider = useQuery(api.hatud.isRider);

  if (isRider === undefined) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F2F2F7]">
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!isRider) {
    return (
      <View
        className="flex-1 items-center justify-center bg-[#F2F2F7] px-8"
        style={{ paddingTop: insets.top }}
      >
        <View className="mb-4 h-16 w-16 items-center justify-center rounded-full bg-[#FF9500]/15">
          <ShieldAlert size={30} color="#C26A00" />
        </View>
        <Text className="text-center font-bold text-lg text-slate-900">
          Not an approved rider yet
        </Text>
        <Text className="mt-1.5 text-center text-sm leading-5 text-slate-500">
          Once your rider application is approved, you can go online and accept
          Hatud rides here.
        </Text>
        <Pressable
          onPress={() => router.back()}
          className="mt-6 rounded-full bg-slate-900 px-6 py-3"
        >
          <Text className="font-semibold text-sm text-white">Go Back</Text>
        </Pressable>
      </View>
    );
  }

  return <RiderDashboard />;
}

function RiderDashboard() {
  const router = useRouter();
  const insets = useSafeAreaInsets();

  const jobs = useQuery(api.hatud.myJobs);
  const open = useQuery(api.hatud.available);
  const accept = useMutation(api.hatud.accept);
  const update = useMutation(api.hatud.updateProgress);

  const [online, setOnline] = useState(false);
  const [myLoc, setMyLoc] = useState<LngLat | null>(null);
  const [focus, setFocus] = useState<LngLat | null>(null);
  const [phone, setPhone] = useState("");
  const [phoneModalVisible, setPhoneModalVisible] = useState(false);
  const [skippedIds, setSkippedIds] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void SecureStore.getItemAsync(PHONE_KEY)
      .then((saved) => saved && setPhone(saved))
      .catch(() => {});
  }, []);

  // Scheduled rides only take over within 1 hour of pickup
  const activeJob: Ride | null =
    jobs?.find(
      (r) =>
        r.status === "in_progress" ||
        r.status === "arriving" ||
        (r.status === "accepted" &&
          (r.mode === "now" ||
            (r.scheduledAt ?? 0) - Date.now() < 60 * 60 * 1000)),
    ) ?? null;

  // Next unskipped incoming request when online and free
  const incomingList = (open ?? []).filter((r) => !skippedIds.includes(r._id));
  const incomingRide: Ride | null =
    online && !activeJob ? (incomingList[0] ?? null) : null;

  // Auto-enable online state if rider already has an active job
  useEffect(() => {
    if (activeJob) setOnline(true);
  }, [activeJob?._id]);

  // Track rider GPS while online; stream to Convex only during an active ride
  const trackedId = activeJob?._id ?? null;

  useEffect(() => {
    let stopped = false;
    let sub: Location.LocationSubscription | undefined;

    void (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") return;

      const pos = await Location.getCurrentPositionAsync({});
      if (!stopped) {
        const init: LngLat = [pos.coords.longitude, pos.coords.latitude];
        setMyLoc(init);
        setFocus(init);
      }

      if (!online && !trackedId) return;

      const watcher = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        ({ coords }) => {
          const nextLoc: LngLat = [coords.longitude, coords.latitude];
          setMyLoc(nextLoc);
          if (trackedId) {
            void update({
              rideId: trackedId,
              riderLocation: { lng: coords.longitude, lat: coords.latitude },
            }).catch(() => {});
          }
        },
      );
      if (stopped) watcher.remove();
      else sub = watcher;
    })().catch(() => {});

    return () => {
      stopped = true;
      sub?.remove();
    };
  }, [online, trackedId, update]);

  const run = async (action: () => Promise<unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      await action();
      notifySuccess();
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
  };

  const handleAccept = (ride: Ride) => {
    if (phone.trim().length < 11) {
      setPhoneModalVisible(true);
      return;
    }
    tap();
    void run(async () => {
      await accept({
        rideId: ride._id,
        riderPhone: phone.trim(),
        riderLocation: myLoc ? { lng: myLoc[0], lat: myLoc[1] } : undefined,
      });
      if (ride.scheduledAt) {
        Alert.alert(
          "Scheduled ride accepted",
          `Pickup: ${new Date(ride.scheduledAt).toLocaleString("en-PH")}. It will appear here 1 hour before.`,
        );
      }
    });
  };

  // Map pins: show active job route, or preview incoming request route
  const previewRide = activeJob ?? incomingRide;
  const mapPickup: LngLat | null = previewRide
    ? [previewRide.pickup.lng, previewRide.pickup.lat]
    : null;
  const mapDest: LngLat | null = previewRide
    ? [previewRide.destination.lng, previewRide.destination.lat]
    : null;

  const activeTarget = activeJob
    ? activeJob.status === "in_progress"
      ? activeJob.destination
      : activeJob.pickup
    : null;

  // Redraw the rider's route only after moving 100 m, to spare the route server
  const [routeStart, setRouteStart] = useState<LngLat | null>(null);
  useEffect(() => {
    if (!myLoc) return;
    setRouteStart((prev) =>
      prev && metersBetween(prev, myLoc) < 100 ? prev : myLoc,
    );
  }, [myLoc]);

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      {/* Full-Screen Live Map */}
      <HatudMap
        pickup={mapPickup}
        destination={mapDest}
        focus={focus ?? mapPickup ?? myLoc}
        driver={myLoc}
        routeFrom={activeTarget ? routeStart : null}
        routeTo={activeTarget ? [activeTarget.lng, activeTarget.lat] : null}
        follow={!!activeJob}
        onPress={() => {}}
      />

      {/* Floating Top Bar */}
      <View
        pointerEvents="box-none"
        className="absolute left-4 right-4 z-10 flex-row items-center justify-between"
        style={{ top: insets.top + 8 }}
      >
        <Pressable
          accessibilityLabel="Back"
          onPress={() => router.back()}
          className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-md"
        >
          <ArrowLeft size={20} color="#1C1C1E" />
        </Pressable>

        {/* Status Pill */}
        <Pressable
          onPress={() => {
            if (activeJob) return;
            tap();
            setOnline((o) => !o);
          }}
          className={`flex-row items-center gap-2 rounded-full px-4 py-2.5 shadow-md ${
            online ? "bg-slate-900" : "bg-white"
          }`}
        >
          <View
            className={`h-2.5 w-2.5 rounded-full ${
              online ? "bg-[#34C759]" : "bg-slate-400"
            }`}
          />
          <Text
            className={`font-bold text-[13px] ${
              online ? "text-white" : "text-slate-700"
            }`}
          >
            {activeJob ? "On a Trip" : online ? "Online" : "Offline"}
          </Text>
        </Pressable>

        {/* Contact Number Button */}
        <Pressable
          accessibilityLabel="Rider phone number"
          onPress={() => setPhoneModalVisible(true)}
          className="h-11 w-11 items-center justify-center rounded-full bg-white shadow-md"
        >
          <Phone
            size={18}
            color={phone.trim().length >= 11 ? "#16A34A" : "#FF9500"}
          />
        </Pressable>
      </View>

      {/* Active Trip Floating Navigation Banner */}
      {activeJob && activeTarget && (
        <View
          className="absolute left-4 right-4 z-10 flex-row items-center gap-3 rounded-[20px] bg-slate-900 px-4 py-3.5 shadow-lg"
          style={{ top: insets.top + 64 }}
        >
          <View className="flex-1">
            <Text className="font-semibold text-[11px] uppercase tracking-wider text-slate-400">
              {activeJob.status === "in_progress"
                ? "Drop-off Destination"
                : "Head to Pickup"}
            </Text>
            <Text
              numberOfLines={1}
              className="mt-0.5 font-bold text-[15px] text-white"
            >
              {activeTarget.label}
            </Text>
          </View>
          <Pressable
            onPress={() => {
              tap();
              void Linking.openURL(
                `https://www.google.com/maps/dir/?api=1&destination=${activeTarget.lat},${activeTarget.lng}`,
              );
            }}
            className="flex-row items-center gap-1.5 rounded-full bg-[#007AFF] px-4 py-2.5"
          >
            <Navigation size={15} color="#fff" />
            <Text className="font-semibold text-xs text-white">Navigate</Text>
          </Pressable>
        </View>
      )}

      {/* Recenter Map Button */}
      {myLoc && (
        <Pressable
          accessibilityLabel="Recenter"
          onPress={() => {
            tap();
            setFocus([...myLoc]);
          }}
          className="absolute right-4 z-10 h-11 w-11 items-center justify-center rounded-full bg-white shadow-md"
          style={{ bottom: activeJob || incomingRide ? 320 : 180 }}
        >
          <LocateFixed size={20} color="#007AFF" />
        </Pressable>
      )}

      {/* Bottom Sheet: 4 States (Active Trip / Incoming Request / Online Idle / Offline) */}
      <View
        className="absolute bottom-0 left-0 right-0 rounded-t-[28px] bg-white px-5 pt-3"
        style={{
          paddingBottom: Math.max(insets.bottom, 16) + 8,
          shadowColor: "#000",
          shadowOpacity: 0.14,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: -6 },
          elevation: 20,
        }}
      >
        <View className="mb-3 h-[5px] w-10 self-center rounded-full bg-black/15" />

        {/* STATE 1: ACTIVE TRIP */}
        {activeJob ? (
          <View className="gap-3.5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="rounded-full bg-[#007AFF]/10 px-3 py-1">
                  <Text className="font-bold text-xs uppercase text-[#007AFF]">
                    {activeJob.status.replace("_", " ")}
                  </Text>
                </View>
                <Text className="font-medium text-xs text-slate-500">
                  {activeJob.distanceKm.toFixed(1)} km • ~{activeJob.etaMin} min
                </Text>
              </View>
              <Text className="font-bold text-xl text-slate-900">
                ₱{activeJob.fare}{" "}
                <Text className="text-xs font-semibold text-slate-500">
                  ({activeJob.paymentMethod === "cash" ? "Cash" : "GCash"})
                </Text>
              </Text>
            </View>

            <RouteBox ride={activeJob} />

            {activeJob.notes.length > 0 && (
              <Text className="text-xs font-medium text-slate-500">
                Note: {activeJob.notes.join(" • ")}
              </Text>
            )}

            {NEXT[activeJob.status as keyof typeof NEXT] &&
              (() => {
                const next = NEXT[activeJob.status as keyof typeof NEXT];
                return (
                  <Pressable
                    disabled={busy}
                    onPress={() =>
                      void run(() =>
                        update({ rideId: activeJob._id, status: next.status }),
                      )
                    }
                    className={`flex-row items-center justify-center gap-2 rounded-[16px] py-4 ${next.color} ${
                      busy ? "opacity-50" : ""
                    }`}
                  >
                    {busy ? (
                      <ActivityIndicator color="#fff" />
                    ) : (
                      <>
                        <Check size={18} color="#fff" />
                        <Text className="font-bold text-[16px] text-white">
                          {next.label}
                        </Text>
                      </>
                    )}
                  </Pressable>
                );
              })()}
          </View>
        ) : /* STATE 2: INCOMING RIDE REQUEST */
        incomingRide ? (
          <View className="gap-3.5">
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-2">
                <View className="h-9 w-9 items-center justify-center rounded-full bg-[#16A34A]/15">
                  {(() => {
                    const Icon = VEHICLE_ICON[incomingRide.vehicle] ?? Bike;
                    return <Icon size={18} color="#16A34A" />;
                  })()}
                </View>
                <View>
                  <Text className="font-bold text-[15px] capitalize text-slate-900">
                    New {incomingRide.vehicle} Request
                  </Text>
                  <Text className="text-xs text-slate-500">
                    {incomingRide.distanceKm.toFixed(1)} km • ~
                    {incomingRide.etaMin} min
                    {incomingList.length > 1
                      ? ` • +${incomingList.length - 1} more`
                      : ""}
                  </Text>
                </View>
              </View>

              <View className="items-end">
                <Text className="font-extrabold text-[22px] text-[#16A34A]">
                  ₱{incomingRide.fare}
                </Text>
                <Text className="font-semibold text-[11px] uppercase text-slate-400">
                  {incomingRide.paymentMethod}
                </Text>
              </View>
            </View>

            {incomingRide.scheduledAt && (
              <View className="flex-row items-center gap-1.5 rounded-[12px] bg-[#007AFF]/10 px-3 py-2">
                <CalendarClock size={14} color="#007AFF" />
                <Text className="font-semibold text-xs text-[#004A99]">
                  Scheduled:{" "}
                  {new Date(incomingRide.scheduledAt).toLocaleString("en-PH", {
                    month: "short",
                    day: "numeric",
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Text>
              </View>
            )}

            <RouteBox ride={incomingRide} />

            <View className="flex-row gap-2.5">
              <Pressable
                onPress={() => {
                  tap();
                  setSkippedIds((prev) => [...prev, incomingRide._id]);
                }}
                className="items-center justify-center rounded-[16px] bg-[#F2F2F7] px-5 py-4"
              >
                <X size={20} color="#64748B" />
              </Pressable>
              <Pressable
                disabled={busy}
                onPress={() => handleAccept(incomingRide)}
                className={`flex-1 items-center justify-center rounded-[16px] bg-[#16A34A] py-4 ${
                  busy ? "opacity-50" : ""
                }`}
              >
                {busy ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text className="font-bold text-[16px] text-white">
                    Accept Ride
                  </Text>
                )}
              </Pressable>
            </View>
          </View>
        ) : /* STATE 3: ONLINE & WAITING */
        online ? (
          <View className="items-center gap-3 py-2">
            <View className="flex-row items-center gap-2.5">
              <Radar size={20} color="#16A34A" />
              <Text className="font-bold text-[17px] text-slate-900">
                Finding passengers nearby...
              </Text>
            </View>
            <Text className="text-center text-xs text-slate-500">
              {skippedIds.length > 0
                ? "You skipped earlier requests."
                : "New ride requests will pop up here automatically."}
            </Text>

            <View className="mt-1 w-full flex-row gap-2.5">
              {skippedIds.length > 0 && (
                <Pressable
                  onPress={() => setSkippedIds([])}
                  className="flex-1 items-center rounded-[14px] bg-[#F2F2F7] py-3.5"
                >
                  <Text className="font-semibold text-sm text-slate-800">
                    Show Skipped
                  </Text>
                </Pressable>
              )}
              <Pressable
                onPress={() => {
                  tap();
                  setOnline(false);
                }}
                className="flex-1 flex-row items-center justify-center gap-2 rounded-[14px] bg-[#FF3B30]/10 py-3.5"
              >
                <Power size={16} color="#FF3B30" />
                <Text className="font-semibold text-sm text-[#FF3B30]">
                  Go Offline
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          /* STATE 4: OFFLINE */
          <View className="gap-3 py-1">
            <View>
              <Text className="font-bold text-[19px] text-slate-900">
                You&apos;re offline
              </Text>
              <Text className="mt-0.5 text-[13px] text-slate-500">
                Go online to start receiving Hatud ride requests in San Jose.
              </Text>
            </View>
            <Pressable
              onPress={() => {
                tap();
                if (phone.trim().length < 11) {
                  setPhoneModalVisible(true);
                  return;
                }
                setOnline(true);
              }}
              className="flex-row items-center justify-center gap-2 rounded-[16px] bg-[#16A34A] py-4"
            >
              <Power size={18} color="#fff" />
              <Text className="font-bold text-[16px] text-white">
                Go Online
              </Text>
            </Pressable>
          </View>
        )}
      </View>

      {/* One-time Rider Mobile Number Modal */}
      <Modal
        visible={phoneModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setPhoneModalVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 justify-end bg-black/40"
        >
          <Pressable
            className="absolute inset-0"
            onPress={() => setPhoneModalVisible(false)}
          />
          <View
            className="gap-4 rounded-t-[28px] bg-white px-5 pt-4"
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 12 }}
          >
            <View className="h-[5px] w-10 self-center rounded-full bg-black/15" />
            <View>
              <Text className="font-bold text-[19px] text-slate-900">
                Rider Contact Number
              </Text>
              <Text className="mt-1 text-[13px] text-slate-500">
                Passengers will use this number to call or text you during a
                ride.
              </Text>
            </View>
            <TextInput
              value={phone}
              onChangeText={setPhone}
              placeholder="09171234567"
              placeholderTextColor="#8E8E93"
              keyboardType="phone-pad"
              maxLength={13}
              autoFocus
              className="rounded-[14px] bg-[#F2F2F7] px-4 py-3.5 font-semibold text-[16px] text-slate-900"
            />
            <Pressable
              onPress={() => {
                if (phone.trim().length < 11) {
                  Alert.alert(
                    "Invalid number",
                    "Enter an 11-digit mobile number.",
                  );
                  return;
                }
                void SecureStore.setItemAsync(PHONE_KEY, phone.trim());
                setPhoneModalVisible(false);
                if (!online) setOnline(true);
              }}
              className="items-center rounded-[14px] bg-[#16A34A] py-4"
            >
              <Text className="font-bold text-[15px] text-white">
                Save & Go Online
              </Text>
            </Pressable>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

function RouteBox({ ride }: { ride: Ride }) {
  return (
    <View className="rounded-[16px] bg-[#F2F2F7] px-3.5 py-3">
      <View className="flex-row items-start gap-2.5">
        <View className="items-center pt-1">
          <View className="h-2.5 w-2.5 rounded-full bg-[#34C759]" />
          <View className="my-1 h-5 w-[1.5px] bg-slate-300" />
          <View className="h-2.5 w-2.5 rounded-full bg-[#FF3B30]" />
        </View>
        <View className="flex-1 gap-2.5">
          <View>
            <Text className="font-semibold text-[10px] tracking-wider text-slate-400">
              PICKUP
            </Text>
            <Text
              numberOfLines={1}
              className="font-semibold text-[13px] text-slate-900"
            >
              {ride.pickup.label}
            </Text>
          </View>
          <View>
            <Text className="font-semibold text-[10px] tracking-wider text-slate-400">
              DROP-OFF
            </Text>
            <Text
              numberOfLines={1}
              className="font-semibold text-[13px] text-slate-900"
            >
              {ride.destination.label}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}
