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
import { CameraView, useCameraPermissions } from "expo-camera";
import * as Location from "expo-location";
import { useLocalSearchParams, useRouter } from "expo-router";
import {
  ArrowLeft,
  ArrowUpDown,
  Ban,
  Bookmark,
  Calendar,
  CalendarClock,
  Camera,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  LocateFixed,
  MapPinOff,
  MessageCircle,
  Navigation,
  Phone,
  Plus,
  ShieldCheck,
  Star,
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
  AppState,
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
} as const;
type Vehicle = keyof typeof RATES;

const fareFor = (v: Vehicle, km: number) =>
  Math.round(RATES[v].base + km * RATES[v].perKm);

const NOTES = ["Wait by gate", "Have ₱500 bill", "Call on arrival"];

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

/* ---------- Hatud Later scheduling (Asia/Manila = UTC+8, no DST) ---------- */

type Mode = "now" | "later";
type SafetyStep = "overview" | "selfie" | "camera";

const MANILA_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const MIN_LEAD_MS = 2 * 60 * 60 * 1000; // book at least 2 hours ahead
const CANCEL_BEFORE_MS = 60 * 60 * 1000; // free cancel until 1 hour before pickup
const STEP_MS = 30 * 60 * 1000; // pickup slots every 30 minutes
const FIRST_SLOT_MIN = 0; // 12:00 AM
const LAST_SLOT_MIN = 23 * 60 + 30; // 11:30 PM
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

// Earliest allowed pickup: now + 2h, rounded up to the next 30 min
const earliestPickup = (now: number) =>
  Math.ceil((now + MIN_LEAD_MS) / STEP_MS) * STEP_MS;

// Timestamp of 12:00 AM Manila time for the day that contains ts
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

// e.g. "16 Dec"
const fmtDate = (ts: number) => {
  const d = new Date(ts + MANILA_MS);
  return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
};

// e.g. "1:00 AM"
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

/* ---------- Place labels ---------- */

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

    // A named place (mall, school, etc.). Road names are skipped so plain spots fall back to the barangay.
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

/* ---------- Animated helpers ---------- */

type PressableScaleProps = Omit<PressableProps, "children"> & {
  className?: string;
  containerClassName?: string;
  entering?: ComponentProps<typeof Animated.View>["entering"];
  children?: ReactNode;
};

// Pressable that springs down slightly while pressed.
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

function PulseDot({ className = "bg-green-500" }: { className?: string }) {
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
    <View className="h-2 overflow-hidden rounded-full bg-slate-100">
      <Animated.View className="h-2 rounded-full bg-green-500" style={style} />
    </View>
  );
}

