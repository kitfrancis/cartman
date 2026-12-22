import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import {
  Image,
  ImageSourcePropType,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  Text,
  View,
} from "react-native";
import { api } from "../../../convex/_generated/api";

import { useState } from "react";

\\temporary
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
  image?: ImageSourcePropType;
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
    image: require("@/assets/images/hatud.jpg"),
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
    image: require("@/assets/images/hatud.jpg"),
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
    id: "hatud-ride",
    title: "Hatud Ride",
    sub: "Tricycle • Jeep • Van",
    tag: "FROM ₱15",
    icon: "car-outline",
    color: "#0B875B",
    bg: "bg-emerald-50",
    href: "/hatud",
  },
  {
    id: "pabakal",
    title: "Pabakal Market",
    sub: "Tinda & Sari-Sari",
    tag: "LIVE SCALE",
    icon: "basket-outline",
    color: "#B45309",
    bg: "bg-amber-50",
    href: "/pabakal",
  },
  {
    id: "food",
    title: "Food & Cafés",
    sub: "Local San Jose Dining",
    tag: "OPEN NOW",
    icon: "restaurant-outline",
    color: "#EA580C",
    bg: "bg-orange-50",
    href: "/",
  },
  {
    id: "hatud-later",
    title: "Hatud Later",
    sub: "Schedule a ride ahead",
    tag: "BOOK 2H+",
    icon: "calendar-outline",
    color: "#2563EB",
    bg: "bg-blue-50",
    href: "/hatud?mode=later",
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

  const dealProducts = useQuery(api.product.deals);
  const deals: Deal[] = (dealProducts ?? []).map((p) => {
    const d = p.discountPercent ?? 0;
    return {
      id: p._id,
      store: "Pabakal",
      name: p.name,
      price: Math.round(p.price * (1 - d / 100)),
      oldPrice: p.price,
      image: p.imageUrl ? { uri: p.imageUrl } : undefined,
    };
  });

  const prices: Record<string, number> = {
    ...Object.fromEntries(deals.map((d) => [d.id, d.price])),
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
              key={s.id}
              onPress={() => router.push(s.href as any)}
              className="w-[48.5%] rounded-3xl bg-white p-3 shadow-sm shadow-black/10 active:opacity-90"
              style={{ elevation: 2 }}
            >
              <View className=" flex justify-center w-full items-center">
                <View className="flex-row items-start justify-between">
                  <View
                    className={`h-11 w-11 items-center justify-center rounded-xl ${s.bg}`}
                  >
                    <Ionicons name={s.icon} size={22} color={s.color} />
                  </View>
                  {/* <Text className="overflow-hidden rounded-full bg-emerald-100 px-2 py-1 text-[9px] font-poppins-bold text-emerald-800">
                  {s.tag}
                </Text> */}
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
              </View>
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
        {deals.length > 0 && (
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
              {deals.map((deal) => (
                <View
                  key={deal.id}
                  className="w-64 rounded-3xl border border-slate-200 bg-white p-3 shadow-sm shadow-black/10"
                >
                  <View>
                    {deal.image ? (
                      <Image
                        source={deal.image}
                        resizeMode="cover"
                        className="h-32 w-full rounded-2xl bg-amber-50"
                      />
                    ) : (
                      <View className="h-32 w-full items-center justify-center rounded-2xl bg-amber-50">
                        <Text className="text-xs font-poppins text-slate-400">
                          No image
                        </Text>
                      </View>
                    )}
                    <Text className="absolute left-2 top-2 overflow-hidden rounded-lg bg-[#0F2A1E] px-2.5 py-1 text-xs font-poppins-semibold text-white">
                      -{getDiscount(deal.price, deal.oldPrice)}%
                    </Text>
                  </View>

                  <Text
                    className="mt-3 text-xs font-poppins-semibold text-[#0B875B]"
                    numberOfLines={1}
                  >
                    {deal.store}
                  </Text>
                  <Text
                    className="mt-1 font-poppins-bold text-base text-slate-900"
                    numberOfLines={2}
                  >
                    {deal.name}
                  </Text>

                  <View className="mt-3 flex-row items-end justify-between border-t border-slate-100 pt-3">
                    <View>
                      <Text className="font-poppins-bold text-xl text-slate-900">
                        ₱{deal.price}
                      </Text>
                      <Text className="text-xs font-poppins text-slate-400 line-through">
                        ₱{deal.oldPrice}
                      </Text>
                    </View>
                    <Stepper
                      value={qty[deal.id] ?? 0}
                      onChange={(n) => setItemQty(deal.id, n)}
                    />
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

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
              {SpotsCategories.map((name) => {
                const on = spot === name;
                return (
                  <Pressable
                    key={name}
                    onPress={() => setSpot(name)}
                    className={`rounded-full border px-4 py-2.5 active:opacity-80 ${
                      on
                        ? "border-[#0B875B] bg-[#0B875B]"
                        : "border-slate-200 bg-white"
                    }`}
                  >
                    <Text
                      className={`text-sm font-poppins-bold ${on ? "text-white" : "text-slate-800"}`}
                    >
                      {name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Restaurant card */}
          {visibleSpots.map((s) => (
            <View
              key={s.id}
              className="mt-4 rounded-3xl bg-white shadow-lg shadow-black/20"
              style={{ elevation: 4 }}
            >
              <View className="overflow-hidden rounded-3xl">
                <LinearGradient
                  colors={["#0F2A1E", "#10B981"]}
                  start={{ x: 0, y: 0.5 }}
                  end={{ x: 1, y: 0.5 }}
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: 12,
                    padding: 16,
                  }}
                >
                  <View className="flex-1 gap-1.5">
                    <View className="flex-row items-center gap-2">
                      <Text className="overflow-hidden rounded-full bg-[#10B981] px-2 py-0.5 font-poppins-semibold text-[9px] text-[#0F2A1E]">
                        OPEN NOW
                      </Text>
                      <Text
                        numberOfLines={1}
                        className="flex-shrink overflow-hidden rounded-full bg-white/15 px-2 py-0.5 font-poppins-medium text-[9px] text-slate-100"
                      >
                        {s.cuisine}
                      </Text>
                      <View className="flex-1" />
                      <View className="h-10 w-10 items-center justify-center rounded-full bg-white/15">
                        <Ionicons name="heart-outline" size={18} color="#fff" />
                      </View>
                    </View>

                    <View className="flex flex-row gap-3">
                      {s.image && (
                        <Image
                          source={s.image}
                          resizeMode="cover"
                          className="h-14 w-14 rounded-xl border border-white/10"
                        />
                      )}
                      <View className="flex flex-col">
                        <Text
                          className="font-poppins-bold text-lg text-white"
                          numberOfLines={1}
                        >
                          {s.name}
                        </Text>
                        <Text
                          className="font-poppins-medium text-xs text-slate-200"
                          numberOfLines={1}
                        >
                          📍 {s.addr}
                        </Text>
                      </View>
                    </View>
                  </View>
                </LinearGradient>

                <View className="gap-3 bg-white px-4 py-4">
                  <View className="flex-row items-center justify-between">
                    <View className="flex-row items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1">
                      <Ionicons name="star" size={12} color="#B45309" />
                      <Text className="font-poppins-semibold text-xs text-amber-800">
                        {s.rating}
                      </Text>
                    </View>
                    <Text className="font-poppins-semibold text-xs text-[#0B875B]">
                      ₱{s.fee} fee{" "}
                      <Text className="text-slate-400">• {s.eta}</Text>
                    </Text>
                  </View>

                  <View className="flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-3 py-3">
                    <View className="flex-1">
                      <Text className="font-poppins-bold text-[10px] tracking-wider text-[#0B875B]">
                        BEST-SELLER
                      </Text>
                      <Text className="font-poppins-bold text-sm leading-5 text-[#0F2A1E]">
                        {s.best}
                      </Text>
                    </View>
                    <Pressable
                      onPress={() => setMenuSpot(s)}
                      className="rounded-full bg-[#0F2A1E] px-4 py-2.5 active:opacity-80"
                    >
                      <Text className="font-poppins-semibold text-xs text-white">
                        View Menu
                      </Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          ))}

          <Modal
            visible={!!menuSpot}
            transparent
            animationType="slide"
            onRequestClose={() => setMenuSpot(null)}
          >
            <View className="flex-1 justify-end bg-black/40">
              <Pressable
                className="absolute inset-0"
                onPress={() => setMenuSpot(null)}
              />
              {menuSpot && (
                <View className="max-h-[85%] rounded-t-3xl bg-white px-5 pb-8 pt-3">
                  <View className="mb-4 h-1 w-10 self-center rounded-full bg-slate-200" />

                  <LinearGradient
                    colors={["#0F2A1E", "#10B981"]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={{ borderRadius: 20, padding: 16, gap: 6 }}
                  >
                    <View className="flex-row items-center gap-2">
                      <Text className="overflow-hidden rounded-full bg-[#10B981] px-2.5 py-1 text-[10px] font-poppins-bold text-[#0F2A1E]">
                        OPEN NOW
                      </Text>
                      <Text className="text-xs font-poppins-medium text-slate-100">
                        {menuSpot.cuisine}
                      </Text>
                    </View>
                    <Text className="font-poppins-bold text-xl text-white">
                      {menuSpot.name}
                    </Text>
                    <Text className="text-xs font-poppins text-slate-200">
                      ★ {menuSpot.rating} • {menuSpot.addr} • ₱{menuSpot.fee}{" "}
                      fee
                    </Text>
                  </LinearGradient>

                  <View className="mb-2 mt-4 flex-row items-center justify-between">
                    <Text className="text-[11px] font-poppins-bold tracking-wide text-slate-500">
                      MENU • COMBO-ROUTE ELIGIBLE
                    </Text>
                    <Text className="text-[11px] font-poppins-bold text-[#0B875B]">
                      Save ₱20 w/ Pabakal
                    </Text>
                  </View>

                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerClassName="gap-3 pb-4"
                  >
                    {menuSpot.menu.map((m) => {
                      const n = qty[m.id] ?? 0;
                      return (
                        <View
                          key={m.id}
                          className="flex-row items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4"
                        >
                          <View className="flex-1">
                            <Text className="font-poppins-bold text-base text-slate-900">
                              {m.name}
                            </Text>
                            <Text className="mt-0.5 text-xs font-poppins text-slate-500">
                              {m.desc}
                            </Text>
                            <Text className="mt-1 font-poppins-bold text-sm text-[#0B875B]">
                              ₱{m.price}
                            </Text>
                          </View>
                          {n === 0 ? (
                            <Pressable
                              onPress={() => setItemQty(m.id, 1)}
                              className="rounded-full bg-[#0B875B] px-5 py-2.5 active:opacity-80"
                            >
                              <Text className="font-poppins-bold text-sm text-white">
                                + Add
                              </Text>
                            </Pressable>
                          ) : (
                            <Stepper
                              value={n}
                              onChange={(v) => setItemQty(m.id, v)}
                            />
                          )}
                        </View>
                      );
                    })}
                  </ScrollView>

                  <Pressable
                    onPress={() => setMenuSpot(null)}
                    className="items-center rounded-full bg-[#0F2A1E] py-4 active:opacity-80"
                  >
                    <Text className="font-poppins-bold text-white">
                      Done Browsing Menu
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </Modal>
        </View>
      </ScrollView>
      {itemCount > 0 && (
        <View
          className="absolute left-4 right-4 flex-row items-center gap-3 rounded-2xl bg-[#0F2A1E] px-3 py-3"
          style={{ bottom: tabPadding }}
        >
          <View className="h-10 w-10 items-center justify-center rounded-xl bg-[#0B875B]">
            <Ionicons name="bag-handle-outline" size={20} color="#fff" />
          </View>
          <View className="flex-1">
            <Text
              className="font-poppins-bold text-sm text-white"
              numberOfLines={1}
            >
              Combo-Route • {itemCount} {itemCount === 1 ? "item" : "items"} • ₱
              {total}
            </Text>
            <Text
              className="font-poppins-medium text-[11px] text-emerald-400"
              numberOfLines={1}
            >
              ₱20 Combo-Route delivery discount
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/order")}
            className="rounded-xl bg-[#0B875B] px-4 py-2.5 active:opacity-80"
          >
            <Text className="font-poppins-bold text-xs text-white">
              Checkout →
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
