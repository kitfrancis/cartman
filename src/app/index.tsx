import Navbar from "@/components/navbar";
import { Pressable, ScrollView, Text, View } from "react-native";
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

export default function Home() {
  return (
    <SafeAreaView className="flex-1 bg-[#0F2A24]">
      <Navbar />
      <View className="flex-1 bg-slate-50 p-4">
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

          <View className="mt-3">
            <View className="bg-white border w-2/3 border-green-100 rounded-lg py-2 px-3">
              <View className="flex flex-row justify-between items-center">
                <Text className="bg-[#1E6F3D] text-slate-100 font-poppins-semibold text-xs py-1 px-3 rounded-lg">
                  -20%
                </Text>
                <Text className="text-xs text-slate-500 font-poppins-semibold">
                  Mang Inasal Restaurant
                </Text>
              </View>

              <Text className="mt-2 font-poppins-semibold text-base">
                Chicken Inasal
              </Text>

              <View className="flex flex-row items-center justify-between">
                <View className="flex flex-row  items-end gap-2">
                  <Text className="font-poppins-bold text-base text-[#1E6F3D]">
                    ₱185
                  </Text>
                  <Text className="text-xs font-poppins text-slate-400 ">
                    ₱230
                  </Text>
                </View>

                <Pressable className="bg-[#1E6F3D] py-1 px-3 rounded-xl">
                  <Text className="font-poppins-bold text-slate-200">+</Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
}
