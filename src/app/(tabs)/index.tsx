import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import {
  Image,
  ImageSourcePropType,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";

import { useState } from "react";
const CATEGORIES = [
  "All",
  "Meat & seafood",
  "Rice & pantry",
  "Snacks",
  "Drinks",
  "Household",
  "FastFood",
];

const SpotsCategories = [
  "All Spots",
  "Sea Foods",
  "Cafés",
  "Restobar",
  "Dimsum",
];

type MenuItem = { id: string; name: string; desc: string; price: number };
type Spot = {
  id: string;
  name: string;
  category: string;
  cuisine: string;
  addr: string;
  rating: number;
  fee: number;
  eta: string;
  best: string;
  menu: MenuItem[];
};
const SPOTS: Spot[] = [
  {
    id: "jj",
    name: "JJ Seafoods & Restaurant",
    category: "Sea Foods",
    cuisine: "Filipino & Seafood",
    addr: "Gaisano Mall Bldg",
    rating: 4.8,
    fee: 35,
    eta: "15-22 mins",
    best: "Buttered Garlic Shrimp & Sinigang na Baboy",
    menu: [
      {
        id: "jj1",
        name: "Buttered Garlic Shrimp",
        desc: "Fresh Antique catch tossed in golden roasted garlic butter",
        price: 245,
      },
      {
        id: "jj2",
        name: "Sinigang na Baboy",
        desc: "Savory tamarind pork broth with native kangkong & gabi",
        price: 220,
      },
      {
        id: "jj3",
        name: "Inihaw na Pusit",
        desc: "Charcoal-grilled stuffed squid with tomato-onion salsa",
        price: 260,
      },
    ],
  },
  {
    id: "kapehan",
    name: "Kapehan sa Poblacion",
    category: "Cafés",
    cuisine: "Specialty Coffee & Bakes",
    addr: "Cerdeña St., Poblacion",
    rating: 4.7,
    fee: 25,
    eta: "10-15 mins",
    best: "Spanish Latte & Ensaymada",
    menu: [
      {
        id: "kp1",
        name: "Spanish Latte",
        desc: "Double shot espresso with sweet condensed milk",
        price: 120,
      },
      {
        id: "kp2",
        name: "Ensaymada",
        desc: "Soft buttery bread with cheese and sugar",
        price: 65,
      },
    ],
  },
];

function Stepper({
  value,
  onChange,
}: {
  value: number;
  onChange: (n: number) => void;
}) {
  if (value === 0) {
    return (
      <Pressable
        onPress={() => onChange(1)}
        className="h-10 w-10 items-center justify-center rounded-full bg-[#0B875B] active:opacity-80"
      >
        <Ionicons name="add" size={20} color="#fff" />
      </Pressable>
    );
  }
  return (
    <View className="h-10 flex-row items-center gap-2 rounded-full bg-[#0F2A1E] px-1.5">
      <Pressable
        onPress={() => onChange(value - 1)}
        className="h-7 w-7 items-center justify-center rounded-full bg-white/20"
      >
        <Ionicons name="remove" size={16} color="#fff" />
      </Pressable>
      <Text className="w-4 text-center font-poppins-bold text-sm text-white">
        {value}
      </Text>
      <Pressable
        onPress={() => onChange(value + 1)}
        className="h-7 w-7 items-center justify-center rounded-full bg-[#10B981]"
      >
        <Ionicons name="add" size={16} color="#0F2A1E" />
      </Pressable>
    </View>
  );
}

const QUICK = [
  { label: "Combo-Route Bundle", icon: "flash", color: "#F97316" },
  { label: "Tricycle to Gaisano", icon: "car-outline", color: "#0B875B" },
  { label: "50% Off", icon: "flame", color: "#EF4444" },
] as const;

const SERVICES = [
  {
    title: "Hatud Ride",
    sub: "Tricycle • Jeep • Van",
    tag: "FROM ₱15",
    icon: "car-outline",
    color: "#0B875B",
    bg: "bg-emerald-50",
    href: "/hatud",
  },
  {
    title: "Pabakal Market",
    sub: "Tinda & Sari-Sari",
    tag: "LIVE SCALE",
    icon: "basket-outline",
    color: "#B45309",
    bg: "bg-amber-50",
    href: "/pabakal",
  },
  {
    title: "Food & Cafés",
    sub: "Local San Jose Dining",
    tag: "OPEN NOW",
    icon: "restaurant-outline",
    color: "#EA580C",
    bg: "bg-orange-50",
    href: "/",
  },
  {
    title: "Custom Errand",
    sub: "Padala / Pasabuy",
    tag: "ANY STALL",
    icon: "cube-outline",
    color: "#2563EB",
    bg: "bg-blue-50",
    href: "/pabakal",
  },
] as const;

type Deal = {
  id: string;
  store: string;
  name: string;
  price: number;
  oldPrice: number;
  image?: ImageSourcePropType;
};

const DEALS: Deal[] = [
  {
    id: "1",
    store: "Kit sari sari store",
    name: "Itlog with Egg",
    price: 100,
    oldPrice: 120,
    image: require("@/assets/images/itlogwithegg.jpg"),
  },
  {
    id: "2",
    store: "Antoks",
    name: "Chicken butt",
    price: 185,
    oldPrice: 230,
    image: require("@/assets/images/chickenbutt.jpg"),
  },
  {
    id: "3",
    store: "McDollibee",
    name: "adobong aso",
    price: 60,
    oldPrice: 100,
  },
];

const getDiscount = (price: number, oldPrice: number) =>
  Math.round(((oldPrice - price) / oldPrice) * 100);

export default function Home() {
  const [slide, setSlide] = useState(0);

  const [refreshing, setRefreshing] = useState(false);
  const tabPadding = useTabBarPadding();

  const [qty, setQty] = useState<Record<string, number>>({});
  const [spot, setSpot] = useState("All Spots");
  const [menuSpot, setMenuSpot] = useState<Spot | null>(null);

  const setItemQty = (id: string, n: number) =>
    setQty((q) => ({ ...q, [id]: Math.max(0, n) }));

  const prices: Record<string, number> = {
    ...Object.fromEntries(DEALS.map((d) => [d.id, d.price])),
    ...Object.fromEntries(
      SPOTS.flatMap((s) => s.menu.map((m) => [m.id, m.price])),
    ),
  };
  const itemCount = Object.values(qty).reduce((a, b) => a + b, 0);
  const total = Object.entries(qty).reduce(
    (a, [id, n]) => a + (prices[id] ?? 0) * n,
    0,
  );
  const visibleSpots = SPOTS.filter(
    (s) => spot === "All Spots" || s.category === spot,
  );

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await new Promise((r) => setTimeout(r, 1000));
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <View className="flex-1 bg-slate-50">
      <ScrollView
        className="flex-1 bg-slate-50"
        contentContainerClassName="p-4"
        contentContainerStyle={{
          paddingBottom: tabPadding + (itemCount > 0 ? 72 : 0),
        }}
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        overScrollMode="never"

        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#1E6F3D"]}
            progressBackgroundColor="#fff"
            tintColor="#1E6F3D"
          />
        }
      >
        {/* search */}
        <Pressable className="mt-2 flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-4 active:opacity-80">
          <Ionicons name="search-outline" size={20} color="#94A3B8" />
          <Text
            className="flex-1 text-sm font-poppins-medium text-slate-400"
            numberOfLines={1}
          >
            Search ulam, market items, or Hatud destination
          </Text>
        </Pressable>

        {/* quick chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-4 grow-0 mt-3"
          contentContainerClassName="px-4 gap-2"
        >
          {QUICK.map((q) => (
            <Pressable
              key={q.label}
              className="flex-row items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3 py-2 active:opacity-80"
            >
              <Ionicons name={q.icon} size={14} color={q.color} />
              <Text className="text-xs font-poppins-semibold text-slate-800">
                {q.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* service grid */}
        <View className="mt-4 mb-4 flex-row flex-wrap justify-between gap-y-3">
          {SERVICES.map((s) => (
            <Pressable
              key={s.title}
              onPress={() => router.push(s.href as any)}
              className="w-[48.5%] rounded-3xl bg-white p-3 shadow-sm shadow-black/10 active:opacity-90"
              style={{ elevation: 2 }}
            >
              <View className="flex-row items-start justify-between">
                <View
                  className={`h-11 w-11 items-center justify-center rounded-xl ${s.bg}`}
                >
                  <Ionicons name={s.icon} size={22} color={s.color} />
                </View>
                <Text className="overflow-hidden rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-poppins-bold text-emerald-800">
                  {s.tag}
                </Text>
              </View>
              <Text
                className="mt-3 text-base font-poppins-bold text-slate-900"
                numberOfLines={1}
              >
                {s.title}
              </Text>
              <Text
                className="text-xs font-poppins text-slate-500"
                numberOfLines={1}
              >
                {s.sub}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* hero card */}
        <View className="rounded-2xl overflow-hidden bg-[#132A1F]">
          <Image
            source={require("@/assets/images/itlogwithegg.jpg")}
            resizeMode="cover"
            className="absolute inset-0 h-full w-full"
          />
          <LinearGradient
            colors={["#132A1F", "rgba(19,42,31,0.85)", "rgba(19,42,31,0.15)"]}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ padding: 16, gap: 12, alignItems: "flex-start" }}
          >
            <View className="w-2/3 gap-2">
              <Text className="text-2xl font-poppins-bold text-slate-100 ">
                Up to 50% off on selected items!
              </Text>
              <Text className="text-sm font-poppins text-slate-300">
                Don't miss out on our exclusive deals and discounts. Shop now
                and save big!
              </Text>
            </View>
            <View className="w-full flex-row items-center justify-between mt-5">
              <Pressable className="rounded-xl bg-[#1E6F3D] px-4 py-2 active:opacity-80">
                <Text className="text-lg font-poppins text-slate-100 font-bold">
                  Shop Now
                </Text>
              </Pressable>

              {/*the 3 dots */}
              <View className="flex-row items-center gap-1.5 mx-5">
                {[0, 1, 2].map((i) => (
                  <Pressable
                    key={i}
                    onPress={() => setSlide(i)}
                    hitSlop={8}
                    className={`h-2 rounded-full ${
                      slide === i ? "w-6 bg-[#8CE052]" : "w-2 bg-white/40"
                    }`}
                  />
                ))}
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* category header */}
        <View className="flex flex-row items-center justify-between mt-5">
          <Text className="font-poppins-bold text-xl">Categories</Text>
          <Pressable className="bg-[#EAF5EE] rounded-xl">
            <Text className="my-1 mx-3 text-sm font-poppins-medium text-green-950">
              See all
            </Text>
          </Pressable>
        </View>

        {/* category list (horizontal scroll) */}
        <View className="mt-3">
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-4 grow-0"
            contentContainerClassName="px-4 gap-3"
          >
            {CATEGORIES.map((name) => (
              <Pressable
                key={name}
                className="rounded-xl bg-white border border-slate-200 px-3 py-2 active:opacity-80"
              >
                <Text className="text-sm font-poppins-bold text-slate-800">
                  {name}
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        </View>

        {/* flash deals */}
        <View className="mt-5">
          <View className="flex flex-row gap-2 items-center">
            <Text className="font-poppins-bold text-lg">
              San Jose Flash Deals
            </Text>
            <View className="bg-[#c8ead4] rounded-xl">
              <Text className="font-poppins-semibold text-xs py-1 px-2 text-[#1E6F3D]">
                UP TO 50% OFF
              </Text>
            </View>
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-4 grow-0 mt-3"
            contentContainerClassName="px-4 gap-3"
          >
            {DEALS.map((deal) => (
              <View
                key={deal.id}
                className="w-64 bg-white border border-slate-300 rounded-2xl py-2 px-3"
              >
                <View>
                  {deal.image ? (
                    <Image
                      source={deal.image}
                      resizeMode="cover"
                      className="h-32 w-full bg-slate-200 rounded-xl"
                    />
                  ) : (
                    <View className="h-32 w-full bg-slate-200 rounded-xl items-center justify-center">
                      <Text className="text-xs font-poppins text-slate-400">
                        No image
                      </Text>
                    </View>
                  )}
                  <View className="absolute left-3 top-2 ">
                    <View className="flex flex-row justify-between items-center w-full  ">
                      <Text className="bg-[#1E6F3D] text-slate-100 font-poppins-semibold text-xs py-1 px-3 rounded-lg ">
                        -{getDiscount(deal.price, deal.oldPrice)}%
                      </Text>
                    </View>
                  </View>
                </View>

                <View className="px-4 py-3">
                  <Text
                    className="text-xs  text-slate-900 font-poppins-semibold "
                    numberOfLines={1}
                  >
                    {deal.store}
                  </Text>
                  <Text
                    className="mt-1 font-poppins-semibold text-base"
                    numberOfLines={1}
                  >
                    {deal.name}
                  </Text>

                  <View className="mt-3 flex flex-row items-center justify-between">
                    <View className="flex flex-row items-end gap-2">
                      <Text className="font-poppins-bold text-base text-[#1E6F3D]">
                        ₱{deal.price}
                      </Text>
                      <Text className="text-xs font-poppins text-slate-400 line-through">
                        ₱{deal.oldPrice}
                      </Text>
                    </View>
                    <Pressable className="bg-[#1E6F3D] h-9 w-9 items-center justify-center rounded-xl active:opacity-80">
                      <Text className="font-poppins-bold text-slate-100">
                        +
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            ))}
          </ScrollView>
        </View>

        {/* popular */}
        <View className="mt-8">
          <View className="flex items-start justify-center w-3/4 gap-1">
            <Text className="font-poppins-bold text-xl">Popular Near You</Text>
            <Text className="font-poppins-medium text-sm text-slate-600">
              Authentic restaurants & cafés across San Jose de Buenavista
            </Text>
          </View>

          {/* spots categories */}
          <View className="mt-3">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="-mx-4 grow-0"
              contentContainerClassName="px-4 gap-3"
            >
              {SpotsCategories.map((name) => (
                <Pressable
                  key={name}
                  className="rounded-xl bg-white border border-slate-200 px-3 py-2 active:opacity-80"
                >
                  <Text className="text-sm font-poppins-bold text-slate-800">
                    {name}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>

          {/* Restaurant card */}
          {/* Outer view = shadow (no overflow-hidden, or iOS clips the shadow) */}
          <View
            className="mt-4 rounded-3xl bg-white shadow-lg shadow-black/20"
            style={{ elevation: 4 }}
          >
            {/* Inner view = clips children to the rounded corners */}
            <View className="overflow-hidden rounded-3xl">
              {/* Header */}
              <LinearGradient
                colors={["#0F2A1E", "#1F5B43"]}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  gap: 12,
                  paddingHorizontal: 16,
                  paddingVertical: 16,
                }}
              >
                <Image
                  source={require("@/assets/images/hatud.jpg")}
                  resizeMode="cover"
                  className="h-14 w-14 rounded-xl border border-white/10"
                />

                <View className="flex-1">
                  <View className="flex-row items-center gap-2">
                    <Text className="overflow-hidden rounded-full bg-[#B7F34A] px-2 py-0.5 font-poppins-semibold text-[9px] text-[#132A1F]">
                      OPEN NOW
                    </Text>
                    <Text className="overflow-hidden rounded-full bg-white/15 px-2 py-0.5 font-poppins-medium text-[9px] text-slate-100">
                      Filipino & Seafood
                    </Text>
                  </View>

                  <Text
                    className="mt-1 font-poppins-bold text-lg text-white"
                    numberOfLines={1}
                  >
                    JJ Seafoods & Restaurant
                  </Text>
                  <Text
                    className="font-poppins-medium text-xs text-slate-300"
                    numberOfLines={1}
                  >
                    📍 Gaisano Mall Bldg
                  </Text>
                </View>

                <Pressable className="h-10 w-10 items-center justify-center self-start rounded-full border border-white/20 bg-white/10 active:opacity-80">
                  <Ionicons name="heart-outline" size={16} color="#ffffff" />
                </Pressable>
              </LinearGradient>

              {/* Body */}
              <View className="gap-3 bg-white px-4 py-4">
                {/* Rating + delivery info */}
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1">
                    <Ionicons name="star" size={12} color="#B45309" />
                    <Text className="font-poppins-semibold text-xs text-amber-800">
                      4.8
                    </Text>
                  </View>

                  <Text className="font-poppins-semibold text-xs text-teal-800">
                    ₱35 fee <Text className="text-slate-400">•</Text>{" "}
                    <Text className="font-poppins-medium">15-22 mins</Text>
                  </Text>
                </View>

                {/* Best seller */}
                <View className="flex-row items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-3">
                  <View className="flex-1">
                    <Text className="font-poppins-bold text-[10px] tracking-wider text-teal-700">
                      BEST-SELLER
                    </Text>
                    <Text className="font-poppins-bold text-sm leading-5 text-[#132A1F]">
                      Buttered Garlic Shrimp & Sinigang na Baboy
                    </Text>
                  </View>

                  <Pressable className="rounded-full border border-slate-300 bg-white px-4 py-2.5 active:opacity-80">
                    <Text className="font-poppins-semibold text-xs text-[#132A1F]">
                      View Menu
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
