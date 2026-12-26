import HatudMap from "@/components/HatudMap";
import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import {
  loadHatudPlaces,
  storeHatudPlaces,
  type HatudPlace,
  type HatudPlaces,
} from "@/lib/hatud-places";
import { useAuth } from "@clerk/expo";
import type { LngLat } from "@maplibre/maplibre-react-native";
import { useMutation, useQuery } from "convex/react";
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Haptics from "expo-haptics";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import { api } from "../../../convex/_generated/api";

import {
  ArrowLeft,
  ArrowUpDown,
  Ban,
  Bike,
  Bookmark,
  Calendar,
  CalendarClock,
  Camera,
  Car,
  CarTaxiFront,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  LocateFixed,
  MapPin,
  MapPinOff,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  UserRound,
  X,
  Zap,
} from "lucide-react-native";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type ReactNode,
} from "react";
import {
  ActivityIndicator,
  Alert,
  AppState,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  useWindowDimensions,
  View,
  type PressableProps,
} from "react-native";
import Animated, {
  Easing,
  FadeIn,
  FadeInDown,
  FadeInUp,
  FadeOut,
  FadeOutUp,
  LinearTransition,
  SlideInRight,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const RATES = {
  motorcycle: {
    label: "Motor",
    desc: "1 pax • Fastest",
    icon: "🏍️",
    base: 30,
    perKm: 12,
  },
  tricycle: {
    label: "Tricycle",
    desc: "Up to 7 pax • Covered",
    icon: "🛺",
    base: 20,
    perKm: 10,
  },
  car: {
    label: "Car",
    desc: "4 pax • Aircon",
    icon: "🚗",
    base: 60,
    perKm: 25,
  },
} as const;
type Vehicle = keyof typeof RATES;

const fareFor = (v: Vehicle, km: number) =>
  Math.round(RATES[v].base + km * RATES[v].perKm);

const NOTES = ["Wait by gate", "Have ₱500 bill", "Call on arrival"];
const QUICK_PLACES = ["Sibalom Public Market", "University of Antique"];
const SAN_JOSE: LngLat = [121.9415, 10.7467];
const REQUIRE_SAFETY_CHECK = false; //make it true to enable the verification
// test only

// const ALLOW_PROCEED = __DEV__;
const PLUS_CODE = /^[0-9A-Z]{4,8}\+[0-9A-Z]*(\s|$)/;

function distanceKm(a: LngLat, b: LngLat) {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b[1] - a[1]);
  const dLng = toRad(b[0] - a[0]);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a[1])) * Math.cos(toRad(b[1])) * Math.sin(dLng / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
}

const tap = () => {
  if (Platform.OS !== "web") void Haptics.selectionAsync();
};
const notify = (type: Haptics.NotificationFeedbackType) => {
  if (Platform.OS !== "web") void Haptics.notificationAsync(type);
};

type Mode = "now" | "later";
type SafetyStep = "overview" | "selfie" | "camera";

const MANILA_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const MIN_LEAD_MS = 2 * 60 * 60 * 1000;
const CANCEL_BEFORE_MS = 60 * 60 * 1000;
const STEP_MS = 30 * 60 * 1000;
const FIRST_SLOT_MIN = 0;
const LAST_SLOT_MIN = 23 * 60 + 30;
const DAYS_AHEAD = 7;
const SAFETY_KEY_PREFIX = "hatud-safety-verified";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const earliestPickup = (now: number) =>
  Math.ceil((now + MIN_LEAD_MS) / STEP_MS) * STEP_MS;

const manilaDayStart = (ts: number) =>
  Math.floor((ts + MANILA_MS) / DAY_MS) * DAY_MS - MANILA_MS;

function slotsFor(dayStart: number, now: number) {
  const min = earliestPickup(now);
  const out: number[] = [];
  for (let m = FIRST_SLOT_MIN; m <= LAST_SLOT_MIN; m += 30) {
    const ts = dayStart + m * 60 * 1000;
    if (ts >= min) out.push(ts);
  }
  return out;
}
const fmtDate = (ts: number) => {
  const d = new Date(ts + MANILA_MS);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};

const fmtTime = (ts: number) => {
  const d = new Date(ts + MANILA_MS);
  const h = d.getUTCHours();
  const m = d.getUTCMinutes();
  return `${h % 12 || 12}:${String(m).padStart(2, "0")} ${h >= 12 ? "PM" : "AM"}`;
};

const dayName = (dayStart: number, todayStart: number) => {
  const diff = Math.round((dayStart - todayStart) / DAY_MS);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  return WEEKDAYS[new Date(dayStart + MANILA_MS).getUTCDay()];
};

const INTRO_POINTS = [
  {
    Icon: Navigation,
    title: "Arrives when you need it",
    desc: "Your ride is set for the exact pickup time you choose.",
  },
  {
    Icon: Clock,
    title: "Smooth pickups, take your time",
    desc: "Running late? Your driver waits up to 15 mins.",
  },
  {
    Icon: Ban,
    title: "Easy to cancel",
    desc: "No charge up to 1 hour before pickup.",
  },
];

const labelCache = new Map<string, string | null>();

async function labelFor(c: LngLat): Promise<string | null> {
  if (Platform.OS === "web") return null;

  const key = `${c[0].toFixed(5)},${c[1].toFixed(5)}`;
  if (labelCache.has(key)) return labelCache.get(key) ?? null;

  const label = (await nominatimLabel(c)) ?? (await expoLabel(c));
  labelCache.set(key, label);
  return label;
}

async function nominatimLabel(c: LngLat): Promise<string | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=en&lat=${c[1]}&lon=${c[0]}`,
      {
        signal: controller.signal,
        headers: { "User-Agent": "CartmanApp/1.0 (student project)" },
      },
    );
    if (!res.ok) return null;
    const d = await res.json();
    const a = d?.address;
    if (!a) return null;

    const isRoad = d.category === "highway";
    const poi = !isRoad && d.name ? d.name : null;

    const barangay = a.suburb || a.village || a.neighbourhood || a.quarter;
    const town = a.municipality || a.town || a.city;

    return poi || barangay || a.road || town || null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function expoLabel(c: LngLat): Promise<string | null> {
  try {
    const [a] = await Location.reverseGeocodeAsync({
      latitude: c[1],
      longitude: c[0],
    });
    if (!a) return null;

    const broad = [a.subregion, a.region]
      .filter(Boolean)
      .map((s) => s!.toLowerCase());
    const usable = (s?: string | null): s is string =>
      !!s &&
      !PLUS_CODE.test(s) &&
      !/^\d+$/.test(s) &&
      !broad.includes(s.toLowerCase());

    if (usable(a.district)) return a.district;
    return [a.name, a.street].find(usable) ?? (usable(a.city) ? a.city : null);
  } catch {
    return null;
  }
}

type PressableScaleProps = Omit<PressableProps, "children"> & {
  className?: string;
  containerClassName?: string;
  entering?: ComponentProps<typeof Animated.View>["entering"];
  children?: ReactNode;
};

type SearchResult = HatudPlace & { sub: string };

async function searchPlaces(
  q: string,
  signal: AbortSignal,
): Promise<SearchResult[]> {
  const [lng, lat] = [121.9415, 10.7467];
  const d = 0.25; // ~25 km box around San Jose
  const url =
    `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=ph` +
    `&accept-language=en&bounded=1&viewbox=${lng - d},${lat + d},${lng + d},${lat - d}` +
    `&q=${encodeURIComponent(q)}`;
  const res = await fetch(url, {
    signal,
    headers: { "User-Agent": "CartmanApp/1.0 (student project)" },
  });
  if (!res.ok) throw new Error(`Search failed: ${res.status}`);
  const rows: any[] = await res.json();
  return rows.map((r) => {
    const parts = String(r.display_name)
      .split(",")
      .map((s) => s.trim());
    return {
      id: String(r.place_id),
      name: r.name || parts[0],
      sub: parts.slice(1, 3).join(", "),
      coordinate: [parseFloat(r.lon), parseFloat(r.lat)] as LngLat,
    };
  });
}

function PressableScale({
  containerClassName,
  entering,
  children,
  onPressIn,
  onPressOut,
  ...props
}: PressableScaleProps) {
  const scale = useSharedValue(1);
  const style = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Animated.View
      entering={entering}
      style={style}
      className={containerClassName}
    >
      <Pressable
        {...props}
        onPressIn={(e) => {
          scale.value = withSpring(0.97, { damping: 15, stiffness: 300 });
          onPressIn?.(e);
        }}
        onPressOut={(e) => {
          scale.value = withSpring(1, { damping: 15, stiffness: 300 });
          onPressOut?.(e);
        }}
      >
        {children}
      </Pressable>
    </Animated.View>
  );
}

function PulseDot({ className = "bg-[#007AFF]" }: { className?: string }) {
  const opacity = useSharedValue(1);
  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withTiming(0.3, { duration: 600 }),
        withTiming(1, { duration: 600 }),
      ),
      -1,
    );
  }, [opacity]);
  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
  return (
    <Animated.View
      style={style}
      className={`h-2 w-2 rounded-full ${className}`}
    />
  );
}

function ProgressBar({ value }: { value: number }) {
  const progress = useSharedValue(value);
  useEffect(() => {
    progress.value = withTiming(value, {
      duration: 120,
      easing: Easing.linear,
    });
  }, [value, progress]);
  const style = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%`,
  }));
  return (
    <View className="h-1.5 overflow-hidden rounded-full bg-[#E5E5EA]">
      <Animated.View
        className="h-1.5 rounded-full bg-[#007AFF]"
        style={style}
      />
    </View>
  );
}

