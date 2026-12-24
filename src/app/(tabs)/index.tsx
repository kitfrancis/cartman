import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { Ionicons } from "@expo/vector-icons";
import { useQuery } from "convex/react";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useState } from "react";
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
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../../convex/_generated/api";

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
        className="h-9 w-9 items-center justify-center rounded-full bg-[#16A34A] active:opacity-80"
      >
        <Ionicons name="add" size={18} color="#FFFFFF" />
      </Pressable>
    );
  }
  return (
    <View className="flex-row items-center rounded-full bg-[#F2F2F7] p-[3px]">
      <Pressable
        onPress={() => onChange(value - 1)}
        className="h-7 w-7 items-center justify-center rounded-full bg-white active:opacity-60"
      >
        <Ionicons name="remove" size={14} color="#1C1C1E" />
      </Pressable>
      <Text
        className="min-w-[24px] text-center font-poppins-semibold text-[13px] text-[#1C1C1E]"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {value}
      </Text>
      <Pressable
        onPress={() => onChange(value + 1)}
        className="h-7 w-7 items-center justify-center rounded-full bg-[#16A34A] active:opacity-70"
      >
        <Ionicons name="add" size={14} color="#FFFFFF" />
      </Pressable>
    </View>
  );
}

const QUICK = [
  { label: "Combo-Route Bundle", icon: "flash", color: "#FF9500" },
  { label: "Tricycle to Gaisano", icon: "car-outline", color: "#16A34A" },
  { label: "50% Off", icon: "flame", color: "#FF3B30" },
] as const;

