import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { FlatList, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { api } from "../../convex/_generated/api"; // adjust path if needed

function timeAgo(ts: number) {
  const m = Math.floor((Date.now() - ts) / 60000);
  if (m < 1) return "Just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}

export default function Notifications() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const items = useQuery(api.notifications.list) ?? [];
  const markRead = useMutation(api.notifications.markRead);
  const markAllRead = useMutation(api.notifications.markAllRead);
  const seed = useMutation(api.notifications.seed);

  return (
    <View className="flex-1 bg-slate-50" style={{ paddingTop: insets.top }}>
      <View className="flex-row items-center justify-between bg-[#1d7e4f] px-4 py-3">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center"
          >
            <Ionicons name="arrow-back" size={22} color="#E2E8F0" />
          </Pressable>
          <Text className="text-lg font-poppins-bold text-slate-100">
            Notifications
          </Text>
        </View>
        <Pressable onPress={() => markAllRead()} className="active:opacity-80">
          <Text className="text-xs font-poppins-semibold text-[#8CE052]">
            Mark all read
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i._id}
        contentContainerClassName="gap-2 p-4"
        contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
        ListEmptyComponent={
          <View className="items-center py-20 gap-2">
            <Ionicons
              name="notifications-off-outline"
              size={40}
              color="#94A3B8"
            />
            <Text className="text-sm font-poppins text-slate-500">
              No notifications yet
            </Text>
            {/* DEV ONLY */}
            <Pressable
              onPress={() => seed()}
              className="mt-4 rounded-lg bg-green-800 px-4 py-2"
            >
              <Text className="text-xs font-poppins-semibold text-white">
                Add test notification
              </Text>
            </Pressable>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => !item.read && markRead({ id: item._id })}
            className={`flex-row gap-3 rounded-2xl border p-3 active:opacity-80 ${
              item.read
                ? "border-slate-200 bg-white"
                : "border-green-800 bg-green-50"
            }`}
          >
            <View
              className="mt-1.5 h-2.5 w-2.5 rounded-full"
              style={{ backgroundColor: item.read ? "transparent" : "#1d7e4f" }}
            />
            <View className="flex-1">
              <Text className="text-sm font-poppins-semibold text-slate-900">
                {item.title}
              </Text>
              <Text className="text-xs font-poppins text-slate-600">
                {item.body}
              </Text>
              <Text className="mt-1 text-[10px] font-poppins text-slate-400">
                {timeAgo(item.createdAt)}
              </Text>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}