export default function Hatud() {
  const { isLoaded, isSignedIn, userId } = useAuth();
  const router = useRouter();
  const { mode: modeParam } = useLocalSearchParams<{ mode?: string }>();
  const { height } = useWindowDimensions();
  const tabPadding = useTabBarPadding();
  const insets = useSafeAreaInsets();
  const [pickup, setPickup] = useState<LngLat | null>(null);
  const [destination, setDestination] = useState<LngLat | null>(null);
  const [pendingDestination, setPendingDestination] = useState<LngLat | null>(
    null,
  );
  const [confirmDestinationVisible, setConfirmDestinationVisible] =
    useState(false);
  const [focus, setFocus] = useState<LngLat | null>(null);
  const [active, setActive] = useState<"pickup" | "destination">("pickup");
  const [locationError, setLocationError] = useState<string | null>(null);
  const [locating, setLocating] = useState(true);
  const [savedPlaces, setSavedPlaces] = useState<HatudPlace[]>([]);
  const [recentPlaces, setRecentPlaces] = useState<HatudPlace[]>([]);
  const [placesReady, setPlacesReady] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);
  const [savePlaceVisible, setSavePlaceVisible] = useState(false);
  const [newPlaceName, setNewPlaceName] = useState("");
  const [savePlaceError, setSavePlaceError] = useState<string | null>(null);
  const [editingPlaces, setEditingPlaces] = useState(false);
  const [driver, setDriver] = useState<LngLat | null>(null);
  const [demoRunning, setDemoRunning] = useState(false);
  const [demoProgress, setDemoProgress] = useState(0);
  const [vehicle, setVehicle] = useState<Vehicle>("motorcycle");
  const [payment, setPayment] = useState<"cash" | "gcash">("cash");
  const [notes, setNotes] = useState<string[]>([]);
  const activeRide = useQuery(api.hatud.myActive, isSignedIn ? {} : "skip");
  const createRide = useMutation(api.hatud.create);
  const cancelRide = useMutation(api.hatud.cancel);
  const [booking, setBooking] = useState(false);

  const booked = !!activeRide;
  const lock =
    activeRide && activeRide.mode === "later" && activeRide.scheduledAt
      ? { fare: activeRide.fare, pickupAt: activeRide.scheduledAt }
      : null;
  const [pickupName, setPickupName] = useState<string | null>(null);
  const [destinationName, setDestinationName] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const [sheetH, setSheetH] = useState(0);
  const outOfArea = !!pickup && distanceKm(pickup, SAN_JOSE) > 30;
  const toggleCollapsed = (next?: boolean) => setCollapsed((c) => next ?? !c);
  const [routeInfo, setRouteInfo] = useState<{
    km: number;
    minutes: number;
  } | null>(null);

  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const searchActive = query.trim().length >= 3;

  const [mode, setMode] = useState<Mode>(
    modeParam === "later" ? "later" : "now",
  );
  const [clock, setClock] = useState(() => Date.now());
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const cameraRef = useRef<CameraView>(null);
  const [safetyVisible, setSafetyVisible] = useState(false);
  const [safetyStep, setSafetyStep] = useState<SafetyStep>("overview");
  const [safetyChecked, setSafetyChecked] = useState(false);
  const [safetyLoaded, setSafetyLoaded] = useState(false);
  const [safetyAgreed, setSafetyAgreed] = useState(false);
  const [safetyError, setSafetyError] = useState<string | null>(null);
  const [capturingSelfie, setCapturingSelfie] = useState(false);
  const [introVisible, setIntroVisible] = useState(false);
  const introSeen = useRef(false);
  const [scheduleDay, setScheduleDay] = useState<number | null>(null);
  const [scheduleTime, setScheduleTime] = useState<number | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  const [scheduleSheetVisible, setScheduleSheetVisible] = useState(false);
  const [draftDay, setDraftDay] = useState<number | null>(null);
  const [draftTime, setDraftTime] = useState<number | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [openField, setOpenField] = useState<"date" | "time" | null>(null);
  const schedulePrompted = useRef(false);

  useEffect(() => {
    if (modeParam === "later") {
      setMode("later");
      if (!introSeen.current) setIntroVisible(true);
    }
  }, [modeParam]);

  useEffect(() => {
    if (!isLoaded || !isSignedIn) return;

    let cancelled = false;
    setSafetyLoaded(false);
    setSafetyChecked(false);
    const key = `${SAFETY_KEY_PREFIX}:${userId ?? "anonymous"}`;
    void (async () => {
      try {
        let value: string | null;
        if (Platform.OS === "web") {
          value = globalThis.localStorage.getItem(key);
        } else {
          const SecureStore = await import("expo-secure-store");
          value = await SecureStore.getItemAsync(key);
        }
        if (!cancelled) setSafetyChecked(value === "true");
      } catch {
        if (!cancelled) {
          setSafetyError(
            "Could not check your safety verification status. Please try again.",
          );
        }
      } finally {
        if (!cancelled) setSafetyLoaded(true);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isLoaded, isSignedIn, userId]);

  useEffect(() => {
    if (mode !== "later") return;
    setClock(Date.now());
    const id = setInterval(() => setClock(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [mode]);

  useEffect(() => {
    const q = query.trim();
    if (q.length < 3) {
      setResults([]);
      setSearching(false);
      setSearchError(null);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    const t = setTimeout(() => {
      searchPlaces(q, controller.signal)
        .then((r) => {
          setResults(r);
          setSearchError(null);
        })
        .catch((e: unknown) => {
          if ((e as Error)?.name === "AbortError") return;
          setSearchError("Couldn't search. Check your connection.");
        })
        .finally(() => {
          if (!controller.signal.aborted) setSearching(false);
        });
    }, 600);
    return () => {
      clearTimeout(t);
      controller.abort();
    };
  }, [query]);

  const later = mode === "later";
  const todayStart = manilaDayStart(clock);
  const dayOptions = useMemo(
    () =>
      Array.from(
        { length: DAYS_AHEAD },
        (_, i) => todayStart + i * DAY_MS,
      ).filter((d) => slotsFor(d, clock).length > 0),
    [todayStart, clock],
  );

  const presets = useMemo(() => {
    const soonest = earliestPickup(clock);
    const at = (dayOffset: number, hour: number) =>
      todayStart + dayOffset * DAY_MS + hour * HOUR_MS;
    const list = [
      { label: "In 2 hours", ts: soonest },
      { label: "Tonight 7 PM", ts: at(0, 19) },
      { label: "Tomorrow 7 AM", ts: at(1, 7) },
      { label: "Tomorrow 5 PM", ts: at(1, 17) },
    ];
    const seen = new Set<number>();
    return list.filter((p) => {
      if (p.ts < soonest || seen.has(p.ts)) return false;
      seen.add(p.ts);
      return true;
    });
  }, [clock, todayStart]);

  const activeDay =
    scheduleDay !== null && dayOptions.includes(scheduleDay)
      ? scheduleDay
      : (dayOptions[0] ?? null);
  const timeSlots = activeDay === null ? [] : slotsFor(activeDay, clock);
  const pickupAt =
    scheduleTime !== null && timeSlots.includes(scheduleTime)
      ? scheduleTime
      : null;

  const draftActiveDay =
    draftDay !== null && dayOptions.includes(draftDay)
      ? draftDay
      : (dayOptions[0] ?? null);
  const draftSlots =
    draftActiveDay === null ? [] : slotsFor(draftActiveDay, clock);
  const draftPickupAt =
    draftTime !== null && draftSlots.includes(draftTime) ? draftTime : null;

  const shownPickupAt = booked && lock ? lock.pickupAt : pickupAt;
  const pickupLabel =
    shownPickupAt !== null
      ? `${dayName(manilaDayStart(shownPickupAt), todayStart)}, ${fmtDate(shownPickupAt)} • ${fmtTime(shownPickupAt)}`
      : null;

  const openScheduleSheet = useCallback(() => {
    if (booked) return;
    const now = Date.now();
    const start = pickupAt ?? earliestPickup(now);
    setClock(now);
    setDraftTime(start);
    setDraftDay(manilaDayStart(start));
    setDraftError(null);
    setOpenField(null);
    setScheduleSheetVisible(true);
  }, [booked, pickupAt]);

  const pickDraftDay = (d: number) => {
    tap();
    const offset =
      draftPickupAt !== null
        ? draftPickupAt - manilaDayStart(draftPickupAt)
        : null;
    const slots = slotsFor(d, clock);
    const keep = offset !== null ? d + offset : null;
    setDraftDay(d);
    setDraftTime(
      keep !== null && slots.includes(keep) ? keep : (slots[0] ?? null),
    );
    setDraftError(null);
    setOpenField(null);
  };

  const pickDraftTime = (t: number) => {
    tap();
    setDraftTime(t);
    setDraftError(null);
    setOpenField(null);
  };

  const pickPreset = (ts: number) => {
    tap();
    setDraftDay(manilaDayStart(ts));
    setDraftTime(ts);
    setDraftError(null);
    setOpenField(null);
  };

  const confirmSchedule = () => {
    if (draftPickupAt === null) {
      notify(Haptics.NotificationFeedbackType.Error);
      setDraftError("Select a date and time.");
      return;
    }
    if (draftPickupAt < earliestPickup(Date.now())) {
      notify(Haptics.NotificationFeedbackType.Error);
      setClock(Date.now());
      setDraftTime(null);
      setDraftError(
        "Pickup must be at least 2 hours from now. Please pick a later time.",
      );
      return;
    }
    tap();
    setScheduleDay(manilaDayStart(draftPickupAt));
    setScheduleTime(draftPickupAt);
    setScheduleError(null);
    setDraftError(null);
    setOpenField(null);
    setScheduleSheetVisible(false);
  };

  useEffect(() => {
    setPickupName(null);
    if (!pickup) return;
    let cancelled = false;
    void labelFor(pickup).then((n) => !cancelled && setPickupName(n));
    return () => {
      cancelled = true;
    };
  }, [pickup]);

  useEffect(() => {
    setDestinationName(null);
    if (!destination) return;
    let cancelled = false;
    void labelFor(destination).then((n) => !cancelled && setDestinationName(n));
    return () => {
      cancelled = true;
    };
  }, [destination]);

  const km =
    pickup && destination
      ? (routeInfo?.km ?? distanceKm(pickup, destination) * 1.3)
      : null;
  const fare = km === null ? null : fareFor(vehicle, km);
  const shownFare = activeRide?.fare ?? fare;
  const etaMin =
    km === null
      ? null
      : routeInfo
        ? Math.max(2, Math.round(routeInfo.minutes))
        : Math.max(2, Math.round((km / 25) * 60));
  const routeMode = km !== null && fare !== null && etaMin !== null;
  const fareIsEstimate = routeMode && !routeInfo && !booked;

  useEffect(() => {
    if (!routeMode || !later) {
      schedulePrompted.current = false;
      return;
    }
    if (
      demoRunning ||
      booked ||
      pickupAt !== null ||
      introVisible ||
      schedulePrompted.current
    ) {
      return;
    }
    schedulePrompted.current = true;
    openScheduleSheet();
  }, [
    routeMode,
    later,
    demoRunning,
    booked,
    pickupAt,
    introVisible,
    openScheduleSheet,
  ]);

  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const placesRef = useRef<HatudPlaces>({ saved: [], recent: [] });
  const placesWriteQueue = useRef<Promise<void>>(Promise.resolve());
  const pickupChosen = useRef(false);
  const locationErrorShown = useRef(false);
  const rideId = activeRide?._id;
  useEffect(() => {
    if (!activeRide || demoRunning) return;
    pickupChosen.current = true;
    setPickup([activeRide.pickup.lng, activeRide.pickup.lat]);
    setDestination([activeRide.destination.lng, activeRide.destination.lat]);
    setVehicle(activeRide.vehicle);
    setPayment(activeRide.paymentMethod);
    setMode(activeRide.mode);
  }, [rideId, demoRunning]);

  const riderLng = activeRide?.riderLocation?.lng;
  const riderLat = activeRide?.riderLocation?.lat;
  useEffect(() => {
    if (demoRunning) return;
    setDriver(
      riderLng !== undefined && riderLat !== undefined
        ? [riderLng, riderLat]
        : null,
    );
  }, [riderLng, riderLat, demoRunning]);

  const rideStatus = activeRide
    ? {
        searching: "Searching for a driver...",
        scheduled: "Waiting for a driver",
        accepted: "Driver assigned",
        arriving: "Driver is on the way",
        in_progress: "Trip in progress",
        completed: "Trip completed",
        cancelled: "Ride cancelled",
      }[activeRide.status]
    : null;
  const locationRequestInProgress = useRef(false);

  useEffect(() => {
    let cancelled = false;
    void loadHatudPlaces()
      .then((places) => {
        if (cancelled) return;
        placesRef.current = places;
        setSavedPlaces(places.saved);
        setRecentPlaces(places.recent);
      })
      .catch((error: unknown) => {
        console.error("Failed to load saved Hatud places.", error);
        if (!cancelled) {
          setPlacesError("Saved places couldn't be loaded from this device.");
        }
      })
      .finally(() => {
        if (!cancelled) setPlacesReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const updatePlaces = useCallback(
    (update: (places: HatudPlaces) => HatudPlaces) => {
      placesWriteQueue.current = placesWriteQueue.current
        .then(async () => {
          const next = update(placesRef.current);
          await storeHatudPlaces(next);
          placesRef.current = next;
          setSavedPlaces(next.saved);
          setRecentPlaces(next.recent);
          setPlacesError(null);
        })
        .catch((error: unknown) => {
          console.error("Failed to save Hatud places.", error);
          setPlacesError("Saved places couldn't be updated on this device.");
        });
    },
    [],
  );

  const recordRecentDestination = useCallback(
    async (coordinate: LngLat) => {
      if (!placesReady) return;

      let name = `${coordinate[1].toFixed(4)}, ${coordinate[0].toFixed(4)}`;
      name = (await labelFor(coordinate)) ?? name;

      const id = `${coordinate[0].toFixed(4)},${coordinate[1].toFixed(4)}`;
      updatePlaces((places) => {
        const savedPlace = places.saved.find(
          (place) =>
            `${place.coordinate[0].toFixed(4)},${place.coordinate[1].toFixed(4)}` ===
            id,
        );
        return {
          ...places,
          recent: [
            { id, name: savedPlace?.name ?? name, coordinate },
            ...places.recent.filter((place) => place.id !== id),
          ].slice(0, 5),
        };
      });
    },
    [placesReady, updatePlaces],
  );

  const saveSelectedPlace = () => {
    const name = newPlaceName.trim();
    if (!placesReady) {
      setSavePlaceError("Saved places are still loading. Please try again.");
      return;
    }
    if (!destination || !name) {
      setSavePlaceError("Choose a name for this place.");
      return;
    }

    const existing = savedPlaces.find(
      (place) => place.name.toLowerCase() === name.toLowerCase(),
    );
    if (!existing && savedPlaces.length >= 10) {
      setSavePlaceError(
        "You can save up to 10 places. Remove one to add another.",
      );
      return;
    }

    const place: HatudPlace = {
      id: existing?.id ?? `${name.toLowerCase()}-${Date.now()}`,
      name,
      coordinate: destination,
    };
    const recentId = `${destination[0].toFixed(4)},${destination[1].toFixed(4)}`;
    updatePlaces((places) => ({
      ...places,
      saved: [
        place,
        ...places.saved.filter(
          (saved) => saved.name.toLowerCase() !== name.toLowerCase(),
        ),
      ],
      recent: [
        { ...place, id: recentId },
        ...places.recent.filter((recent) => recent.id !== recentId),
      ].slice(0, 5),
    }));
    notify(Haptics.NotificationFeedbackType.Success);
    setSavePlaceVisible(false);
    setNewPlaceName("");
    setSavePlaceError(null);
  };

  const removeSavedPlace = (id: string) => {
    updatePlaces((places) => ({
      ...places,
      saved: places.saved.filter((place) => place.id !== id),
    }));
  };

  const removeRecentPlace = (id: string) => {
    updatePlaces((places) => ({
      ...places,
      recent: places.recent.filter((place) => place.id !== id),
    }));
  };

  const selectPlace = (place: HatudPlace) => {
    tap();
    setQuery("");
    setPendingDestination(null);
    setConfirmDestinationVisible(false);
    setDestination(place.coordinate);
    setFocus(place.coordinate);
    setActive("destination");
    const recentId = `${place.coordinate[0].toFixed(4)},${place.coordinate[1].toFixed(4)}`;
    updatePlaces((places) => ({
      ...places,
      recent: [
        { ...place, id: recentId },
        ...places.recent.filter((recent) => recent.id !== recentId),
      ].slice(0, 5),
    }));
  };

  const pickSearchResult = (r: SearchResult) => {
    if (active === "pickup") {
      tap();
      setQuery("");
      setResults([]);
      pickupChosen.current = true;
      locationErrorShown.current = false;
      setLocationError(null);
      setPickup(r.coordinate);
      setFocus(r.coordinate);
      setActive("destination");
    } else {
      setResults([]);
      selectPlace({ id: r.id, name: r.name, coordinate: r.coordinate });
    }
  };

  const swapPoints = () => {
    tap();
    pickupChosen.current = true;
    setPickup(destination);
    setDestination(pickup);
  };

  const quickAdd = (name: string) => {
    if (!destination) {
      setActive("destination");
      return;
    }
    setNewPlaceName(name);
    setSavePlaceError(null);
    setSavePlaceVisible(true);
  };

  const openLocationSettings = async () => {
    try {
      const perm = await Location.getForegroundPermissionsAsync();

      if (Platform.OS === "android" && perm.status === "granted") {
        try {
          await Linking.sendIntent("android.settings.LOCATION_SOURCE_SETTINGS");
          return;
        } catch {}
      }

      if (perm.status !== "granted" && perm.canAskAgain) {
        const req = await Location.requestForegroundPermissionsAsync();
        if (req.status === "granted") {
          requestPickupLocation();
          return;
        }
      }
    } catch (error) {
      console.error("Failed to open location settings.", error);
    }

    await Linking.openSettings();
  };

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

  const applyCurrentLocation = useCallback((p: LngLat | null) => {
    if (!p) {
      if (!pickupChosen.current) {
        locationErrorShown.current = true;
        setLocationError("Location access is off — enable GPS for pickup");
      }
    } else if (!pickupChosen.current) {
      locationErrorShown.current = false;
      setLocationError(null);
      setPickup(p);
      setFocus(p);
      setActive("destination");
    }
    setLocating(false);
  }, []);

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
    setQuery("");
    setPickup(from);
    setDestination(to);
    setFocus(from);
    setDriver(from);
    setDemoProgress(0);
    setDemoRunning(true);

    const steps = 100;
    let step = 0;
    timer.current = setInterval(() => {
      step += 1;
      const t = step / steps;
      setDemoProgress(t);
      setDriver([
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t,
      ]);
      // Stay on "Driver arrived" until the user taps End Demo
      if (step >= steps && timer.current) {
        clearInterval(timer.current);
        timer.current = null;
      }
    }, 100);
  };

  const endDemo = () => {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    setDemoRunning(false);
    setDemoProgress(0);
    setDriver(null);
    setPickup(null);
    setDestination(null);
    setActive("destination");
    requestPickupLocation();
  };

  const demoStatus =
    demoProgress < 0.3
      ? "Driver assigned"
      : demoProgress < 0.9
        ? "Arriving at pickup"
        : "Driver arrived";

  const onMapPress = (p: LngLat) => {
    setQuery("");
    if (active === "pickup") {
      pickupChosen.current = true;
      locationErrorShown.current = false;
      setLocationError(null);
      setPickup(p);
      setActive("destination");
    } else {
      setPendingDestination(p);
      setFocus(p);
      setConfirmDestinationVisible(true);
    }
    if (booked) return;
  };

  const confirmMapDestination = () => {
    if (!pendingDestination) return;

    tap();
    setDestination(pendingDestination);
    setFocus(pendingDestination);
    setPendingDestination(null);
    setConfirmDestinationVisible(false);
    void recordRecentDestination(pendingDestination);
  };

  const chooseAnotherDestination = () => {
    setPendingDestination(null);
    setConfirmDestinationVisible(false);
    setActive("destination");
  };

  const cancelBooking = async () => {
    if (!activeRide) return;
    setScheduleError(null);
    try {
      await cancelRide({ rideId: activeRide._id });
    } catch {
      Alert.alert("Couldn't cancel", "Please try again.");
    }
  };

  const askToCancel = () => {
    const title = later ? "Cancel scheduled ride?" : "Cancel this request?";
    const message = later
      ? "No charge, since it's more than 1 hour before pickup."
      : "We'll stop looking for a driver.";

    if (Platform.OS === "web") {
      if (globalThis.confirm?.(`${title}\n${message}`)) cancelBooking();
      return;
    }
    Alert.alert(title, message, [
      { text: "Keep ride", style: "cancel" },
      { text: "Cancel ride", style: "destructive", onPress: cancelBooking },
    ]);
  };

  const onBookPress = () => {
    if (booked) {
      if (
        later &&
        activeRide?.riderId &&
        lock &&
        lock.pickupAt - Date.now() < CANCEL_BEFORE_MS
      ) {
        return;
      }
      askToCancel();
      return;
    }
    if (!isLoaded) return;
    if (!isSignedIn) {
      router.push("/sign-in");
      return;
    }
    if (fare === null) return;

    if (later) {
      if (pickupAt === null) {
        setScheduleError("Pick a pickup date and time first.");
        openScheduleSheet();
        return;
      }
      // Re-check at tap time: the screen may have been open for a while
      if (pickupAt < earliestPickup(Date.now())) {
        setScheduleTime(null);
        setClock(Date.now());
        setScheduleError(
          "Pickup must be at least 2 hours from now. Please pick a later time.",
        );
        openScheduleSheet();
        return;
      }
    }
    setScheduleError(null);
    if (REQUIRE_SAFETY_CHECK) {
      if (!safetyLoaded) {
        setScheduleError("Checking your safety status...");
        return;
      }
      if (!safetyChecked) {
        setSafetyStep("overview");
        setSafetyError(null);
        setSafetyVisible(true);
        return;
      }
    }
    completeBooking();
  };

  const completeBooking = async () => {
    if (booking || !pickup || !destination || km === null || etaMin === null) {
      return;
    }
    setBooking(true);
    try {
      await createRide({
        mode,
        vehicle,
        paymentMethod: payment,
        pickup: {
          lng: pickup[0],
          lat: pickup[1],
          label: pickupName ?? "Pinned pickup",
        },
        destination: {
          lng: destination[0],
          lat: destination[1],
          label: destinationName ?? "Pinned destination",
        },
        distanceKm: km,
        etaMin,
        notes,
        scheduledAt: later ? (pickupAt ?? undefined) : undefined,
      });
      notify(Haptics.NotificationFeedbackType.Success);
    } catch {
      Alert.alert("Booking failed", "Check your connection and try again.");
    } finally {
      setBooking(false);
    }
  };
  const completeSafetyVerification = async () => {
    setCapturingSelfie(true);
    setSafetyError(null);
    try {
      const key = `${SAFETY_KEY_PREFIX}:${userId ?? "anonymous"}`;
      if (Platform.OS === "web") {
        globalThis.localStorage.setItem(key, "true");
      } else {
        const SecureStore = await import("expo-secure-store");
        await SecureStore.setItemAsync(key, "true");
      }
      setSafetyChecked(true);
      setSafetyVisible(false);
      setSafetyStep("overview");
      setSafetyAgreed(false);
      completeBooking();
    } catch {
      setSafetyError(
        "Could not save your safety verification. Please try again.",
      );
    } finally {
      setCapturingSelfie(false);
    }
  };

  const openSelfieCamera = async () => {
    setSafetyError(null);
    if (!cameraPermission?.granted) {
      const permission = await requestCameraPermission();
      if (!permission.granted) {
        setSafetyError(
          "Camera permission is required to complete selfie verification.",
        );
        return;
      }
    }
    setSafetyStep("camera");
  };

  const captureSelfie = async () => {
    if (!cameraRef.current) {
      setSafetyError("The camera is not ready yet. Please try again.");
      return;
    }
    setCapturingSelfie(true);
    setSafetyError(null);
    try {
      await cameraRef.current.takePictureAsync({
        quality: 0.6,
        mirror: true,
        shutterSound: false,
      });
      await completeSafetyVerification();
    } catch {
      setSafetyError("Could not take your selfie. Please try again.");
      setCapturingSelfie(false);
    }
  };

  const backFromIntro = () => {
    setIntroVisible(false);
    setMode("now");
  };

  const startAdvanceBooking = () => {
    introSeen.current = true;
    setIntroVisible(false);
  };

  const bookLabel = booked
    ? "Cancel ride"
    : isLoaded && !isSignedIn
      ? "Sign in to book"
      : later
        ? pickupAt === null
          ? "Choose pickup time"
          : `Schedule ${RATES[vehicle].label} • ${fmtDate(pickupAt)}, ${fmtTime(pickupAt)} • ₱${fare}`
        : `Book ${RATES[vehicle].label} • ₱${fare}`;

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      <HatudMap
        pickup={pickup}
        destination={pendingDestination ?? destination}
        focus={focus}
        driver={driver}
        onPress={onMapPress}
        onRoute={setRouteInfo}
      />

      {/* Header */}
      <View
        className="absolute left-0 right-0 top-0 z-10 flex-row items-center justify-between border-b border-black/[0.06] bg-white/95 px-5 pb-3"
        style={{ paddingTop: insets.top + 8 }}
      >
        <View>
          <Text className="font-bold text-2xl text-slate-900">Hatud</Text>
          <Text className="font-normal text-[13px] text-slate-500">
            Sibalom • Ride-hailing
          </Text>
        </View>
      </View>

      {/* Location Error Banner (iOS grouped alert card) */}
      {locationError && !routeMode && !demoRunning && (
        <Animated.View
          entering={FadeInDown.duration(250)}
          exiting={FadeOutUp.duration(150)}
          className="absolute left-4 right-4 z-10 gap-3 rounded-[20px] border border-black/[0.06] bg-white/95 p-3.5"
          style={{
            top: insets.top + 80,
            shadowColor: "#000",
            shadowOpacity: 0.1,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <View className="flex-row items-center gap-3">
            <View className="h-9 w-9 items-center justify-center rounded-full bg-[#FF3B30]/10">
              <MapPinOff size={17} color="#FF3B30" />
            </View>
            <Text className="flex-1 font-medium text-[13px] leading-5 text-slate-900">
              {locationError}
            </Text>
          </View>
          <View className="flex-row gap-2">
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Enable location"
              onPress={() => {
                void openLocationSettings();
              }}
              containerClassName="flex-1"
              className="items-center rounded-[12px] bg-[#FF3B30] px-4 py-2.5"
            >
              <Text className="font-semibold text-xs text-white">
                Enable Location
              </Text>
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Pick pickup point on the map"
              onPress={() => {
                pickupChosen.current = true;
                locationErrorShown.current = false;
                setLocationError(null);
                setActive("pickup");
              }}
              containerClassName="flex-1"
              className="flex-row items-center justify-center gap-1.5 rounded-[12px] bg-[#F2F2F7] px-4 py-2.5"
            >
              <MapPin size={13} color="#1C1C1E" />
              <Text className="font-semibold text-xs text-slate-900">
                Pick on Map
              </Text>
            </PressableScale>
          </View>
        </Animated.View>
      )}

      {/* Out of Area Banner */}
      {outOfArea && !locationError && !routeMode && !demoRunning && (
        <Animated.View
          entering={FadeInDown.duration(250)}
          exiting={FadeOutUp.duration(150)}
          className="absolute left-4 right-4 z-10 gap-3 rounded-[20px] border border-black/[0.06] bg-white/95 p-3.5"
          style={{
            top: insets.top + 80,
            shadowColor: "#000",
            shadowOpacity: 0.1,
            shadowRadius: 16,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <Text className="font-medium text-[13px] leading-5 text-slate-900">
            Hatud currently serves San Jose, Antique only.
          </Text>
          <PressableScale
            accessibilityRole="button"
            onPress={() => {
              pickupChosen.current = true;
              setPickup(null);
              setFocus(SAN_JOSE);
              setActive("pickup");
            }}
            className="items-center rounded-[12px] bg-[#FF9500] px-4 py-2.5"
          >
            <Text className="font-semibold text-xs text-white">
              Go to San Jose
            </Text>
          </PressableScale>
        </Animated.View>
      )}

      {/* Main iOS Bottom Sheet */}
      <Animated.View
        layout={LinearTransition.duration(250)}
        onLayout={(e) => setSheetH(e.nativeEvent.layout.height)}
        className="absolute bottom-0 left-0 right-0 rounded-t-[28px] bg-white px-4 pt-2.5"
        style={{
          paddingBottom: tabPadding,
          elevation: 18,
          shadowColor: "#000",
          shadowOpacity: 0.12,
          shadowRadius: 20,
          shadowOffset: { width: 0, height: -6 },
        }}
      >
        {/* iOS Grabber */}
        <Pressable
          accessibilityLabel={collapsed ? "Expand panel" : "Collapse panel"}
          hitSlop={{ top: 16, bottom: 16, left: 80, right: 80 }}
          onPress={() => toggleCollapsed()}
          className="mb-3 self-center py-1"
        >
          <View className="h-[5px] w-9 rounded-full bg-black/15" />
        </Pressable>

        {collapsed ? (
          <Animated.View entering={FadeIn.duration(200)}>
            <Pressable
              onPress={() => toggleCollapsed(false)}
              className="flex-row items-center justify-between px-1 py-2"
            >
              <Text
                className="flex-1 font-semibold text-[15px] text-slate-900"
                numberOfLines={1}
              >
                {demoRunning
                  ? demoStatus
                  : booked
                    ? later && lock
                      ? `Scheduled • ${fmtDate(lock.pickupAt)}, ${fmtTime(lock.pickupAt)}`
                      : "Searching for a driver..."
                    : destination
                      ? (destinationName ?? "Destination pinned")
                      : "Where to?"}
              </Text>
              {shownFare !== null && (
                <Text
                  className="font-bold text-base text-[#007AFF]"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  ₱{shownFare}
                </Text>
              )}
            </Pressable>
          </Animated.View>
        ) : (
          <>
            <ScrollView
              style={{ maxHeight: height * (routeMode ? 0.36 : 0.52) }}
              nestedScrollEnabled
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
              bounces={false}
            >
              <Animated.View entering={FadeIn.duration(200)}>
                {/* iOS Segmented Control: Now / Later */}
                {!demoRunning && (
                  <View
                    className="mb-3.5 flex-row rounded-[12px] bg-[#E5E5EA]/80 p-[3px]"
                    style={{ opacity: booked ? 0.6 : 1 }}
                  >
                    {(["now", "later"] as const).map((m) => {
                      const on = mode === m;
                      return (
                        <Pressable
                          key={m}
                          disabled={booked}
                          accessibilityRole="button"
                          accessibilityState={{ selected: on }}
                          accessibilityLabel={
                            m === "now"
                              ? "Ride now"
                              : "Schedule a ride for later"
                          }
                          onPress={() => {
                            tap();
                            setMode(m);
                            setScheduleError(null);
                            if (m === "later" && !introSeen.current) {
                              setIntroVisible(true);
                            }
                          }}
                          className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-[9px] py-2 ${
                            on ? "bg-white" : "bg-transparent"
                          }`}
                          style={
                            on
                              ? {
                                  shadowColor: "#000",
                                  shadowOpacity: 0.08,
                                  shadowRadius: 3,
                                  shadowOffset: { width: 0, height: 1 },
                                  elevation: 2,
                                }
                              : undefined
                          }
                        >
                          {m === "now" ? (
                            <Zap size={15} color={on ? "#007AFF" : "#8E8E93"} />
                          ) : (
                            <CalendarClock
                              size={15}
                              color={on ? "#007AFF" : "#8E8E93"}
                            />
                          )}
                          <Text
                            className={`font-semibold text-[13px] ${
                              on ? "text-slate-900" : "text-slate-500"
                            }`}
                          >
                            {m === "now" ? "Hatud Now" : "Schedule Hatud"}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}

                {/* Pickup time row (Later mode) */}
                {later && !demoRunning && (
                  <View className="mb-3">
                    <Pressable
                      disabled={booked}
                      accessibilityRole="button"
                      accessibilityLabel="Choose pickup date and time"
                      onPress={openScheduleSheet}
                      className="flex-row items-center gap-3 rounded-[16px] border border-[#007AFF]/20 bg-[#007AFF]/[0.06] px-3.5 py-3"
                    >
                      <View className="h-9 w-9 items-center justify-center rounded-full bg-[#007AFF]">
                        <CalendarClock size={17} color="#fff" />
                      </View>
                      <View className="flex-1">
                        <Text className="font-semibold text-[11px] tracking-wider text-[#007AFF]">
                          PICKUP TIME
                        </Text>
                        <Text
                          numberOfLines={1}
                          className={`font-semibold text-[14px] ${
                            pickupLabel ? "text-slate-900" : "text-slate-500"
                          }`}
                        >
                          {pickupLabel ?? "Choose date & time"}
                        </Text>
                      </View>
                      {!booked && <ChevronRight size={18} color="#007AFF" />}
                    </Pressable>
                    {scheduleError && (
                      <Text className="mt-1.5 px-1 font-medium text-xs text-[#FF3B30]">
                        {scheduleError}
                      </Text>
                    )}
                  </View>
                )}

                {/* Grouped Pickup / Drop-off Card */}
                {!demoRunning && (
                  <View
                    pointerEvents={booked ? "none" : "auto"}
                    className="mb-3"
                  >
                    <Animated.View
                      entering={FadeIn.duration(250)}
                      className="rounded-[18px] bg-[#F2F2F7] px-3.5 py-1"
                    >
                      {/* Pickup Row */}
                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={() => {
                            setQuery("");
                            setActive("pickup");
                          }}
                          className="flex-1 flex-row items-center gap-3 py-3"
                        >
                          <View className="items-center">
                            <View className="h-3 w-3 rounded-full border-2 border-white bg-[#34C759]" />
                          </View>
                          <View className="flex-1">
                            <Text className="font-semibold text-[11px] tracking-wider text-slate-400">
                              PICKUP
                            </Text>
                            {active === "pickup" && !pickup && !locating ? (
                              <TextInput
                                value={query}
                                onChangeText={setQuery}
                                placeholder="Search pickup point"
                                placeholderTextColor="#8E8E93"
                                returnKeyType="search"
                                autoCorrect={false}
                                accessibilityLabel="Search pickup point"
                                className="p-0 font-medium text-[14px] text-slate-900"
                              />
                            ) : (
                              <Text
                                numberOfLines={1}
                                className="font-medium text-[14px] text-slate-900"
                              >
                                {pickup
                                  ? (pickupName ?? "Pickup pinned")
                                  : locating
                                    ? "Locating you..."
                                    : "Enter pickup point"}
                              </Text>
                            )}
                          </View>
                          {pickup && (
                            <Pressable
                              hitSlop={14}
                              accessibilityLabel="Clear pickup"
                              onPress={() => {
                                pickupChosen.current = true;
                                locationErrorShown.current = false;
                                setLocationError(null);
                                setPickup(null);
                                setActive("pickup");
                              }}
                              className="h-6 w-6 items-center justify-center rounded-full bg-black/[0.06]"
                            >
                              <X size={13} color="#64748B" />
                            </Pressable>
                          )}
                        </Pressable>
                        <PressableScale
                          accessibilityLabel="Use my current location"
                          onPress={requestPickupLocation}
                          className="h-11 w-11 items-center justify-center rounded-full bg-white"
                          style={{
                            shadowColor: "#000",
                            shadowOpacity: 0.06,
                            shadowRadius: 4,
                            shadowOffset: { width: 0, height: 1 },
                            elevation: 1,
                          }}
                        >
                          {locating ? (
                            <ActivityIndicator size="small" color="#007AFF" />
                          ) : (
                            <LocateFixed size={17} color="#007AFF" />
                          )}
                        </PressableScale>
                      </View>

                      {/* Hairline Inset Divider */}
                      <View className="ml-6 h-px bg-black/[0.06]" />

                      {/* Drop-off Row */}
                      <View className="flex-row items-center gap-2">
                        <Pressable
                          onPress={() => {
                            setQuery("");
                            setActive("destination");
                          }}
                          className="flex-1 flex-row items-center gap-3 py-3"
                        >
                          <View className="items-center">
                            <View className="h-3 w-3 rounded-full border-2 border-white bg-[#FF3B30]" />
                          </View>
                          <View className="flex-1">
                            <Text className="font-semibold text-[11px] tracking-wider text-slate-400">
                              DROP-OFF
                            </Text>
                            {active === "destination" && !destination ? (
                              <TextInput
                                value={query}
                                onChangeText={setQuery}
                                placeholder="Where to?"
                                placeholderTextColor="#8E8E93"
                                returnKeyType="search"
                                autoCorrect={false}
                                accessibilityLabel="Search destination"
                                className="p-0 font-medium text-[14px] text-slate-900"
                              />
                            ) : (
                              <Text
                                numberOfLines={1}
                                className="font-medium text-[14px] text-slate-900"
                              >
                                {destination
                                  ? (destinationName ?? "Destination pinned")
                                  : "Where to?"}
                              </Text>
                            )}
                          </View>
                          {destination && (
                            <Pressable
                              hitSlop={14}
                              accessibilityLabel="Clear destination"
                              onPress={() => {
                                setDestination(null);
                                setPendingDestination(null);
                                setActive("destination");
                              }}
                              className="h-6 w-6 items-center justify-center rounded-full bg-black/[0.06]"
                            >
                              <X size={13} color="#64748B" />
                            </Pressable>
                          )}
                        </Pressable>
                        {pickup && destination && (
                          <PressableScale
                            accessibilityLabel="Swap pickup and destination"
                            onPress={swapPoints}
                            className="h-11 w-11 items-center justify-center rounded-full bg-white"
                            style={{
                              shadowColor: "#000",
                              shadowOpacity: 0.06,
                              shadowRadius: 4,
                              shadowOffset: { width: 0, height: 1 },
                              elevation: 1,
                            }}
                          >
                            <ArrowUpDown size={15} color="#1C1C1E" />
                          </PressableScale>
                        )}
                        {destination && (
                          <PressableScale
                            accessibilityLabel="Save destination"
                            onPress={() => {
                              setNewPlaceName("");
                              setSavePlaceError(null);
                              setSavePlaceVisible(true);
                            }}
                            className="h-11 w-11 items-center justify-center rounded-full bg-white"
                            style={{
                              shadowColor: "#000",
                              shadowOpacity: 0.06,
                              shadowRadius: 4,
                              shadowOffset: { width: 0, height: 1 },
                              elevation: 1,
                            }}
                          >
                            <Bookmark size={15} color="#1C1C1E" />
                          </PressableScale>
                        )}
                      </View>
                    </Animated.View>

                    {/* Helper Hint */}
                    {!searchActive && !pickup && !locating && (
                      <Text className="mt-2 px-1 font-normal text-xs text-slate-400">
                        Search a place, or tap anywhere on the map to drop a
                        pin.
                      </Text>
                    )}
                    {!searchActive && pickup && !destination && (
                      <Text className="mt-2 px-1 font-normal text-xs text-slate-400">
                        Search a place, pick a saved spot, or tap the map.
                      </Text>
                    )}

                    {/* Search Results List */}
                    {searchActive && (
                      <Animated.View
                        entering={FadeIn.duration(150)}
                        className="mt-2 overflow-hidden rounded-[16px] border border-black/[0.06] bg-white"
                      >
                        <ScrollView
                          style={{ maxHeight: height * 0.28 }}
                          nestedScrollEnabled
                          keyboardShouldPersistTaps="handled"
                          showsVerticalScrollIndicator={false}
                        >
                          {searching && (
                            <View className="flex-row items-center gap-3 px-4 py-3.5">
                              <ActivityIndicator size="small" color="#007AFF" />
                              <Text className="font-normal text-sm text-slate-500">
                                Searching nearby...
                              </Text>
                            </View>
                          )}
                          {!searching && searchError && (
                            <Text className="px-4 py-3.5 font-normal text-sm text-[#FF3B30]">
                              {searchError}
                            </Text>
                          )}
                          {!searching &&
                            !searchError &&
                            results.length === 0 && (
                              <Text className="px-4 py-3.5 font-normal text-sm text-slate-500">
                                No places found. Try a landmark, or tap the map
                                to drop a pin.
                              </Text>
                            )}
                          {!searching &&
                            results.map((r, idx) => (
                              <Pressable
                                key={r.id}
                                accessibilityRole="button"
                                accessibilityLabel={`${r.name}, ${r.sub}`}
                                onPress={() => pickSearchResult(r)}
                                className={`flex-row items-center gap-3 px-4 py-3 ${
                                  idx < results.length - 1
                                    ? "border-b border-black/[0.05]"
                                    : ""
                                }`}
                              >
                                <View className="h-8 w-8 items-center justify-center rounded-full bg-[#F2F2F7]">
                                  <Search size={15} color="#64748B" />
                                </View>
                                <View className="flex-1">
                                  <Text
                                    numberOfLines={1}
                                    className="font-semibold text-[14px] text-slate-900"
                                  >
                                    {r.name}
                                  </Text>
                                  {!!r.sub && (
                                    <Text
                                      numberOfLines={1}
                                      className="font-normal text-xs text-slate-500"
                                    >
                                      {r.sub}
                                    </Text>
                                  )}
                                </View>
                              </Pressable>
                            ))}
                        </ScrollView>
                      </Animated.View>
                    )}
                  </View>
                )}

                {!demoRunning && !destination && !searchActive && (
                  <View className="mb-1 flex-row flex-wrap gap-2">
                    {QUICK_PLACES.map((name) => (
                      <Pressable
                        key={name}
                        disabled={booked}
                        onPress={() => {
                          tap();
                          setDestination(null);
                          setActive("destination");
                          setQuery(name);
                        }}
                        className="rounded-full bg-[#F2F2F7] px-3.5 py-2"
                      >
                        <Text className="font-medium text-xs text-slate-800">
                          {name}
                        </Text>
                      </Pressable>
                    ))}
                  </View>
                )}

                {placesError && (
                  <Text className="mt-1 px-1 text-xs text-[#FF3B30]">
                    {placesError}
                  </Text>
                )}

                {/* Route Summary & Vehicle Selector */}
                {!demoRunning &&
                  km !== null &&
                  fare !== null &&
                  etaMin !== null && (
                    <Animated.View
                      entering={FadeInDown.duration(300)}
                      className="gap-3"
                    >
                      {/* Price-Lock Badge (Later mode) */}
                      {later && (
                        <Animated.View
                          entering={FadeInDown.duration(250)}
                          className="flex-row items-center gap-2.5 rounded-[14px] bg-[#007AFF]/[0.08] px-3.5 py-2.5"
                        >
                          <ShieldCheck size={16} color="#007AFF" />
                          <Text className="flex-1 font-medium text-xs text-[#004A99]">
                            Price-Lock™ • Fare is locked when you schedule. Zero
                            rain surge.
                          </Text>
                        </Animated.View>
                      )}

                      {/* Compact Grouped iOS Stats Strip */}
                      <View className="flex-row items-center rounded-[16px] bg-[#F2F2F7] py-2.5">
                        <View className="flex-1 items-center">
                          <Text
                            className="font-semibold text-[14px] text-slate-900"
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            {km.toFixed(1)} km
                          </Text>
                          <Text className="font-normal text-[11px] text-slate-500">
                            Distance
                          </Text>
                        </View>
                        <View className="h-6 w-px bg-black/[0.08]" />
                        <View className="flex-1 items-center">
                          <Text
                            className="font-semibold text-[14px] text-slate-900"
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            {etaMin} min
                          </Text>
                          <Text className="font-normal text-[11px] text-slate-500">
                            Est. Time
                          </Text>
                        </View>
                        <View className="h-6 w-px bg-black/[0.08]" />
                        <View className="flex-1 items-center">
                          <Text className="font-semibold text-[14px] text-[#007AFF]">
                            {routeInfo ? "Fastest" : "Estimating"}
                          </Text>
                          <Text className="font-normal text-[11px] text-slate-500">
                            Route
                          </Text>
                        </View>
                      </View>

                      <Text className="px-1 font-semibold text-[11px] tracking-wider text-slate-400">
                        CHOOSE A RIDE
                      </Text>

                      {/* Vehicle Cards */}
                      {(Object.keys(RATES) as Vehicle[]).map((v, i) => {
                        const selected = vehicle === v;
                        return (
                          <PressableScale
                            key={v}
                            disabled={booked}
                            accessibilityRole="radio"
                            accessibilityState={{ selected }}
                            entering={FadeInDown.delay(140 + 60 * i).duration(
                              280,
                            )}
                            onPress={() => {
                              tap();
                              setVehicle(v);
                            }}
                            className={`flex-row items-center gap-3 rounded-[18px] border p-3.5 ${
                              selected
                                ? "border-[#007AFF] bg-[#007AFF]/[0.06]"
                                : "border-black/[0.06] bg-white"
                            }`}
                          >
                            <View
                              className={`h-12 w-12 items-center justify-center rounded-[14px] ${
                                selected ? "bg-[#007AFF]" : "bg-[#F2F2F7]"
                              }`}
                            >
                              {(() => {
                                const Icon = {
                                  motorcycle: Bike,
                                  tricycle: CarTaxiFront,
                                  car: Car,
                                }[v];
                                return (
                                  <Icon
                                    size={24}
                                    color={selected ? "#fff" : "#1C1C1E"}
                                  />
                                );
                              })()}
                            </View>
                            <View className="flex-1">
                              <View className="flex-row items-center gap-2">
                                <Text className="font-semibold text-[15px] text-slate-900">
                                  {RATES[v].label}
                                </Text>
                                {v === "tricycle" && (
                                  <View className="rounded-full bg-[#FF9500]/15 px-2 py-0.5">
                                    <Text className="font-bold text-[11px] text-[#C26A00]">
                                      POPULAR
                                    </Text>
                                  </View>
                                )}
                              </View>
                              <Text className="font-normal text-xs text-slate-500">
                                {RATES[v].desc}
                              </Text>
                            </View>
                            <View className="items-end">
                              <Text
                                className="font-bold text-[17px] text-slate-900"
                                style={{ fontVariant: ["tabular-nums"] }}
                              >
                                ₱{fareFor(v, km)}
                              </Text>
                              {fareIsEstimate && (
                                <Text className="font-normal text-[11px] text-slate-400">
                                  Est.
                                </Text>
                              )}
                            </View>
                            <View
                              className={`h-6 w-6 items-center justify-center rounded-full border ${
                                selected
                                  ? "border-[#007AFF] bg-[#007AFF]"
                                  : "border-slate-300 bg-white"
                              }`}
                            >
                              {selected && <Check size={14} color="#fff" />}
                            </View>
                          </PressableScale>
                        );
                      })}

                      {/* Notes for driver */}
                      <Animated.View
                        entering={FadeInDown.delay(340).duration(280)}
                        className="flex-row flex-wrap gap-2 pb-1"
                      >
                        {NOTES.map((n) => {
                          const on = notes.includes(n);
                          return (
                            <Pressable
                              key={n}
                              disabled={booked}
                              accessibilityRole="button"
                              accessibilityState={{ selected: on }}
                              onPress={() => {
                                tap();
                                setNotes((cur) =>
                                  on ? cur.filter((x) => x !== n) : [...cur, n],
                                );
                              }}
                              className={`rounded-full border px-3.5 py-2 ${
                                on
                                  ? "border-[#007AFF] bg-[#007AFF]/[0.08]"
                                  : "border-black/[0.06] bg-[#F2F2F7]"
                              }`}
                            >
                              <Text
                                className={`font-medium text-xs ${
                                  on ? "text-[#007AFF]" : "text-slate-600"
                                }`}
                              >
                                {n}
                              </Text>
                            </Pressable>
                          );
                        })}
                      </Animated.View>
                    </Animated.View>
                  )}

                {/* Active Demo Trip Card */}
                {demoRunning && fare !== null && (
                  <Animated.View
                    entering={FadeInUp.duration(300)}
                    className="gap-3"
                  >
                    <View className="flex-row items-center justify-between">
                      <View className="flex-row items-center gap-2 rounded-full bg-[#007AFF]/10 px-3 py-1.5">
                        <PulseDot />
                        <Text className="font-semibold text-xs text-[#007AFF]">
                          {demoStatus}
                        </Text>
                      </View>
                      <Text
                        className="font-semibold text-xs text-slate-500"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        {Math.round(demoProgress * 100)}%
                      </Text>
                    </View>
                    <ProgressBar value={demoProgress} />

                    {/* Driver Card */}
                    <Animated.View
                      entering={SlideInRight.delay(120).duration(350)}
                      className="flex-row items-center gap-3 rounded-[18px] bg-[#F2F2F7] p-3.5"
                    >
                      <View className="h-12 w-12 items-center justify-center rounded-full bg-[#007AFF]/15">
                        <Text className="font-bold text-base text-[#007AFF]">
                          KJ
                        </Text>
                      </View>
                      <View className="flex-1">
                        <Text className="font-semibold text-[15px] text-slate-900">
                          Kuya Jun •{" "}
                          <Text className="text-[#FF9500]">4.9★</Text>
                        </Text>
                        <Text className="font-normal text-xs text-slate-500">
                          Honda Click 125 • 482-ANT
                        </Text>
                      </View>
                      <PressableScale
                        accessibilityLabel="Call driver"
                        className="h-10 w-10 items-center justify-center rounded-full bg-[#007AFF]"
                      >
                        <Phone size={16} color="#fff" />
                      </PressableScale>
                      <PressableScale
                        accessibilityLabel="Message driver"
                        className="h-10 w-10 items-center justify-center rounded-full bg-white"
                      >
                        <MessageCircle size={16} color="#1C1C1E" />
                      </PressableScale>
                    </Animated.View>

                    {/* Trip Summary */}
                    <Animated.View
                      entering={FadeInDown.delay(220).duration(300)}
                      className="flex-row items-center justify-between rounded-[14px] border border-black/[0.06] bg-white px-3.5 py-3"
                    >
                      <Text
                        numberOfLines={1}
                        className="flex-1 font-normal text-[13px] text-slate-600"
                      >
                        {pickupName ?? "Pickup"} →{" "}
                        <Text className="font-semibold text-slate-900">
                          {destinationName ?? "Destination"}
                        </Text>
                      </Text>
                      <Text
                        className="font-bold text-[14px] text-[#007AFF]"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        ₱{fare} ({payment === "cash" ? "Cash" : "GCash"})
                      </Text>
                    </Animated.View>

                    <PressableScale
                      onPress={endDemo}
                      className="items-center rounded-[14px] bg-[#F2F2F7] py-3.5"
                    >
                      <Text className="font-semibold text-[14px] text-slate-900">
                        End Demo & Back to Search
                      </Text>
                    </PressableScale>
                  </Animated.View>
                )}

                {/* Saved & Recent Places */}
                {placesReady && !(pickup && destination) && !searchActive && (
                  <View className="mt-3 gap-4">
                    <View>
                      <View className="mb-2 flex-row items-center justify-between px-1">
                        <Text className="font-semibold text-[11px] tracking-wider text-slate-400">
                          SAVED PLACES
                        </Text>
                        {savedPlaces.length > 0 && (
                          <Pressable
                            hitSlop={12}
                            onPress={() => setEditingPlaces((e) => !e)}
                          >
                            <Text className="font-semibold text-xs text-[#16A34A]">
                              {editingPlaces ? "Done" : "Edit"}
                            </Text>
                          </Pressable>
                        )}
                      </View>
                      <ScrollView
                        horizontal
                        showsHorizontalScrollIndicator={false}
                        keyboardShouldPersistTaps="handled"
                        contentContainerClassName="gap-2"
                      >
                        {savedPlaces.map((place) => (
                          <Animated.View
                            key={place.id}
                            entering={FadeIn.duration(250)}
                            exiting={FadeOut.duration(150)}
                            layout={LinearTransition.duration(200)}
                            className="flex-row items-center rounded-full bg-[#007AFF]/[0.08]"
                          >
                            <Pressable
                              onPress={() => selectPlace(place)}
                              className="py-2 pl-3.5 pr-3.5"
                            >
                              <Text className="font-medium text-[13px] text-[#16A34A]">
                                {place.name}
                              </Text>
                            </Pressable>
                            {editingPlaces && (
                              <Animated.View entering={ZoomIn.duration(150)}>
                                <Pressable
                                  accessibilityLabel={`Remove ${place.name}`}
                                  hitSlop={8}
                                  onPress={() => removeSavedPlace(place.id)}
                                  className="py-2 pr-3"
                                >
                                  <X size={14} color="#64748B" />
                                </Pressable>
                              </Animated.View>
                            )}
                          </Animated.View>
                        ))}
                        {["Home", "Work"]
                          .filter(
                            (n) =>
                              !savedPlaces.some(
                                (p) => p.name.toLowerCase() === n.toLowerCase(),
                              ),
                          )
                          .map((n) => (
                            <Animated.View
                              key={n}
                              entering={FadeIn.duration(250)}
                              layout={LinearTransition.duration(200)}
                            >
                              <Pressable
                                onPress={() => quickAdd(n)}
                                className="flex-row items-center gap-1.5 rounded-full bg-[#F2F2F7] px-3.5 py-2"
                              >
                                <Plus size={13} color="#64748B" />
                                <Text className="font-medium text-[13px] text-slate-800">
                                  {n}
                                </Text>
                              </Pressable>
                            </Animated.View>
                          ))}
                      </ScrollView>
                      {!pickup || destination ? null : savedPlaces.length ===
                        0 ? (
                        <Text className="mt-2 px-1 font-normal text-xs text-slate-400">
                          Tip: pick a destination, then tap the bookmark to save
                          it here.
                        </Text>
                      ) : null}
                    </View>

                    {recentPlaces.length > 0 && (
                      <View>
                        <Text className="mb-1.5 px-1 font-semibold text-[11px] tracking-wider text-slate-400">
                          RECENT DESTINATIONS
                        </Text>
                        <View className="overflow-hidden rounded-[16px] bg-[#F2F2F7] px-3.5">
                          {recentPlaces.slice(0, 3).map((place, i, arr) => (
                            <Animated.View
                              key={place.id}
                              entering={FadeInDown.delay(60 * i).duration(250)}
                              exiting={FadeOut.duration(150)}
                              layout={LinearTransition.duration(200)}
                              className={`flex-row items-center gap-3 py-3 ${
                                i < arr.length - 1
                                  ? "border-b border-black/[0.06]"
                                  : ""
                              }`}
                            >
                              <Pressable
                                onPress={() => selectPlace(place)}
                                className="flex-1 flex-row items-center gap-3"
                              >
                                <View className="h-8 w-8 items-center justify-center rounded-full bg-white">
                                  <Clock size={15} color="#64748B" />
                                </View>
                                <Text
                                  numberOfLines={1}
                                  className="flex-1 font-semibold text-[14px] text-slate-900"
                                >
                                  {place.name}
                                </Text>
                                {pickup && (
                                  <Text
                                    className="font-semibold text-xs text-[#16A34A]"
                                    style={{ fontVariant: ["tabular-nums"] }}
                                  >
                                    {distanceKm(
                                      pickup,
                                      place.coordinate,
                                    ).toFixed(1)}{" "}
                                    km
                                  </Text>
                                )}
                              </Pressable>
                              <Pressable
                                accessibilityLabel={`Remove recent destination ${place.name}`}
                                hitSlop={12}
                                onPress={() => removeRecentPlace(place.id)}
                              >
                                <X size={14} color="#8E8E93" />
                              </Pressable>
                            </Animated.View>
                          ))}
                        </View>
                      </View>
                    )}
                  </View>
                )}

                {/* Developer Demo Trigger */}
                {__DEV__ && !routeMode && !searchActive && (
                  <PressableScale
                    onPress={startDemo}
                    containerClassName="mt-4"
                    className="flex-row items-center gap-3 rounded-[16px] border border-dashed border-[#16A34A]/40 bg-[#007AFF]/[0.06] px-3.5 py-3"
                  >
                    <View className="rounded-md bg-[#16A34A] px-2 py-0.5">
                      <Text className="font-bold text-[11px] text-white">
                        DEMO
                      </Text>
                    </View>
                    <Text className="font-semibold text-[13px] text-slate-900">
                      {demoRunning ? "Trip in progress..." : "Try demo mode"}
                    </Text>
                    <Text className="flex-1 font-normal text-xs text-[#16A34A]">
                      • Simulated trip
                    </Text>
                    <ChevronRight size={16} color="#16A34A" />
                  </PressableScale>
                )}
              </Animated.View>
            </ScrollView>

            {/* Sticky Footer: Payment + Book CTA */}
            {routeMode && !demoRunning && (
              <View className="gap-2.5 border-t border-black/[0.06] pt-3">
                {/* iOS Segmented Payment Control */}
                <View className="flex-row rounded-[11px] bg-[#E5E5EA]/80 p-[3px]">
                  {(["cash", "gcash"] as const).map((p) => {
                    const on = payment === p;
                    return (
                      <Pressable
                        key={p}
                        disabled={booked}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                        onPress={() => {
                          tap();
                          setPayment(p);
                        }}
                        className={`flex-1 items-center rounded-[8px] py-2 ${
                          on ? "bg-white" : ""
                        }`}
                        style={
                          on
                            ? {
                                shadowColor: "#000",
                                shadowOpacity: 0.08,
                                shadowRadius: 2,
                                shadowOffset: { width: 0, height: 1 },
                                elevation: 1,
                              }
                            : undefined
                        }
                      >
                        <Text
                          className={`font-semibold text-[13px] ${
                            on ? "text-slate-900" : "text-slate-500"
                          }`}
                        >
                          {p === "cash" ? "💵 Cash" : "📱 GCash"}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                {activeRide?.riderId && (
                  <View className="flex-row items-center gap-3 rounded-[18px] bg-[#F2F2F7] p-3.5">
                    <View className="flex-1">
                      <Text className="font-semibold text-[15px] text-slate-900">
                        {activeRide.riderName}
                      </Text>
                      <Text className="font-normal text-xs text-slate-500">
                        {activeRide.riderVehicle} • {activeRide.riderPlate}
                      </Text>
                    </View>
                    <PressableScale
                      accessibilityLabel="Call driver"
                      onPress={() =>
                        void Linking.openURL(`tel:${activeRide.riderPhone}`)
                      }
                      className="h-10 w-10 items-center justify-center rounded-full bg-[#007AFF]"
                    >
                      <Phone size={16} color="#fff" />
                    </PressableScale>
                    <PressableScale
                      accessibilityLabel="Message driver"
                      onPress={() =>
                        void Linking.openURL(`sms:${activeRide.riderPhone}`)
                      }
                      className="h-10 w-10 items-center justify-center rounded-full bg-white"
                    >
                      <MessageCircle size={16} color="#1C1C1E" />
                    </PressableScale>
                  </View>
                )}

                {booked && (
                  <View className="flex-row items-center gap-2.5 rounded-[14px] bg-[#007AFF]/10 px-3.5 py-2.5">
                    {!later && <PulseDot />}
                    {later && <Check size={16} color="#007AFF" />}
                    <Text className="flex-1 font-semibold text-[13px] text-[#004A99]">
                      {later && lock
                        ? `Scheduled for ${fmtDate(lock.pickupAt)}, ${fmtTime(lock.pickupAt)} • Fare locked ₱${lock.fare}`
                        : "Searching for a driver..."}
                    </Text>
                  </View>
                )}

                <PressableScale
                  accessibilityRole="button"
                  accessibilityLabel={bookLabel}
                  onPress={onBookPress}
                  className={`items-center rounded-[14px] py-4 ${
                    booked
                      ? "bg-[#FF3B30]/10"
                      : later && pickupAt === null
                        ? "bg-[#E5E5EA]"
                        : "bg-[#007AFF]"
                  }`}
                >
                  <Text
                    className={`font-semibold text-[15px] ${
                      booked
                        ? "text-[#FF3B30]"
                        : later && pickupAt === null
                          ? "text-slate-500"
                          : "text-white"
                    }`}
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    {bookLabel}
                  </Text>
                </PressableScale>

                {booked && !later && ALLOW_PROCEED && (
                  <PressableScale
                    accessibilityRole="button"
                    accessibilityLabel="Proceed without waiting for a driver"
                    onPress={startDemo}
                    className="items-center rounded-[14px] bg-[#007AFF]/10 py-3"
                  >
                    <Text className="font-semibold text-[13px] text-[#007AFF]">
                      Proceed for now (test only)
                    </Text>
                  </PressableScale>
                )}
              </View>
            )}
          </>
        )}
      </Animated.View>

      {/* Floating Recenter Button */}
      {!routeMode && !demoRunning && sheetH > 0 && (
        <View
          pointerEvents="box-none"
          className="absolute right-4"
          style={{ bottom: sheetH + 14 }}
        >
          <PressableScale
            accessibilityLabel="Recenter on my location"
            onPress={requestPickupLocation}
            className="h-11 w-11 items-center justify-center rounded-full bg-white"
            style={{
              shadowColor: "#000",
              shadowOpacity: 0.14,
              shadowRadius: 10,
              shadowOffset: { width: 0, height: 4 },
              elevation: 6,
            }}
          >
            {locating ? (
              <ActivityIndicator size="small" color="#007AFF" />
            ) : (
              <LocateFixed size={20} color="#007AFF" />
            )}
          </PressableScale>
        </View>
      )}

      {/* First-time safety check */}
      <Modal
        visible={safetyVisible}
        animationType="slide"
        onRequestClose={() => {
          if (safetyStep === "camera") {
            setSafetyStep("selfie");
          } else if (safetyStep === "selfie") {
            setSafetyStep("overview");
          } else {
            setSafetyVisible(false);
          }
        }}
      >
        {safetyVisible && safetyStep === "camera" ? (
          <View className="flex-1 bg-white">
            <View className="px-5" style={{ paddingTop: insets.top + 12 }}>
              <Pressable
                accessibilityLabel="Back"
                onPress={() => setSafetyStep("selfie")}
                className="h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7]"
              >
                <ArrowLeft size={20} color="#1C1C1E" />
              </Pressable>
            </View>

            <View className="flex-1 items-center justify-center px-5">
              <View
                className="items-center justify-center rounded-full border-4 border-[#007AFF]"
                style={{ width: 300, height: 300, overflow: "hidden" }}
              >
                {cameraPermission?.granted ? (
                  <CameraView
                    ref={cameraRef}
                    style={{ width: 300, height: 300 }}
                    facing="front"
                    mode="picture"
                  />
                ) : (
                  <Text className="px-6 text-center font-medium text-slate-500">
                    Camera permission is required.
                  </Text>
                )}
              </View>

              <Text className="mt-8 text-center font-bold text-xl text-slate-900">
                Position your head in the circle
              </Text>

              {safetyError && (
                <Text className="mt-3 text-center font-medium text-sm text-[#FF3B30]">
                  {safetyError}
                </Text>
              )}
            </View>

            <View
              className="items-center"
              style={{ paddingBottom: insets.bottom + 24 }}
            >
              <Pressable
                accessibilityLabel="Take selfie"
                disabled={capturingSelfie || !cameraPermission?.granted}
                onPress={captureSelfie}
                className={`h-20 w-20 items-center justify-center rounded-full ${
                  capturingSelfie ? "bg-slate-300" : "bg-[#007AFF]"
                }`}
              >
                {capturingSelfie ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Camera size={30} color="#fff" />
                )}
              </Pressable>
            </View>
          </View>
        ) : safetyStep === "selfie" ? (
          <View className="flex-1 bg-white">
            <View className="px-5 pb-2" style={{ paddingTop: insets.top + 12 }}>
              <Pressable
                accessibilityLabel="Back"
                onPress={() => setSafetyStep("overview")}
                className="h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7]"
              >
                <ArrowLeft size={20} color="#1C1C1E" />
              </Pressable>
              <Text className="mt-4 font-bold text-3xl text-slate-900">
                Verify with Selfie
              </Text>
            </View>

            <View className="flex-1 px-5">
              <Text className="mt-3 font-normal text-[15px] leading-6 text-slate-500">
                Let&apos;s take a selfie! Knowing users&apos; identity helps
                keep all of us safe.
              </Text>

              <View className="mt-8 flex-row items-center justify-center gap-6">
                <View>
                  <View className="h-28 w-28 items-center justify-center rounded-full bg-[#FF3B30]/10">
                    <UserRound size={58} color="#FF3B30" />
                  </View>
                  <View className="absolute right-0 top-0 h-8 w-8 items-center justify-center rounded-full bg-[#FF3B30]">
                    <X size={18} color="#fff" />
                  </View>
                </View>
                <View>
                  <View className="h-28 w-28 items-center justify-center rounded-full bg-[#007AFF]/10">
                    <UserRound size={58} color="#007AFF" />
                  </View>
                  <View className="absolute right-0 top-0 h-8 w-8 items-center justify-center rounded-full bg-[#007AFF]">
                    <Check size={18} color="#fff" />
                  </View>
                </View>
              </View>

              <Text className="mt-6 text-center font-normal text-sm text-slate-500">
                Your face should not be covered in your selfie.
              </Text>
            </View>

            <View
              className="gap-3 rounded-t-[28px] border-t border-black/[0.06] bg-white px-5 pt-5"
              style={{ paddingBottom: insets.bottom + 16 }}
            >
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: safetyAgreed }}
                onPress={() => setSafetyAgreed((a) => !a)}
                className="flex-row items-start gap-3"
              >
                <View
                  className={`mt-0.5 h-6 w-6 items-center justify-center rounded-md border ${
                    safetyAgreed
                      ? "border-[#007AFF] bg-[#007AFF]"
                      : "border-slate-300"
                  }`}
                >
                  {safetyAgreed && <Check size={16} color="#fff" />}
                </View>
                <Text className="flex-1 font-normal text-sm leading-6 text-slate-700">
                  I agree to the use of my selfie for safety, compliance and
                  verification purposes.
                </Text>
              </Pressable>

              {safetyError && (
                <Text className="font-medium text-sm text-[#FF3B30]">
                  {safetyError}
                </Text>
              )}

              <Pressable
                disabled={!safetyAgreed || capturingSelfie}
                onPress={openSelfieCamera}
                className={`items-center rounded-[14px] py-4 ${
                  safetyAgreed ? "bg-[#007AFF]" : "bg-[#E5E5EA]"
                }`}
              >
                <Text
                  className={`font-semibold text-[15px] ${
                    safetyAgreed ? "text-white" : "text-slate-400"
                  }`}
                >
                  Start • 1 min
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSafetyStep("overview")}
                className="items-center rounded-[14px] bg-[#F2F2F7] py-4"
              >
                <Text className="font-semibold text-[15px] text-slate-900">
                  Verify With Card Instead
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View className="flex-1 bg-[#F2F2F7]">
            <View
              className="flex-row items-center gap-3 bg-white px-5 pb-4"
              style={{ paddingTop: insets.top + 12 }}
            >
              <Pressable
                accessibilityLabel="Back"
                onPress={() => setSafetyVisible(false)}
                className="h-10 w-10 items-center justify-center rounded-full bg-[#F2F2F7]"
              >
                <ArrowLeft size={20} color="#1C1C1E" />
              </Pressable>
              <Text className="font-semibold text-[17px] text-slate-900">
                Verify before you ride
              </Text>
            </View>

            <ScrollView
              className="flex-1"
              contentContainerClassName="px-4 pb-6 pt-4"
              showsVerticalScrollIndicator={false}
            >
              <Text className="px-1 font-normal text-[14px] text-slate-500">
                One last step and you&apos;re safe to go.
              </Text>

              <View className="mt-4 overflow-hidden rounded-[18px] bg-white px-4">
                <Pressable
                  onPress={() => {
                    setSafetyError(null);
                    setSafetyStep("selfie");
                  }}
                  className="flex-row items-center gap-3.5 border-b border-black/[0.06] py-4"
                >
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-[#007AFF]/10">
                    <UserRound size={22} color="#007AFF" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-[15px] text-slate-900">
                      Verify with Selfie
                    </Text>
                    <Text className="font-normal text-xs text-slate-500">
                      We&apos;ll never share this photo with drivers.
                    </Text>
                  </View>
                  <ChevronRight size={18} color="#C7C7CC" />
                </Pressable>

                <Pressable
                  onPress={() =>
                    setSafetyError(
                      "Card verification is not available yet. Please use selfie verification.",
                    )
                  }
                  className="flex-row items-center gap-3.5 py-4"
                >
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-[#007AFF]/10">
                    <CreditCard size={22} color="#007AFF" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-[15px] text-slate-900">
                      Add Credit / Debit Card
                    </Text>
                    <Text className="font-normal text-xs text-slate-500">
                      Go cashless for a hassle-free experience.
                    </Text>
                  </View>
                  <ChevronRight size={18} color="#C7C7CC" />
                </Pressable>
              </View>

              {safetyError && (
                <Text className="mt-4 px-1 font-medium text-sm text-[#FF3B30]">
                  {safetyError}
                </Text>
              )}

              <Pressable
                onPress={() =>
                  setSafetyError(
                    "Safety verification helps confirm that the person booking is the account owner.",
                  )
                }
                className="mt-5 px-1"
              >
                <Text className="font-semibold text-sm text-[#007AFF]">
                  Why do I have to verify?
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Advance Booking Intro */}
      <Modal
        visible={introVisible}
        animationType="slide"
        onRequestClose={backFromIntro}
      >
        <View className="flex-1 bg-white">
          <View
            className="h-72 items-center justify-center bg-[#E5F0FF]"
            style={{ paddingTop: insets.top }}
          >
            <Pressable
              accessibilityLabel="Back"
              onPress={backFromIntro}
              className="absolute left-4 h-10 w-10 items-center justify-center rounded-full bg-white"
              style={{ top: insets.top + 12 }}
            >
              <ArrowLeft size={20} color="#1C1C1E" />
            </Pressable>
            <View className="h-24 w-24 items-center justify-center rounded-full bg-white">
              <CalendarClock size={46} color="#007AFF" />
            </View>
            <Text className="mt-3 text-3xl">🛺</Text>
          </View>

          <View className="flex-1 px-6 pt-7">
            <Text className="font-semibold text-xs tracking-wider text-[#007AFF]">
              ADVANCE BOOKING
            </Text>
            <Text className="mt-1 font-bold text-[28px] leading-9 text-slate-900">
              No last-minute uncertainty
            </Text>

            <View className="mt-7 gap-5">
              {INTRO_POINTS.map((p) => (
                <View key={p.title} className="flex-row items-start gap-3.5">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-[#007AFF]/10">
                    <p.Icon size={19} color="#007AFF" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-semibold text-[15px] text-slate-900">
                      {p.title}
                    </Text>
                    <Text className="mt-0.5 font-normal text-[13px] text-slate-500">
                      {p.desc}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

          <View
            className="gap-3 px-5 pt-4"
            style={{ paddingBottom: insets.bottom + 16 }}
          >
            <Text className="text-center font-normal text-xs text-slate-400">
              By booking, you agree to the Hatud Advance Booking terms.
            </Text>
            <Pressable
              onPress={startAdvanceBooking}
              className="items-center rounded-[14px] bg-[#007AFF] py-4"
            >
              <Text className="font-semibold text-[15px] text-white">
                Get Started
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Choose Date & Time Sheet */}
      <Modal
        visible={scheduleSheetVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setScheduleSheetVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            accessibilityLabel="Close schedule dialog"
            className="absolute inset-0"
            onPress={() => setScheduleSheetVisible(false)}
          />
          <View
            className="gap-4 rounded-t-[28px] bg-white px-5 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 12 }}
          >
            <View className="h-[5px] w-9 self-center rounded-full bg-black/15" />
            <View>
              <Text className="font-bold text-[22px] text-slate-900">
                Choose date & time
              </Text>
              <Text className="mt-1 font-normal text-[13px] text-slate-500">
                Pickup is at least 2 hours from now. Your fare is locked when
                you book.
              </Text>
            </View>

            {/* Quick picks */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              {presets.map((p) => {
                const on = draftPickupAt === p.ts;
                return (
                  <Pressable
                    key={p.label}
                    accessibilityRole="button"
                    accessibilityState={{ selected: on }}
                    onPress={() => pickPreset(p.ts)}
                    className={`rounded-full border px-3.5 py-2 ${
                      on
                        ? "border-[#007AFF] bg-[#007AFF]/10"
                        : "border-transparent bg-[#F2F2F7]"
                    }`}
                  >
                    <Text
                      className={`font-medium text-[13px] ${
                        on ? "text-[#007AFF]" : "text-slate-700"
                      }`}
                    >
                      {p.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View className="gap-2.5">
              {/* Date row */}
              <Pressable
                onPress={() =>
                  setOpenField((f) => (f === "date" ? null : "date"))
                }
                className={`flex-row items-center gap-3 rounded-[14px] border px-4 py-3.5 ${
                  openField === "date"
                    ? "border-[#007AFF] bg-white"
                    : "border-transparent bg-[#F2F2F7]"
                }`}
              >
                <Calendar size={20} color="#64748B" />
                <Text className="flex-1 font-medium text-[15px] text-slate-900">
                  {draftPickupAt !== null
                    ? `${dayName(manilaDayStart(draftPickupAt), todayStart)}, ${fmtDate(draftPickupAt)}`
                    : draftActiveDay !== null
                      ? fmtDate(draftActiveDay)
                      : "Select date"}
                </Text>
                <ChevronDown size={18} color="#8E8E93" />
              </Pressable>
              {openField === "date" && (
                <Animated.View entering={FadeInDown.duration(150)}>
                  <ScrollView
                    style={{ maxHeight: 200 }}
                    className="rounded-[16px] border border-black/[0.06] bg-white"
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                  >
                    {dayOptions.map((d) => {
                      const on = d === draftActiveDay;
                      return (
                        <Pressable
                          key={d}
                          onPress={() => pickDraftDay(d)}
                          className={`flex-row items-center justify-between border-b border-black/[0.05] px-4 py-3 ${
                            on ? "bg-[#007AFF]/[0.06]" : ""
                          }`}
                        >
                          <Text
                            className={`text-[15px] ${
                              on
                                ? "font-semibold text-[#007AFF]"
                                : "font-medium text-slate-800"
                            }`}
                          >
                            {dayName(d, todayStart)}, {fmtDate(d)}
                          </Text>
                          {on && <Check size={17} color="#007AFF" />}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </Animated.View>
              )}

              {/* Time row */}
              <Pressable
                onPress={() =>
                  setOpenField((f) => (f === "time" ? null : "time"))
                }
                className={`flex-row items-center gap-3 rounded-[14px] border px-4 py-3.5 ${
                  openField === "time"
                    ? "border-[#007AFF] bg-white"
                    : "border-transparent bg-[#F2F2F7]"
                }`}
              >
                <Clock size={20} color="#64748B" />
                <Text className="flex-1 font-medium text-[15px] text-slate-900">
                  {draftPickupAt !== null
                    ? fmtTime(draftPickupAt)
                    : "Select time"}
                </Text>
                <ChevronDown size={18} color="#8E8E93" />
              </Pressable>
              {openField === "time" && (
                <Animated.View entering={FadeInDown.duration(150)}>
                  <ScrollView
                    style={{ maxHeight: 200 }}
                    className="rounded-[16px] border border-black/[0.06] bg-white"
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                  >
                    {draftSlots.map((t) => {
                      const on = t === draftPickupAt;
                      return (
                        <Pressable
                          key={t}
                          onPress={() => pickDraftTime(t)}
                          className={`flex-row items-center justify-between border-b border-black/[0.05] px-4 py-3 ${
                            on ? "bg-[#007AFF]/[0.06]" : ""
                          }`}
                        >
                          <Text
                            className={`text-[15px] ${
                              on
                                ? "font-semibold text-[#007AFF]"
                                : "font-medium text-slate-800"
                            }`}
                            style={{ fontVariant: ["tabular-nums"] }}
                          >
                            {fmtTime(t)}
                          </Text>
                          {on && <Check size={17} color="#007AFF" />}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </Animated.View>
              )}
            </View>

            {draftError && (
              <Animated.Text
                entering={FadeIn.duration(200)}
                className="font-normal text-sm text-[#FF3B30]"
              >
                {draftError}
              </Animated.Text>
            )}

            <PressableScale
              onPress={confirmSchedule}
              className={`items-center rounded-[14px] py-4 ${
                draftPickupAt === null ? "bg-[#E5E5EA]" : "bg-[#007AFF]"
              }`}
            >
              <Text
                className={`font-semibold text-[15px] ${
                  draftPickupAt === null ? "text-slate-500" : "text-white"
                }`}
              >
                {draftPickupAt === null
                  ? "Confirm time"
                  : `Confirm • ${fmtDate(draftPickupAt)}, ${fmtTime(draftPickupAt)}`}
              </Text>
            </PressableScale>
          </View>
        </View>
      </Modal>

      {/* Confirm Map Destination Sheet */}
      <Modal
        visible={confirmDestinationVisible}
        transparent
        animationType="slide"
        onRequestClose={chooseAnotherDestination}
      >
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            accessibilityLabel="Choose a different destination"
            className="absolute inset-0"
            onPress={chooseAnotherDestination}
          />
          <View
            className="gap-3.5 rounded-t-[28px] bg-white px-5 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 12 }}
          >
            <View className="h-[5px] w-9 self-center rounded-full bg-black/15" />
            <View>
              <Text className="font-bold text-[19px] text-slate-900">
                Use this destination?
              </Text>
              <Text className="mt-1 font-normal text-[13px] text-slate-500">
                Confirm this map pin, or choose another point.
              </Text>
            </View>
            <PressableScale
              onPress={confirmMapDestination}
              className="items-center rounded-[14px] bg-[#007AFF] py-4"
            >
              <Text className="font-semibold text-[15px] text-white">
                Confirm Destination
              </Text>
            </PressableScale>
            <PressableScale
              onPress={chooseAnotherDestination}
              className="items-center rounded-[14px] bg-[#F2F2F7] py-4"
            >
              <Text className="font-semibold text-[15px] text-slate-800">
                Choose Another
              </Text>
            </PressableScale>
          </View>
        </View>
      </Modal>

      {/* Save Place Sheet */}
      <Modal
        visible={savePlaceVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSavePlaceVisible(false)}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : "height"}
          className="flex-1 justify-end bg-black/40"
        >
          <Pressable
            accessibilityLabel="Close save place dialog"
            className="absolute inset-0"
            onPress={() => setSavePlaceVisible(false)}
          />
          <View
            className="gap-4 rounded-t-[28px] bg-white px-5 pt-3"
            style={{ paddingBottom: Math.max(insets.bottom, 16) + 12 }}
          >
            <View className="h-[5px] w-9 self-center rounded-full bg-black/15" />
            <View>
              <Text className="font-bold text-[19px] text-slate-900">
                Save this destination
              </Text>
              <Text className="mt-1 font-normal text-[13px] text-slate-500">
                Give this place a name so you can find it quickly next time.
              </Text>
            </View>
            <TextInput
              value={newPlaceName}
              onChangeText={setNewPlaceName}
              placeholder="Place name"
              placeholderTextColor="#8E8E93"
              maxLength={32}
              autoCapitalize="words"
              autoFocus
              returnKeyType="done"
              onSubmitEditing={saveSelectedPlace}
              className="rounded-[14px] bg-[#F2F2F7] px-4 py-3.5 font-normal text-[15px] text-slate-900"
            />
            <View className="flex-row flex-wrap gap-2">
              {["Home", "Work", "School", "Market", "Terminal"].map((name) => (
                <Pressable
                  key={name}
                  onPress={() => setNewPlaceName(name)}
                  className={`rounded-full border px-3.5 py-2 ${
                    newPlaceName === name
                      ? "border-[#007AFF] bg-[#007AFF]/10"
                      : "border-transparent bg-[#F2F2F7]"
                  }`}
                >
                  <Text
                    className={`font-medium text-[13px] ${
                      newPlaceName === name
                        ? "text-[#007AFF]"
                        : "text-slate-700"
                    }`}
                  >
                    {name}
                  </Text>
                </Pressable>
              ))}
            </View>
            {savePlaceError && (
              <Animated.Text
                entering={FadeIn.duration(200)}
                className="font-normal text-sm text-[#FF3B30]"
              >
                {savePlaceError}
              </Animated.Text>
            )}
            <PressableScale
              onPress={saveSelectedPlace}
              className="items-center rounded-[14px] bg-[#007AFF] py-4"
            >
              <Text className="font-semibold text-[15px] text-white">
                Save Place
              </Text>
            </PressableScale>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