const SERVICES = [
  {
    id: "hatud-ride",
    title: "Hatud Ride",
    sub: "Tricycle • Jeep • Van",
    tag: "FROM ₱15",
    icon: "car-outline",
    color: "#16A34A",
    bg: "bg-[#16A34A]/10",
    href: "/hatud",
  },
  {
    id: "pabakal",
    title: "Pabakal Market",
    sub: "Tinda & Sari-Sari",
    tag: "LIVE SCALE",
    icon: "basket-outline",
    color: "#C26A00",
    bg: "bg-[#FF9500]/12",
    href: "/pabakal",
  },
  {
    id: "food",
    title: "Food & Cafés",
    sub: "Local San Jose Dining",
    tag: "OPEN NOW",
    icon: "restaurant-outline",
    color: "#FF3B30",
    bg: "bg-[#FF3B30]/10",
    href: "/",
  },
  {
    id: "hatud-later",
    title: "Hatud Later",
    sub: "Schedule a ride ahead",
    tag: "BOOK 2H+",
    icon: "calendar-outline",
    color: "#007AFF",
    bg: "bg-[#007AFF]/10",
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

const getDiscount = (price: number, oldPrice: number) =>
  Math.round(((oldPrice - price) / oldPrice) * 100);

export default function Home() {
  const [slide, setSlide] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const tabPadding = useTabBarPadding();
  const insets = useSafeAreaInsets();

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
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />

      <ScrollView
        className="flex-1 bg-[#F2F2F7]"
        contentContainerClassName="px-4 pt-3"
        contentContainerStyle={{
          paddingBottom: tabPadding + (itemCount > 0 ? 78 : 16),
        }}
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        overScrollMode="never"
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#16A34A"]}
            progressBackgroundColor="#fff"
            tintColor="#16A34A"
          />
        }
      >
        {/* Native iOS Search Bar */}
        <Pressable className="flex-row items-center gap-2 rounded-[10px] bg-[#767680]/[0.12] px-3 py-2.5 active:opacity-80">
          <Ionicons name="search" size={16} color="#8E8E93" />
          <Text
            className="flex-1 font-poppins text-[14px] text-[#8E8E93]"
            numberOfLines={1}
          >
            Search ulam, market items, or Hatud destination
          </Text>
        </Pressable>

        {/* Quick Chips */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-4 mt-3 grow-0"
          contentContainerClassName="px-4 gap-2"
        >
          {QUICK.map((q) => (
            <Pressable
              key={q.label}
              className="flex-row items-center gap-1.5 rounded-full bg-white px-3.5 py-2 active:opacity-75"
            >
              <Ionicons name={q.icon} size={14} color={q.color} />
              <Text className="font-poppins-semibold text-[12px] text-[#1C1C1E]">
                {q.label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* 2x2 Service Grid */}
        <View className="mt-4 flex-row flex-wrap justify-between gap-y-3">
          {SERVICES.map((s) => (
            <Pressable
              key={s.id}
              onPress={() => router.push(s.href as any)}
              className="w-[48.5%] items-center rounded-[20px] bg-white px-3 py-4 active:opacity-85"
            >
              <View
                className={`h-11 w-11 items-center justify-center rounded-[14px] ${s.bg}`}
              >
                <Ionicons name={s.icon} size={22} color={s.color} />
              </View>
              <Text
                className="mt-2.5 font-poppins-semibold text-[15px] text-[#1C1C1E]"
                numberOfLines={1}
              >
                {s.title}
              </Text>
              <Text
                className="font-poppins text-[12px] text-[#8E8E93]"
                numberOfLines={1}
              >
                {s.sub}
              </Text>
            </Pressable>
          ))}
        </View>

        {/* Hero Banner */}
        <View className="mt-4 overflow-hidden rounded-[22px] bg-[#132A1F]">
          <Image
            source={require("@/assets/images/itlogwithegg.jpg")}
            resizeMode="cover"
            className="absolute inset-0 h-full w-full"
          />
          <LinearGradient
            colors={["#132A1F", "rgba(19,42,31,0.88)", "rgba(19,42,31,0.18)"]}
            locations={[0, 0.58, 1]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ padding: 18, gap: 10, alignItems: "flex-start" }}
          >
            <View className="w-3/4 gap-1.5">
              <Text className="font-poppins-bold text-[20px] leading-6 text-white">
                Up to 50% off on selected items
              </Text>
              <Text className="font-poppins text-[13px] leading-5 text-white/75">
                Shop exclusive local deals and save big on your next order.
              </Text>
            </View>
            <View className="mt-2 w-full flex-row items-center justify-between">
              <Pressable className="rounded-[12px] bg-[#16A34A] px-4 py-2.5 active:opacity-85">
                <Text className="font-poppins-semibold text-[14px] text-white">
                  Shop Now
                </Text>
              </Pressable>

              <View className="flex-row items-center gap-1.5 pr-1">
                {[0, 1, 2].map((i) => (
                  <Pressable
                    key={i}
                    onPress={() => setSlide(i)}
                    hitSlop={8}
                    className={`h-1.5 rounded-full ${
                      slide === i ? "w-5 bg-white" : "w-1.5 bg-white/40"
                    }`}
                  />
                ))}
              </View>
            </View>
          </LinearGradient>
        </View>

        {/* Categories */}
        <View className="mt-6 flex-row items-center justify-between">
          <Text className="font-poppins-bold text-[19px] text-[#1C1C1E]">
            Categories
          </Text>
          <Pressable className="active:opacity-70">
            <Text className="font-poppins-semibold text-[13px] text-[#16A34A]">
              See All
            </Text>
          </Pressable>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="-mx-4 mt-2.5 grow-0"
          contentContainerClassName="px-4 gap-2"
        >
          {CATEGORIES.map((name) => (
            <Pressable
              key={name}
              className="rounded-full bg-white px-3.5 py-2 active:opacity-75"
            >
              <Text className="font-poppins-medium text-[13px] text-[#1C1C1E]">
                {name}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {/* Flash Deals */}
        {deals.length > 0 && (
          <View className="mt-6">
            <View className="flex-row items-center gap-2">
              <Text className="font-poppins-bold text-[19px] text-[#1C1C1E]">
                San Jose Flash Deals
              </Text>
              <View className="rounded-full bg-[#16A34A]/12 px-2.5 py-0.5">
                <Text className="font-poppins-semibold text-[11px] text-[#16A34A]">
                  UP TO 50% OFF
                </Text>
              </View>
            </View>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              className="-mx-4 mt-3 grow-0"
              contentContainerClassName="px-4 gap-3"
            >
              {deals.map((deal) => (
                <View
                  key={deal.id}
                  className="w-60 rounded-[20px] bg-white p-3"
                >
                  <View>
                    {deal.image ? (
                      <Image
                        source={deal.image}
                        resizeMode="cover"
                        className="h-32 w-full rounded-[14px] bg-[#F2F2F7]"
                      />
                    ) : (
                      <View className="h-32 w-full items-center justify-center rounded-[14px] bg-[#F2F2F7]">
                        <Text className="font-poppins text-xs text-[#8E8E93]">
                          No image
                        </Text>
                      </View>
                    )}
                    <View className="absolute left-2 top-2 rounded-full bg-[#1C1C1E]/85 px-2.5 py-0.5">
                      <Text
                        className="font-poppins-semibold text-[11px] text-white"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        -{getDiscount(deal.price, deal.oldPrice)}%
                      </Text>
                    </View>
                  </View>

                  <Text
                    className="mt-2.5 font-poppins-semibold text-[11px] text-[#16A34A]"
                    numberOfLines={1}
                  >
                    {deal.store}
                  </Text>
                  <Text
                    className="mt-0.5 font-poppins-semibold text-[15px] text-[#1C1C1E]"
                    numberOfLines={2}
                  >
                    {deal.name}
                  </Text>

                  <View
                    className="mt-3 flex-row items-end justify-between pt-2.5"
                    style={{
                      borderTopWidth: 0.5,
                      borderTopColor: "rgba(60, 60, 67, 0.12)",
                    }}
                  >
                    <View>
                      <Text
                        className="font-poppins-bold text-[18px] text-[#1C1C1E]"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
                        ₱{deal.price}
                      </Text>
                      <Text
                        className="font-poppins text-[12px] text-[#8E8E93] line-through"
                        style={{ fontVariant: ["tabular-nums"] }}
                      >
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

        {/* Popular Near You */}
        <View className="mt-7">
          <Text className="font-poppins-bold text-[19px] text-[#1C1C1E]">
            Popular Near You
          </Text>
          <Text className="mt-0.5 font-poppins text-[13px] text-[#8E8E93]">
            Restaurants & cafés across San Jose de Buenavista
          </Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="-mx-4 mt-3 grow-0"
            contentContainerClassName="px-4 gap-2"
          >
            {SpotsCategories.map((name) => {
              const on = spot === name;
              return (
                <Pressable
                  key={name}
                  onPress={() => setSpot(name)}
                  className={`rounded-full px-3.5 py-2 active:opacity-75 ${
                    on ? "bg-[#16A34A]" : "bg-white"
                  }`}
                >
                  <Text
                    className={`font-poppins-semibold text-[13px] ${
                      on ? "text-white" : "text-[#3C3C43]"
                    }`}
                  >
                    {name}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          {visibleSpots.map((s) => (
            <View
              key={s.id}
              className="mt-3.5 overflow-hidden rounded-[22px] bg-white"
            >
              <LinearGradient
                colors={["#132A1F", "#16A34A"]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                style={{ padding: 16, gap: 10 }}
              >
                <View className="flex-row items-center gap-2">
                  <View className="rounded-full bg-white/20 px-2.5 py-0.5">
                    <Text className="font-poppins-semibold text-[10px] text-white">
                      OPEN NOW
                    </Text>
                  </View>
                  <Text
                    numberOfLines={1}
                    className="flex-1 font-poppins text-[11px] text-white/80"
                  >
                    {s.cuisine}
                  </Text>
                  <View className="h-8 w-8 items-center justify-center rounded-full bg-white/15">
                    <Ionicons name="heart-outline" size={16} color="#fff" />
                  </View>
                </View>

                <View className="flex-row items-center gap-3">
                  {s.image && (
                    <Image
                      source={s.image}
                      resizeMode="cover"
                      className="h-12 w-12 rounded-[12px] border border-white/15"
                    />
                  )}
                  <View className="flex-1">
                    <Text
                      className="font-poppins-bold text-[17px] text-white"
                      numberOfLines={1}
                    >
                      {s.name}
                    </Text>
                    <Text
                      className="font-poppins text-[12px] text-white/80"
                      numberOfLines={1}
                    >
                      {s.addr}
                    </Text>
                  </View>
                </View>
              </LinearGradient>

              <View className="gap-3 p-4">
                <View className="flex-row items-center justify-between">
                  <View className="flex-row items-center gap-1 rounded-full bg-[#FF9500]/12 px-2.5 py-1">
                    <Ionicons name="star" size={12} color="#C26A00" />
                    <Text
                      className="font-poppins-semibold text-[12px] text-[#C26A00]"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      {s.rating}
                    </Text>
                  </View>
                  <Text
                    className="font-poppins-semibold text-[12px] text-[#16A34A]"
                    style={{ fontVariant: ["tabular-nums"] }}
                  >
                    ₱{s.fee} fee{" "}
                    <Text className="font-poppins text-[#8E8E93]">
                      • {s.eta}
                    </Text>
                  </Text>
                </View>

                <View className="flex-row items-center gap-3 rounded-[14px] bg-[#F2F2F7] px-3.5 py-3">
                  <View className="flex-1">
                    <Text className="font-poppins-semibold text-[10px] tracking-wider text-[#16A34A]">
                      BEST-SELLER
                    </Text>
                    <Text className="font-poppins-semibold text-[13px] leading-5 text-[#1C1C1E]">
                      {s.best}
                    </Text>
                  </View>
                  <Pressable
                    onPress={() => setMenuSpot(s)}
                    className="rounded-full bg-[#16A34A] px-4 py-2 active:opacity-80"
                  >
                    <Text className="font-poppins-semibold text-[12px] text-white">
                      View Menu
                    </Text>
                  </Pressable>
                </View>
              </View>
            </View>
          ))}

          {/* iOS Bottom Sheet Menu Modal */}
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
                <View
                  className="max-h-[85%] rounded-t-[28px] bg-white px-5 pt-3"
                  style={{ paddingBottom: Math.max(insets.bottom, 16) + 8 }}
                >
                  <View className="mb-4 h-[5px] w-9 self-center rounded-full bg-black/15" />

                  <LinearGradient
                    colors={["#132A1F", "#16A34A"]}
                    start={{ x: 0, y: 0.5 }}
                    end={{ x: 1, y: 0.5 }}
                    style={{ borderRadius: 18, padding: 16, gap: 4 }}
                  >
                    <View className="flex-row items-center gap-2">
                      <View className="rounded-full bg-white/20 px-2.5 py-0.5">
                        <Text className="font-poppins-semibold text-[10px] text-white">
                          OPEN NOW
                        </Text>
                      </View>
                      <Text className="font-poppins text-[11px] text-white/80">
                        {menuSpot.cuisine}
                      </Text>
                    </View>
                    <Text className="font-poppins-bold text-[19px] text-white">
                      {menuSpot.name}
                    </Text>
                    <Text
                      className="font-poppins text-[12px] text-white/80"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      ★ {menuSpot.rating} • {menuSpot.addr} • ₱{menuSpot.fee}{" "}
                      fee
                    </Text>
                  </LinearGradient>

                  <View className="mb-2.5 mt-4 flex-row items-center justify-between px-1">
                    <Text className="font-poppins-semibold text-[11px] tracking-wider text-[#8E8E93]">
                      MENU • COMBO-ROUTE
                    </Text>
                    <Text className="font-poppins-semibold text-[11px] text-[#16A34A]">
                      Save ₱20 w/ Pabakal
                    </Text>
                  </View>

                  <ScrollView
                    showsVerticalScrollIndicator={false}
                    contentContainerClassName="gap-2.5 pb-4"
                  >
                    {menuSpot.menu.map((m) => {
                      const n = qty[m.id] ?? 0;
                      return (
                        <View
                          key={m.id}
                          className="flex-row items-center gap-3 rounded-[16px] bg-[#F2F2F7] p-3.5"
                        >
                          <View className="flex-1">
                            <Text className="font-poppins-semibold text-[15px] text-[#1C1C1E]">
                              {m.name}
                            </Text>
                            <Text className="mt-0.5 font-poppins text-[12px] text-[#636366]">
                              {m.desc}
                            </Text>
                            <Text
                              className="mt-1 font-poppins-bold text-[14px] text-[#16A34A]"
                              style={{ fontVariant: ["tabular-nums"] }}
                            >
                              ₱{m.price}
                            </Text>
                          </View>
                          <Stepper
                            value={n}
                            onChange={(v) => setItemQty(m.id, v)}
                          />
                        </View>
                      );
                    })}
                  </ScrollView>

                  <Pressable
                    onPress={() => setMenuSpot(null)}
                    className="items-center rounded-[14px] bg-[#16A34A] py-3.5 active:opacity-85"
                  >
                    <Text className="font-poppins-semibold text-[15px] text-white">
                      Done
                    </Text>
                  </Pressable>
                </View>
              )}
            </View>
          </Modal>
        </View>
      </ScrollView>

      {/* Floating Combo-Route Bar */}
      {itemCount > 0 && (
        <View
          className="absolute left-4 right-4 flex-row items-center gap-3 rounded-[18px] bg-[#1C1C1E] px-3.5 py-3"
          style={{
            bottom: tabPadding,
            shadowColor: "#000",
            shadowOpacity: 0.16,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
            elevation: 8,
          }}
        >
          <View className="h-9 w-9 items-center justify-center rounded-[10px] bg-[#16A34A]">
            <Ionicons name="bag-handle" size={18} color="#fff" />
          </View>
          <View className="flex-1">
            <Text
              className="font-poppins-semibold text-[13px] text-white"
              numberOfLines={1}
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {itemCount} {itemCount === 1 ? "item" : "items"} • ₱{total}
            </Text>
            <Text
              className="font-poppins text-[11px] text-[#34C759]"
              numberOfLines={1}
            >
              ₱20 Combo-Route delivery discount
            </Text>
          </View>
          <Pressable
            onPress={() => router.push("/order")}
            className="rounded-[10px] bg-[#16A34A] px-3.5 py-2 active:opacity-85"
          >
            <Text className="font-poppins-semibold text-[13px] text-white">
              Checkout
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
