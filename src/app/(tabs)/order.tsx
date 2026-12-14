import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { FlatList, Pressable, Text, View } from "react-native";
import { api } from "../../../convex/_generated/api";

const STATUS: Record<string, { label: string; color: string }> = {
  placed: { label: "Finding rider", color: "#F59E0B" },
  accepted: { label: "Rider accepted", color: "#3B82F6" },
  buying: { label: "Buying your order", color: "#8B5CF6" },
  on_the_way: { label: "On the way", color: "#1d7e4f" },
  delivered: { label: "Delivered", color: "#16A34A" },
  cancelled: { label: "Cancelled", color: "#EF4444" },
};

export default function Orders() {
  const router = useRouter();
  const orders = useQuery(api.order.listMine) ?? [];
  const cancel = useMutation(api.order.cancel);
  const tabPadding = useTabBarPadding();

  return (
    <View className="flex-1 bg-slate-50">
      <FlatList
        data={orders}
        keyExtractor={(o) => o._id}
        contentContainerClassName="gap-3 px-4 pt-4"
        contentContainerStyle={{ paddingBottom: tabPadding }}
        ListHeaderComponent={
          <Pressable
            onPress={() => router.push("/new-order")}
            className="mb-1 items-center rounded-xl bg-[#1d7e4f] py-3 active:opacity-80"
          >
            <Text className="font-poppins-bold text-white">+ New Order</Text>
          </Pressable>
        }
        ListEmptyComponent={
          <Text className="py-16 text-center text-sm font-poppins text-slate-500">
            No orders yet
          </Text>
        }
        renderItem={({ item }) => {
          const s = STATUS[item.status];
          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/track/[id]",
                  params: { id: item._id },
                })
              }
              className="gap-2 rounded-2xl border border-slate-200 bg-white p-4"
            >
              <View className="flex-row items-center justify-between">
                <Text className="flex-1 text-sm font-poppins-bold text-slate-900">
                  {item.storeName}
                </Text>
                <Text
                  className="text-xs font-poppins-semibold"
                  style={{ color: s.color }}
                >
                  {s.label}
                </Text>
              </View>
              {item.items.map((it, i) => (
                <Text key={i} className="text-xs font-poppins text-slate-600">
                  • {it}
                </Text>
              ))}
              <Text className="text-xs font-poppins text-slate-400">
                {item.barangay} • ₱{item.deliveryFee} fee
              </Text>
              {item.status === "placed" && (
                <Pressable
                  onPress={() => cancel({ id: item._id })}
                  className="self-start active:opacity-80"
                >
                  <Text className="text-xs font-poppins-semibold text-red-500">
                    Cancel order
                  </Text>
                </Pressable>
              )}
            </Pressable>
          );
        }}
      />
    </View>
  );
}