/* ---------- Screen ---------- */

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
  const [booked, setBooked] = useState(false);
  const [pickupName, setPickupName] = useState<string | null>(null);
  const [destinationName, setDestinationName] = useState<string | null>(null);
  const [collapsed, setCollapsed] = useState(false);
  const toggleCollapsed = (next?: boolean) => setCollapsed((c) => next ?? !c);
  const [routeInfo, setRouteInfo] = useState<{
    km: number;
    minutes: number;
  } | null>(null);

  // Hatud Now / Hatud Later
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
  // Advance Booking intro (shown the first time Later is opened this session)
  const [introVisible, setIntroVisible] = useState(false);
  const introSeen = useRef(false);
  // Confirmed schedule
  const [scheduleDay, setScheduleDay] = useState<number | null>(null);
  const [scheduleTime, setScheduleTime] = useState<number | null>(null);
  const [scheduleError, setScheduleError] = useState<string | null>(null);
  // "Choose date and time" sheet (draft values until Confirm time)
  const [scheduleSheetVisible, setScheduleSheetVisible] = useState(false);
  const [draftDay, setDraftDay] = useState<number | null>(null);
  const [draftTime, setDraftTime] = useState<number | null>(null);
  const [draftError, setDraftError] = useState<string | null>(null);
  const [openField, setOpenField] = useState<"date" | "time" | null>(null);
  const schedulePrompted = useRef(false);
  // Fare and pickup time frozen at the moment the ride was scheduled (Price-Lock)
  const [lock, setLock] = useState<{ fare: number; pickupAt: number } | null>(
    null,
  );

  // Home screen card opens this screen with ?mode=later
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

  // Keep the clock fresh while Later is open so expired slots disappear
  useEffect(() => {
    if (mode !== "later") return;
    setClock(Date.now());
    const id = setInterval(() => setClock(Date.now()), 30_000);
    return () => clearInterval(id);
  }, [mode]);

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

  // Confirmed selection (resets automatically if it falls under the 2h rule)
  const activeDay =
    scheduleDay !== null && dayOptions.includes(scheduleDay)
      ? scheduleDay
      : (dayOptions[0] ?? null);
  const timeSlots = activeDay === null ? [] : slotsFor(activeDay, clock);
  const pickupAt =
    scheduleTime !== null && timeSlots.includes(scheduleTime)
      ? scheduleTime
      : null;

  // Draft selection inside the sheet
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

  // Opens the sheet with the earliest slot (now + 2h) already selected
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
    // keep the same time of day if it's still allowed on the new date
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
    setDraftTime(t);
    setDraftError(null);
    setOpenField(null);
  };

  const confirmSchedule = () => {
    if (draftPickupAt === null) {
      setDraftError("Select a date and time.");
      return;
    }
    // Re-check at tap time: the sheet may have been open for a while
    if (draftPickupAt < earliestPickup(Date.now())) {
      setClock(Date.now());
      setDraftTime(null);
      setDraftError(
        "Pickup must be at least 2 hours from now. Please pick a later time.",
      );
      return;
    }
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

  // Drop stale route data so the fare never uses the previous route's distance
  useEffect(() => {
    setRouteInfo(null);
    if (!pickup || !destination) {
      setBooked(false);
      setLock(null);
    }
  }, [pickup, destination]);

  // straight-line distance x1.3 to approximate road distance
  const km =
    pickup && destination
      ? (routeInfo?.km ?? distanceKm(pickup, destination) * 1.3)
      : null;
  const fare = km === null ? null : fareFor(vehicle, km);
  const shownFare = booked && lock ? lock.fare : fare;
  const etaMin =
    km === null
      ? null
      : routeInfo
        ? Math.max(2, Math.round(routeInfo.minutes))
        : Math.max(2, Math.round((km / 25) * 60));
  const routeMode = km !== null && fare !== null && etaMin !== null;

  // Once pickup + destination are set in Later mode, ask for the date and time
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

  const savedDestination = destination
    ? savedPlaces.find(
        (p) =>
          p.coordinate[0].toFixed(4) === destination[0].toFixed(4) &&
          p.coordinate[1].toFixed(4) === destination[1].toFixed(4),
      )
    : undefined;
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const placesRef = useRef<HatudPlaces>({ saved: [], recent: [] });
  const placesWriteQueue = useRef<Promise<void>>(Promise.resolve());
  const pickupChosen = useRef(false);
  const locationErrorShown = useRef(false);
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

  const swapPoints = () => {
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

      // Permission granted but no fix: open the system Location screen (Android only)
      if (Platform.OS === "android" && perm.status === "granted") {
        try {
          await Linking.sendIntent("android.settings.LOCATION_SOURCE_SETTINGS");
          return;
        } catch {
          // fall through to app settings
        }
      }

      // Permission missing: ask again if the OS still allows it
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

    // Permission permanently denied (or iOS): app settings is the only option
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
  };

  const confirmMapDestination = () => {
    if (!pendingDestination) return;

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

  const onBookPress = () => {
    if (booked) {
      // Free cancellation ends 1 hour before a scheduled pickup
      if (later && lock && lock.pickupAt - Date.now() < CANCEL_BEFORE_MS) {
        setScheduleError(
          "Free cancellation ended 1 hour before pickup. Please contact your driver.",
        );
        return;
      }
      setScheduleError(null);
      setBooked(false);
      setLock(null);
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
    completeBooking();
  };

  const completeBooking = () => {
    if (later && fare !== null && pickupAt !== null) {
      setLock({ fare, pickupAt });
    }
    setBooked(true);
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

  return (
    <View className="flex-1">
      <HatudMap
        pickup={pickup}
        destination={pendingDestination ?? destination}
        focus={focus}
        driver={driver}
        onPress={onMapPress}
        onRoute={setRouteInfo}
      />

      {locationError && !routeMode && !demoRunning && (
        <Animated.View
          entering={FadeInDown.duration(250)}
          exiting={FadeOutUp.duration(150)}
          className="absolute left-4 right-4 z-10 flex-row items-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-3 py-3"
          style={{ top: insets.top + 8 }}
        >
          <View className="h-8 w-8 items-center justify-center rounded-full bg-rose-100">
            <MapPinOff size={16} color="#E11D48" />
          </View>
          <Text className="flex-1 font-poppins-medium text-sm text-slate-900">
            {locationError}
          </Text>
          <PressableScale
            onPress={() => {
              void openLocationSettings();
            }}
            className="rounded-full bg-rose-600 px-4 py-2"
          >
            <Text className="font-poppins-bold text-xs text-white">Enable</Text>
          </PressableScale>
        </Animated.View>
      )}

      <Animated.View
        layout={LinearTransition.duration(250)}
        className="absolute bottom-0 left-0 right-0 bg-white rounded-t-3xl px-5 pt-3"
        style={{ paddingBottom: tabPadding }}
      >
        <Pressable
          accessibilityLabel={collapsed ? "Expand panel" : "Collapse panel"}
          hitSlop={{ top: 16, bottom: 16, left: 80, right: 80 }}
          onPress={() => toggleCollapsed()}
          className="self-center mb-3 py-1"
        >
          <View className="w-10 h-1 rounded-full bg-slate-300" />
        </Pressable>

        {collapsed ? (
          <Animated.View entering={FadeIn.duration(200)}>
            <Pressable
              onPress={() => toggleCollapsed(false)}
              className="flex-row items-center justify-between py-2"
            >
              <Text
                className="flex-1 font-poppins-medium text-slate-700"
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
                <Text className="font-poppins-semibold text-slate-900">
                  ₱{shownFare}
                </Text>
              )}
            </Pressable>
          </Animated.View>
        ) : (
          <Animated.View entering={FadeIn.duration(200)}>
            {/* Now / Later pill: choose this first */}
            {!demoRunning && (
              <View
                className="mb-3 flex-row self-center rounded-full bg-slate-100 p-1"
                style={{ opacity: booked ? 0.6 : 1 }}
              >
                {(["now", "later"] as const).map((m) => {
                  const on = mode === m;
                  return (
                    <Pressable
                      key={m}
                      disabled={booked}
                      onPress={() => {
                        setMode(m);
                        setScheduleError(null);
                        if (m === "later" && !introSeen.current) {
                          setIntroVisible(true);
                        }
                      }}
                      className={`flex-row items-center gap-2 rounded-full px-5 py-2.5 ${
                        on ? "bg-white" : "bg-transparent"
                      }`}
                      style={
                        on
                          ? {
                              shadowColor: "#000",
                              shadowOpacity: 0.1,
                              shadowRadius: 2,
                              shadowOffset: { width: 0, height: 1 },
                              elevation: 1,
                            }
                          : undefined
                      }
                    >
                      {m === "now" ? (
                        <Zap size={16} color={on ? "#132A1F" : "#64748B"} />
                      ) : (
                        <CalendarClock
                          size={16}
                          color={on ? "#132A1F" : "#64748B"}
                        />
                      )}
                      <Text
                        className={`font-poppins-semibold text-base ${
                          on ? "text-slate-900" : "text-slate-500"
                        }`}
                      >
                        {m === "now" ? "Now" : "Later"}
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
                  onPress={openScheduleSheet}
                  className="flex-row items-center gap-3 rounded-2xl border border-green-200 bg-green-50 px-3 py-3"
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-[#1E6F3D]">
                    <CalendarClock size={18} color="#fff" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-[10px] font-poppins-bold tracking-wider text-[#1E6F3D]">
                      PICKUP TIME
                    </Text>
                    <Text
                      numberOfLines={1}
                      className={`font-poppins-semibold ${
                        pickupLabel ? "text-slate-900" : "text-slate-500"
                      }`}
                    >
                      {pickupLabel ?? "Choose date & time"}
                    </Text>
                  </View>
                  {!booked && <ChevronRight size={18} color="#1E6F3D" />}
                </Pressable>
                {scheduleError && (
                  <Text className="mt-1.5 text-xs font-poppins-medium text-rose-600">
                    {scheduleError}
                  </Text>
                )}
              </View>
            )}

            {!routeMode && (
              <>
                <Animated.View
                  entering={FadeIn.duration(250)}
                  className="rounded-2xl border border-slate-200 bg-slate-50 px-3"
                >
                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => setActive("pickup")}
                      className="flex-1 flex-row items-center gap-3 py-3.5"
                    >
                      <View className="h-3 w-3 rounded-full bg-green-500" />
                      <Text
                        numberOfLines={1}
                        className={`flex-1 font-poppins-bold ${
                          pickup ? "text-slate-800" : "text-slate-400"
                        } ${active === "pickup" ? "font-poppins-medium" : ""}`}
                      >
                        {pickup
                          ? (pickupName ?? "Pickup pinned")
                          : locating
                            ? "Getting current location..."
                            : "Enter pickup point"}
                      </Text>
                      {pickup && (
                        <Pressable
                          hitSlop={12}
                          onPress={() => {
                            pickupChosen.current = true;
                            locationErrorShown.current = false;
                            setLocationError(null);
                            setPickup(null);
                            setActive("pickup");
                          }}
                        >
                          <X size={16} color="#94A3B8" />
                        </Pressable>
                      )}
                    </Pressable>
                    <PressableScale
                      onPress={requestPickupLocation}
                      className="h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white"
                    >
                      <LocateFixed size={18} color="#132A1F" />
                    </PressableScale>
                  </View>

                  <View className="ml-1.5 h-px bg-slate-200" />

                  <View className="flex-row items-center gap-2">
                    <Pressable
                      onPress={() => setActive("destination")}
                      className="flex-1 flex-row items-center gap-3 py-3.5"
                    >
                      <View className="h-3 w-3 rounded-full bg-rose-500" />
                      <Text
                        numberOfLines={1}
                        className={`flex-1 font-poppins ${
                          destination ? "text-slate-800" : "text-slate-500"
                        } ${
                          active === "destination" ? "font-poppins-medium" : ""
                        }`}
                      >
                        {destination
                          ? (destinationName ?? "Destination pinned")
                          : "Where to?"}
                      </Text>
                      {destination && (
                        <Pressable
                          hitSlop={12}
                          onPress={() => {
                            setDestination(null);
                            setPendingDestination(null);
                            setActive("destination");
                          }}
                        >
                          <X size={16} color="#94A3B8" />
                        </Pressable>
                      )}
                    </Pressable>
                    {pickup && destination && (
                      <PressableScale
                        accessibilityLabel="Swap pickup and destination"
                        onPress={swapPoints}
                        className="h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white"
                      >
                        <ArrowUpDown size={16} color="#132A1F" />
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
                        className="h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white"
                      >
                        <Bookmark size={16} color="#132A1F" />
                      </PressableScale>
                    )}
                  </View>
                </Animated.View>
              </>
            )}

            {placesError && (
              <Text className="mt-2 text-xs text-rose-600">{placesError}</Text>
            )}

            {!demoRunning &&
              km !== null &&
              fare !== null &&
              etaMin !== null && (
                <Animated.View
                  entering={FadeInDown.duration(300)}
                  className="gap-3"
                >
                  {/* Header */}
                  <View className="flex-row items-center gap-2">
                    <PressableScale
                      accessibilityLabel="Back"
                      onPress={() => {
                        setDestination(null);
                        setPendingDestination(null);
                        setActive("destination");
                      }}
                      className="h-10 w-10 items-center justify-center rounded-full bg-slate-100"
                    >
                      <ChevronLeft size={20} color="#132A1F" />
                    </PressableScale>
                    <View className="flex-1 flex-row items-center rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5">
                      <Text
                        numberOfLines={1}
                        className="flex-1 font-poppins-semibold text-slate-900"
                      >
                        {pickupName ?? "Pickup"} →{" "}
                        {destinationName ?? "Destination"}
                      </Text>
                      <Pressable hitSlop={8} onPress={swapPoints}>
                        <ArrowUpDown size={16} color="#1E6F3D" />
                      </Pressable>
                    </View>
                    <PressableScale
                      accessibilityLabel={
                        savedDestination
                          ? "Remove saved place"
                          : "Save destination"
                      }
                      onPress={() => {
                        if (savedDestination) {
                          removeSavedPlace(savedDestination.id);
                          return;
                        }
                        setNewPlaceName("");
                        setSavePlaceError(null);
                        setSavePlaceVisible(true);
                      }}
                      className={`h-10 w-10 items-center justify-center rounded-full ${
                        savedDestination ? "bg-amber-100" : "bg-slate-100"
                      }`}
                    >
                      <Animated.View
                        key={savedDestination ? "saved" : "unsaved"}
                        entering={ZoomIn.duration(220)}
                      >
                        <Star
                          size={18}
                          color={savedDestination ? "#D97706" : "#64748B"}
                          fill={savedDestination ? "#D97706" : "none"}
                        />
                      </Animated.View>
                    </PressableScale>
                  </View>

                  {/* Scrollable middle, header and Book stay pinned */}
                  <ScrollView
                    style={{ maxHeight: height * 0.4 }}
                    showsVerticalScrollIndicator={false}
                    contentContainerClassName="gap-3"
                  >
                    {/* Price-Lock note (Later mode) */}
                    {later && (
                      <Animated.View
                        entering={FadeInDown.duration(250)}
                        className="flex-row items-center gap-2 rounded-xl border border-green-200 bg-green-50 px-3 py-2.5"
                      >
                        <ShieldCheck size={16} color="#1E6F3D" />
                        <Text className="flex-1 text-xs font-poppins-medium text-green-900">
                          Price-Lock™ • Your fare is locked when you schedule.
                          Zero rain surge.
                        </Text>
                      </Animated.View>
                    )}

                    {/* Stats */}
                    <View className="flex-row gap-2">
                      {[
                        {
                          value: `${km.toFixed(1)} km`,
                          label: "Distance",
                          green: false,
                        },
                        {
                          value: `${etaMin} min`,
                          label: "Est. Time",
                          green: false,
                        },
                        {
                          value: routeInfo ? "Fastest" : "Estimate",
                          label: "Route",
                          green: true,
                        },
                      ].map((s, i) => (
                        <Animated.View
                          key={s.label}
                          entering={FadeInDown.delay(60 * i).duration(300)}
                          className="flex-1 items-center rounded-xl border border-slate-200 py-2"
                        >
                          <Text
                            className={`font-poppins-semibold ${
                              s.green ? "text-green-700" : "text-slate-900"
                            }`}
                          >
                            {s.value}
                          </Text>
                          <Text className="text-[10px] font-poppins text-slate-500">
                            {s.label}
                          </Text>
                        </Animated.View>
                      ))}
                    </View>

                    {/* Vehicles */}
                    {(Object.keys(RATES) as Vehicle[]).map((v, i) => (
                      <PressableScale
                        key={v}
                        disabled={booked}
                        entering={FadeInDown.delay(180 + 70 * i).duration(300)}
                        onPress={() => setVehicle(v)}
                        className={`flex-row items-center gap-3 rounded-2xl border p-3 ${
                          vehicle === v
                            ? "border-green-600 bg-green-50"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <View className="h-11 w-11 items-center justify-center rounded-xl bg-slate-100">
                          <Text className="text-xl">{RATES[v].icon}</Text>
                        </View>
                        <View className="flex-1">
                          <Text className="font-poppins-semibold text-slate-900">
                            {RATES[v].label}
                          </Text>
                          <Text className="text-xs font-poppins text-slate-500">
                            {RATES[v].desc}
                          </Text>
                        </View>
                        <Text className="font-poppins-semibold text-lg text-slate-900">
                          ₱{fareFor(v, km)}
                        </Text>
                      </PressableScale>
                    ))}

                    {/* Payment */}
                    <Animated.View
                      entering={FadeInDown.delay(400).duration(300)}
                      className="flex-row rounded-xl bg-slate-100 p-1"
                    >
                      {(["cash", "gcash"] as const).map((p) => (
                        <Pressable
                          key={p}
                          disabled={booked}
                          onPress={() => setPayment(p)}
                          className={`flex-1 items-center rounded-lg py-2 ${
                            payment === p ? "bg-white" : ""
                          }`}
                        >
                          <Text className="font-poppins-medium text-slate-700">
                            {p === "cash" ? "💵 Cash" : "📱 GCash"}
                          </Text>
                        </Pressable>
                      ))}
                    </Animated.View>

                    {/* Notes for driver */}
                    <Animated.View
                      entering={FadeInDown.delay(460).duration(300)}
                      className="flex-row flex-wrap gap-2"
                    >
                      {NOTES.map((n) => {
                        const on = notes.includes(n);
                        return (
                          <Pressable
                            key={n}
                            disabled={booked}
                            onPress={() =>
                              setNotes((cur) =>
                                on ? cur.filter((x) => x !== n) : [...cur, n],
                              )
                            }
                            className={`rounded-full border px-3 py-1.5 ${
                              on
                                ? "border-green-600 bg-green-50"
                                : "border-slate-200 bg-white"
                            }`}
                          >
                            <Text className="text-xs font-poppins-medium text-slate-600">
                              {n}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </Animated.View>
                  </ScrollView>

                  {/* Book */}
                  <PressableScale
                    onPress={onBookPress}
                    className={`flex-row items-center justify-center gap-2 rounded-xl py-3.5 ${
                      booked
                        ? "bg-slate-200"
                        : later && pickupAt === null
                          ? "bg-slate-300"
                          : "bg-[#16A34A]"
                    }`}
                  >
                    {booked && !later && <PulseDot className="bg-slate-500" />}
                    <Text
                      className={`font-poppins-semibold ${
                        booked
                          ? "text-slate-700"
                          : later && pickupAt === null
                            ? "text-slate-600"
                            : "text-white"
                      }`}
                    >
                      {booked
                        ? later && lock
                          ? `Scheduled ✓ ${fmtDate(lock.pickupAt)}, ${fmtTime(lock.pickupAt)} (tap to cancel)`
                          : "Searching for a driver... (tap to cancel)"
                        : isLoaded && !isSignedIn
                          ? "Sign in to book"
                          : later
                            ? pickupAt === null
                              ? "Choose pickup time"
                              : `Schedule ${RATES[vehicle].label} • ${fmtDate(pickupAt)}, ${fmtTime(pickupAt)} • ₱${fare}`
                            : `Book ${RATES[vehicle].label} • ₱${fare}`}
                    </Text>
                  </PressableScale>
                </Animated.View>
              )}

            {demoRunning && fare !== null && (
              <Animated.View
                entering={FadeInUp.duration(300)}
                className="gap-3"
              >
                {/* Status + progress */}
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-2 rounded-full bg-green-50 px-3 py-1">
                    <PulseDot />
                    <Text className="text-xs font-poppins-semibold text-green-700">
                      {demoStatus}
                    </Text>
                  </View>
                  <Text className="text-xs font-poppins-semibold text-slate-600">
                    {Math.round(demoProgress * 100)}%
                  </Text>
                </View>
                <ProgressBar value={demoProgress} />

                {/* Driver card */}
                <Animated.View
                  entering={SlideInRight.delay(120).duration(350)}
                  className="flex-row items-center gap-3 rounded-2xl border border-slate-200 p-3"
                >
                  <View className="h-11 w-11 items-center justify-center rounded-full bg-green-100">
                    <Text className="font-poppins-semibold text-green-800">
                      KJ
                    </Text>
                  </View>
                  <View className="flex-1">
                    <Text className="font-poppins-semibold text-slate-900">
                      Kuya Jun • <Text className="text-amber-600">4.9★</Text>
                    </Text>
                    <Text className="text-xs font-poppins text-slate-500">
                      Honda Click 125 • Plate 482-ANT
                    </Text>
                  </View>
                  <PressableScale className="h-9 w-9 items-center justify-center rounded-lg border border-rose-200 bg-rose-50">
                    <Phone size={16} color="#E11D48" />
                  </PressableScale>
                  <PressableScale className="h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50">
                    <MessageCircle size={16} color="#8B5CF6" />
                  </PressableScale>
                </Animated.View>

                {/* Trip summary */}
                <Animated.View
                  entering={FadeInDown.delay(220).duration(300)}
                  className="flex-row items-center justify-between rounded-xl border border-slate-200 px-3 py-3"
                >
                  <Text
                    numberOfLines={1}
                    className="flex-1 font-poppins text-slate-600"
                  >
                    {pickupName ?? "Pickup"} →{" "}
                    <Text className="font-poppins-semibold text-slate-900">
                      {destinationName ?? "Destination"}
                    </Text>
                  </Text>
                  <Text className="font-poppins-semibold text-green-700">
                    ₱{fare} ({payment === "cash" ? "Cash" : "GCash"})
                  </Text>
                </Animated.View>

                <PressableScale
                  onPress={endDemo}
                  className="items-center rounded-xl bg-slate-100 py-3.5"
                >
                  <Text className="font-poppins-semibold text-slate-800">
                    End Demo & Back to Search
                  </Text>
                </PressableScale>
              </Animated.View>
            )}

            {placesReady && !(pickup && destination) && (
              <View className="mt-4 gap-4">
                <View>
                  <View className="mb-2 flex-row items-center justify-between">
                    <Text className="text-xs font-poppins-semibold text-slate-500">
                      SAVED PLACES
                    </Text>
                    {savedPlaces.length > 0 && (
                      <Pressable
                        hitSlop={8}
                        onPress={() => setEditingPlaces((e) => !e)}
                      >
                        <Text className="text-xs font-poppins-semibold text-[#1E6F3D]">
                          {editingPlaces ? "Done" : "Edit"}
                        </Text>
                      </Pressable>
                    )}
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerClassName="gap-2"
                  >
                    {savedPlaces.map((place) => (
                      <Animated.View
                        key={place.id}
                        entering={FadeIn.duration(250)}
                        exiting={FadeOut.duration(150)}
                        layout={LinearTransition.duration(200)}
                        className="flex-row items-center rounded-full border border-green-200 bg-green-50"
                      >
                        <Pressable
                          onPress={() => selectPlace(place)}
                          className="py-2 pl-3 pr-3"
                        >
                          <Text className="font-poppins-medium text-green-900">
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
                            className="flex-row items-center gap-1 rounded-xl border border-dashed border-slate-300 px-4 py-2.5"
                          >
                            <Plus size={12} color="#64748B" />
                            <Text className="font-poppins-semibold text-slate-900">
                              {n}
                            </Text>
                          </Pressable>
                        </Animated.View>
                      ))}
                  </ScrollView>
                </View>

                {recentPlaces.length > 0 && (
                  <View>
                    <Text className="mb-1 text-xs font-poppins-semibold text-slate-500">
                      RECENT DESTINATIONS
                    </Text>
                    {recentPlaces.slice(0, 3).map((place, i) => (
                      <Animated.View
                        key={place.id}
                        entering={FadeInDown.delay(60 * i).duration(250)}
                        exiting={FadeOut.duration(150)}
                        layout={LinearTransition.duration(200)}
                        className="flex-row items-center gap-3 border-b border-slate-100 py-2.5"
                      >
                        <Pressable
                          onPress={() => selectPlace(place)}
                          className="flex-1 flex-row items-center gap-3"
                        >
                          <Clock size={18} color="#64748B" />
                          <Text
                            numberOfLines={1}
                            className="flex-1 font-poppins-bold text-slate-900"
                          >
                            {place.name}
                          </Text>
                          {pickup && (
                            <Text className="font-poppins-bold text-xs text-[#0B875B]">
                              {distanceKm(pickup, place.coordinate).toFixed(1)}{" "}
                              km
                            </Text>
                          )}
                        </Pressable>
                        <Pressable
                          accessibilityLabel={`Remove recent destination ${place.name}`}
                          hitSlop={8}
                          onPress={() => removeRecentPlace(place.id)}
                        >
                          <X size={14} color="#94A3B8" />
                        </Pressable>
                      </Animated.View>
                    ))}
                  </View>
                )}
              </View>
            )}

            {!routeMode && (
              <PressableScale
                onPress={startDemo}
                containerClassName="mt-4"
                className="flex-row items-center gap-3 rounded-xl border border-dashed border-green-300 bg-green-50 px-3 py-3"
              >
                <View className="rounded bg-[#1E6F3D] px-1.5 py-0.5">
                  <Text className="text-[10px] font-poppins-semibold text-white">
                    DEMO
                  </Text>
                </View>
                <Text className="font-poppins-semibold text-slate-800">
                  {demoRunning ? "Trip in progress..." : "Try demo mode"}
                </Text>
                <Text className="flex-1 text-xs font-poppins text-green-700">
                  • Simulated trip
                </Text>
                <ChevronRight size={16} color="#1E6F3D" />
              </PressableScale>
            )}
          </Animated.View>
        )}
      </Animated.View>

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
          /* ---------- Step 3: camera ---------- */
          <View className="flex-1 bg-white">
            <View className="px-5" style={{ paddingTop: insets.top + 12 }}>
              <Pressable
                accessibilityLabel="Back"
                onPress={() => setSafetyStep("selfie")}
                className="h-11 w-11 justify-center"
              >
                <ArrowLeft size={24} color="#132A1F" />
              </Pressable>
            </View>

            <View className="flex-1 items-center justify-center px-5">
              <View
                className="items-center justify-center rounded-full border-4 border-[#16A34A]"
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
                  <Text className="px-6 text-center font-poppins-medium text-slate-500">
                    Camera permission is required.
                  </Text>
                )}
              </View>

              <Text className="mt-8 text-center font-poppins-bold text-xl text-slate-900">
                Position your head in the circle
              </Text>

              {safetyError && (
                <Text className="mt-3 text-center font-poppins-medium text-sm text-rose-600">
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
                  capturingSelfie ? "bg-slate-300" : "bg-[#16A34A]"
                }`}
              >
                <Camera size={30} color="#fff" />
              </Pressable>
            </View>
          </View>
        ) : safetyStep === "selfie" ? (
          /* ---------- Step 2: selfie intro ---------- */
          <View className="flex-1 bg-white">
            <View className="px-5 pb-2" style={{ paddingTop: insets.top + 12 }}>
              <Pressable
                accessibilityLabel="Back"
                onPress={() => setSafetyStep("overview")}
                className="h-11 w-11 justify-center"
              >
                <ArrowLeft size={24} color="#132A1F" />
              </Pressable>
              <Text className="mt-2 font-poppins-bold text-3xl text-slate-900">
                Verify with Selfie
              </Text>
            </View>

            <View className="flex-1 px-5">
              <Text className="mt-4 font-poppins text-base leading-6 text-slate-600">
                Let&apos;s take a selfie! Knowing users&apos; identity helps
                keep all of us safe.
              </Text>

              <View className="mt-8 flex-row items-center justify-center gap-6">
                <View>
                  <View className="h-28 w-28 items-center justify-center rounded-full bg-rose-100">
                    <UserRound size={58} color="#E11D48" />
                  </View>
                  <View className="absolute right-0 top-0 h-8 w-8 items-center justify-center rounded-full bg-rose-600">
                    <X size={18} color="#fff" />
                  </View>
                </View>
                <View>
                  <View className="h-28 w-28 items-center justify-center rounded-full bg-green-100">
                    <UserRound size={58} color="#16A34A" />
                  </View>
                  <View className="absolute right-0 top-0 h-8 w-8 items-center justify-center rounded-full bg-green-600">
                    <Check size={18} color="#fff" />
                  </View>
                </View>
              </View>

              <Text className="mt-6 text-center font-poppins text-sm text-slate-500">
                Your face should not be covered in your selfie.
              </Text>
            </View>

            {/* Bottom panel */}
            <View
              className="gap-3 rounded-t-3xl border-t border-slate-100 bg-white px-5 pt-5"
              style={{ paddingBottom: insets.bottom + 16 }}
            >
              <Pressable
                onPress={() => setSafetyAgreed((a) => !a)}
                className="flex-row items-start gap-3"
              >
                <View
                  className={`mt-0.5 h-6 w-6 items-center justify-center rounded-md border ${
                    safetyAgreed
                      ? "border-[#16A34A] bg-[#16A34A]"
                      : "border-slate-300"
                  }`}
                >
                  {safetyAgreed && <Check size={16} color="#fff" />}
                </View>
                <Text className="flex-1 font-poppins text-sm leading-6 text-slate-700">
                  I agree to the use of my selfie for safety, compliance and
                  verification purposes.
                </Text>
              </Pressable>

              {safetyError && (
                <Text className="font-poppins-medium text-sm text-rose-600">
                  {safetyError}
                </Text>
              )}

              <Pressable
                disabled={!safetyAgreed || capturingSelfie}
                onPress={openSelfieCamera}
                className={`items-center rounded-full py-4 ${
                  safetyAgreed ? "bg-[#16A34A]" : "bg-slate-200"
                }`}
              >
                <Text
                  className={`font-poppins-bold text-base ${
                    safetyAgreed ? "text-white" : "text-slate-400"
                  }`}
                >
                  Start • 1 min
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setSafetyStep("overview")}
                className="items-center rounded-full bg-green-50 py-4"
              >
                <Text className="font-poppins-bold text-base text-green-900">
                  Verify With Card Instead
                </Text>
              </Pressable>
            </View>
          </View>
        ) : (
          /* ---------- Step 1: overview ---------- */
          <View className="flex-1 bg-white">
            <View
              className="flex-row items-center gap-3 px-5 pb-4"
              style={{ paddingTop: insets.top + 12 }}
            >
              <Pressable
                accessibilityLabel="Back"
                onPress={() => setSafetyVisible(false)}
                className="h-11 w-11 items-center justify-center rounded-full bg-slate-100"
              >
                <ArrowLeft size={22} color="#132A1F" />
              </Pressable>
              <Text className="font-poppins-semibold text-lg text-slate-900">
                Verify before you ride
              </Text>
            </View>

            <ScrollView
              className="flex-1"
              contentContainerClassName="px-5 pb-6"
              showsVerticalScrollIndicator={false}
            >
              <Text className="mt-3 font-poppins text-base text-slate-500">
                One last step and you&apos;re safe to go.
              </Text>

              <View className="mt-5 border-t border-slate-100">
                <Pressable
                  onPress={() => {
                    setSafetyError(null);
                    setSafetyStep("selfie");
                  }}
                  className="flex-row items-center gap-4 border-b border-slate-100 py-4"
                >
                  <UserRound size={30} color="#16A34A" />
                  <View className="flex-1">
                    <Text className="font-poppins-semibold text-base text-slate-900">
                      Verify with Selfie
                    </Text>
                    <Text className="font-poppins text-sm text-slate-500">
                      We&apos;ll never share this photo with drivers.
                    </Text>
                  </View>
                </Pressable>

                <Pressable
                  onPress={() =>
                    setSafetyError(
                      "Card verification is not available yet. Please use selfie verification.",
                    )
                  }
                  className="flex-row items-center gap-4 border-b border-slate-100 py-4"
                >
                  <CreditCard size={30} color="#16A34A" />
                  <View className="flex-1">
                    <Text className="font-poppins-semibold text-base text-slate-900">
                      Add Credit / Debit Card
                    </Text>
                    <Text className="font-poppins text-sm text-slate-500">
                      Go cashless for a hassle-free experience.
                    </Text>
                  </View>
                </Pressable>
              </View>

              {safetyError && (
                <Text className="mt-4 font-poppins-medium text-sm text-rose-600">
                  {safetyError}
                </Text>
              )}

              <Pressable
                onPress={() =>
                  setSafetyError(
                    "Safety verification helps confirm that the person booking is the account owner.",
                  )
                }
                className="mt-6"
              >
                <Text className="font-poppins-semibold text-sm text-[#0EA5E9]">
                  Why do I have to verify?
                </Text>
              </Pressable>
            </ScrollView>
          </View>
        )}
      </Modal>

      {/* Advance Booking intro (first time Later is opened) */}
      <Modal
        visible={introVisible}
        animationType="slide"
        onRequestClose={backFromIntro}
      >
        <View className="flex-1 bg-white">
          <View
            className="h-72 items-center justify-center bg-[#DDF3E4]"
            style={{ paddingTop: insets.top }}
          >
            <Pressable
              accessibilityLabel="Back"
              onPress={backFromIntro}
              className="absolute left-4 h-11 w-11 items-center justify-center rounded-full bg-white"
              style={{ top: insets.top + 12 }}
            >
              <ArrowLeft size={22} color="#132A1F" />
            </Pressable>
            <View className="h-28 w-28 items-center justify-center rounded-full bg-white">
              <CalendarClock size={52} color="#1E6F3D" />
            </View>
            <Text className="mt-3 text-3xl">🛺</Text>
          </View>

          <View className="flex-1 px-6 pt-8">
            <Text className="font-poppins text-base text-slate-500">
              Advance Booking
            </Text>
            <Text className="mt-1 font-poppins-bold text-3xl leading-10 text-slate-900">
              No last-minute uncertainty
            </Text>

            <View className="mt-8 gap-6">
              {INTRO_POINTS.map((p) => (
                <View key={p.title} className="flex-row items-start gap-4">
                  <View className="h-10 w-10 items-center justify-center rounded-full bg-green-50">
                    <p.Icon size={20} color="#1E6F3D" />
                  </View>
                  <View className="flex-1">
                    <Text className="font-poppins-semibold text-base text-slate-900">
                      {p.title}
                    </Text>
                    <Text className="mt-0.5 font-poppins text-sm text-slate-500">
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
            <Text className="text-center font-poppins text-xs text-slate-500">
              By booking, you agree to the Hatud Advance Booking terms.
            </Text>
            <Pressable
              onPress={startAdvanceBooking}
              className="items-center rounded-full bg-[#16A34A] py-4"
            >
              <Text className="font-poppins-bold text-base text-white">
                Get Started
              </Text>
            </Pressable>
          </View>
        </View>
      </Modal>

      {/* Choose date and time (bottom sheet) */}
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
          <View className="gap-4 rounded-t-3xl bg-white px-5 pb-8 pt-5">
            <View className="self-center h-1 w-10 rounded-full bg-slate-300" />
            <Text className="font-poppins-bold text-2xl text-slate-900">
              Choose date and time
            </Text>

            <View className="gap-3">
              {/* Date row */}
              <Pressable
                onPress={() =>
                  setOpenField((f) => (f === "date" ? null : "date"))
                }
                className={`flex-row items-center gap-3 rounded-full border px-5 py-4 ${
                  openField === "date" ? "border-[#1E6F3D]" : "border-slate-200"
                }`}
              >
                <Calendar size={22} color="#475569" />
                <Text className="flex-1 font-poppins-medium text-base text-slate-900">
                  {draftPickupAt !== null
                    ? fmtDate(draftPickupAt)
                    : draftActiveDay !== null
                      ? fmtDate(draftActiveDay)
                      : "Select date"}
                </Text>
                <ChevronDown size={18} color="#64748B" />
              </Pressable>
              {openField === "date" && (
                <Animated.View entering={FadeInDown.duration(150)}>
                  <ScrollView
                    style={{ maxHeight: 200 }}
                    className="rounded-2xl border border-slate-200"
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                  >
                    {dayOptions.map((d) => {
                      const on = d === draftActiveDay;
                      return (
                        <Pressable
                          key={d}
                          onPress={() => pickDraftDay(d)}
                          className={`flex-row items-center justify-between border-b border-slate-100 px-4 py-3.5 ${
                            on ? "bg-green-50" : ""
                          }`}
                        >
                          <Text
                            className={`text-base ${
                              on
                                ? "font-poppins-bold text-green-800"
                                : "font-poppins-medium text-slate-800"
                            }`}
                          >
                            {dayName(d, todayStart)}, {fmtDate(d)}
                          </Text>
                          {on && <Check size={18} color="#1E6F3D" />}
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
                className={`flex-row items-center gap-3 rounded-full border px-5 py-4 ${
                  openField === "time" ? "border-[#1E6F3D]" : "border-slate-200"
                }`}
              >
                <Clock size={22} color="#475569" />
                <Text className="flex-1 font-poppins-medium text-base text-slate-900">
                  {draftPickupAt !== null
                    ? fmtTime(draftPickupAt)
                    : "Select time"}
                </Text>
                <ChevronDown size={18} color="#64748B" />
              </Pressable>
              {openField === "time" && (
                <Animated.View entering={FadeInDown.duration(150)}>
                  <ScrollView
                    style={{ maxHeight: 200 }}
                    className="rounded-2xl border border-slate-200"
                    showsVerticalScrollIndicator={false}
                    nestedScrollEnabled
                  >
                    {draftSlots.map((t) => {
                      const on = t === draftPickupAt;
                      return (
                        <Pressable
                          key={t}
                          onPress={() => pickDraftTime(t)}
                          className={`flex-row items-center justify-between border-b border-slate-100 px-4 py-3.5 ${
                            on ? "bg-green-50" : ""
                          }`}
                        >
                          <Text
                            className={`text-base ${
                              on
                                ? "font-poppins-bold text-green-800"
                                : "font-poppins-medium text-slate-800"
                            }`}
                          >
                            {fmtTime(t)}
                          </Text>
                          {on && <Check size={18} color="#1E6F3D" />}
                        </Pressable>
                      );
                    })}
                  </ScrollView>
                </Animated.View>
              )}
            </View>

            <Text className="font-poppins text-xs text-slate-500">
              Pickup is at least 2 hours from now. Your fare is locked when you
              book.
            </Text>

            {draftError && (
              <Animated.Text
                entering={FadeIn.duration(200)}
                className="font-poppins text-sm text-rose-600"
              >
                {draftError}
              </Animated.Text>
            )}

            <PressableScale
              onPress={confirmSchedule}
              className={`items-center rounded-full py-4 ${
                draftPickupAt === null ? "bg-slate-300" : "bg-[#16A34A]"
              }`}
            >
              <Text
                className={`font-poppins-bold text-base ${
                  draftPickupAt === null ? "text-slate-600" : "text-white"
                }`}
              >
                Confirm time
              </Text>
            </PressableScale>
          </View>
        </View>
      </Modal>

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
          <View className="gap-4 rounded-t-3xl bg-white px-5 pb-8 pt-5">
            <View className="self-center h-1 w-10 rounded-full bg-slate-300" />
            <View>
              <Text className="font-poppins-semibold text-lg text-slate-900">
                Use this destination?
              </Text>
              <Text className="mt-1 font-poppins text-sm text-slate-500">
                Confirm this map pin, or choose another point.
              </Text>
            </View>
            <PressableScale
              onPress={confirmMapDestination}
              className="items-center rounded-xl bg-[#1E6F3D] py-3"
            >
              <Text className="font-poppins-semibold text-white">
                Confirm destination
              </Text>
            </PressableScale>
            <PressableScale
              onPress={chooseAnotherDestination}
              className="items-center rounded-xl border border-slate-200 py-3"
            >
              <Text className="font-poppins-semibold text-slate-700">
                Choose another
              </Text>
            </PressableScale>
          </View>
        </View>
      </Modal>
      <Modal
        visible={savePlaceVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setSavePlaceVisible(false)}
      >
        <View className="flex-1 justify-end bg-black/40">
          <Pressable
            accessibilityLabel="Close save place dialog"
            className="absolute inset-0"
            onPress={() => setSavePlaceVisible(false)}
          />
          <View className="gap-4 rounded-t-3xl bg-white px-5 pb-8 pt-5">
            <View className="self-center h-1 w-10 rounded-full bg-slate-300" />
            <View>
              <Text className="font-poppins-semibold text-lg text-slate-900">
                Save this destination
              </Text>
              <Text className="mt-1 font-poppins text-sm text-slate-500">
                Give this place a name so you can find it quickly next time.
              </Text>
            </View>
            <TextInput
              value={newPlaceName}
              onChangeText={setNewPlaceName}
              placeholder="Place name"
              placeholderTextColor="#94A3B8"
              maxLength={32}
              autoCapitalize="words"
              className="rounded-xl bg-slate-100 px-4 py-3 font-poppins text-slate-900"
            />
            <View className="flex-row flex-wrap gap-2">
              {["Home", "Work", "School", "Market", "Terminal"].map((name) => (
                <Pressable
                  key={name}
                  onPress={() => setNewPlaceName(name)}
                  className={`rounded-full border px-3 py-2 ${
                    newPlaceName === name
                      ? "border-green-600 bg-green-50"
                      : "border-slate-200 bg-white"
                  }`}
                >
                  <Text className="font-poppins-medium text-slate-700">
                    {name}
                  </Text>
                </Pressable>
              ))}
            </View>
            {savePlaceError && (
              <Animated.Text
                entering={FadeIn.duration(200)}
                className="font-poppins text-sm text-rose-600"
              >
                {savePlaceError}
              </Animated.Text>
            )}
            <PressableScale
              onPress={saveSelectedPlace}
              className="items-center rounded-xl bg-[#1E6F3D] py-3"
            >
              <Text className="font-poppins-semibold text-white">
                Save place
              </Text>
            </PressableScale>
          </View>
        </View>
      </Modal>
    </View>
  );
}
