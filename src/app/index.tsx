import Navbar from "@/components/navbar";
import { Image, Pressable, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const CATEGORIES = [
  "All",
  "Ice",
  "Uring",
  "Hallow blocks",
  "Brief",
  "Gin",
  "Groceries",
];

const DEALS = [
  {
    id: "1",
    store: "Kit sari sari store ",
    name: "Itlog with Egg",
    price: 100,
    oldPrice: 120,
    discount: 20,
    image: require("@/assets/images/itlogwithegg.jpg"),
  },
  {
    id: "2",
    store: "Antoks",
    name: "Chicken butt",
    price: 185,
    oldPrice: 230,
    discount: 20,
    image: require("@/assets/images/chickenbutt.jpg"),
  },

  {
    id: "3",
    store: "McDollibee ",
    name: "adobong aso",
    price: 60,
    oldPrice: 100,
    discount: 40,
  },
];

export default function Home() {
  return (
    <SafeAreaView className="flex-1 bg-[#0F2A24]">
      <Navbar />
      <ScrollView
        className="flex-1 bg-slate-50"
        contentContainerClassName="p-4 pb-10"
        showsVerticalScrollIndicator={false}
        decelerationRate="normal"
        overScrollMode="never"
        scrollEventThrottle={16}
      >
        {/* card */}
        <View className="rounded-2xl bg-[#132A1F] p-4 gap-3 items-start">
          <View className="w-2/3 gap-2">
            <Text className="text-2xl font-poppins text-slate-100 font-bold">
              Up to 50% off on selected items!
            </Text>
            <Text className="text-sm font-poppins text-slate-300">
              Don't miss out on our exclusive deals and discounts. Shop now and
              save big!
            </Text>
          </View>
          <Pressable className="rounded-xl bg-[#1E6F3D] px-4 py-2 mt-5 active:opacity-80">
            <Text className="text-lg font-poppins text-slate-100 font-bold">
              Shop Now
            </Text>
          </Pressable>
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
        {/* flas deals) */}

        <View className="mt-5">
          <View className="flex flex-row gap-2 items-center">
            <Text className="font-poppins-bold text-lg">
              San Jose Flash Deals
            </Text>
            <View className="bg-[#c8ead4] rounded-xl ">
              <Text className="font-poppins-semibold text-xs py-1 px-2 text-[#1E6F3D] ">
                UP TO 50% OFF
              </Text>
            </View>
          </View>

          {/*Card*/}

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
                  <Image
                    source={deal.image}
                    resizeMode="cover"
                    className="h-32 w-full bg-slate-200 rounded-xl"
                  />
                  <Text className=" absolute left-3 top-2 bg-[#1E6F3D] text-slate-100 font-poppins-semibold text-xs py-1 px-3 rounded-lg">
                    -{deal.discount}%
                  </Text>
                </View>

                <View className="px-4 py-3">
                  <Text
                    className="text-xs text-slate-500 font-poppins-semibold"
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

        {/*CPopular*/}
        <View className="mt-8">
          <Text className="font-poppins-bold text-lg">
            San Jose Flash Deals
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
