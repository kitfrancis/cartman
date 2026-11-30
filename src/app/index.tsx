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
  "Ice",
  "Uring",
  "Hallow blocks",
  "Brief",
  "Gin",
  "Groceries",
];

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
        contentContainerClassName="p-4 pb-10"
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        overScrollMode="never"
        scrollEventThrottle={16}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={["#1E6F3D"]} // Android spinner color
            progressBackgroundColor="#fff" // Android spinner background
            tintColor="#1E6F3D" // iOS spinner color
          />
        }
      >
        <Pressable
          onPress={() => router.push("/hatud")}
          className="rounded-2xl bg-[#132A1F] px-3 py-4 mt-2 mb-4 flex-row items-center gap-3 active:opacity-90"
        >
          <Image
            source={require("@/assets/images/hatud.jpg")}
            resizeMode="cover"
            className="h-12 w-12 rounded-xl items-center justify-center"
          />
          <View className="flex-1">
            <View className="flex-row gap-2 items-center">
              <Text className="bg-[#8CE052] rounded-md font-poppins-semibold text-[7px] px-2  overflow-hidden">
                NEW • HATUD RIDE
              </Text>
            </View>
            <Text
              className="font-poppins-bold text-slate-50 text-sm mt-1"
              numberOfLines={1}
            >
              Need a ride in San Jose?
            </Text>
            <Text
              className="font-poppins-medium text-xs text-slate-300"
              numberOfLines={1}
            >
              Tricycle, Jeep, or Taxi
            </Text>
          </View>
          <View className="bg-[#8CE052] px-3 py-2 rounded-xl self-center flex flex-row items-center gap-1">
            <Text className="font-poppins-semibold text-xs text-[#132A1F]">
              Book Now
            </Text>

            <Ionicons name="arrow-forward-outline" size={10} color="#132A1F" />
          </View>
        </Pressable>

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

          {/*Card */}
          <View className="bg-gray-400 rounded-lg m-1 gap-3">
            <View className="bg-[#1E6F3D] flex flex-col">
              <View className="py-2 px-3 flex items-start justify-center">
                <Text className="bg-[#8CE052] rounded-xl px-2 py-1 text-xs font-poppins-bold">
                  OPEN NOW
                </Text>
                <Text>Filipino</Text>
              </View>
              <Text>Restaurant</Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
