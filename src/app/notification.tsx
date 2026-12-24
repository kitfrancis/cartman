import { Ionicons } from "@expo/vector-icons";
import { useMutation, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  Text,
  View,
} from "react-native";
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
  const data = useQuery(api.notification.list);
  const items = data ?? [];
  const markRead = useMutation(api.notification.markRead);
  const markAllRead = useMutation(api.notification.markAllRead);
  const seed = useMutation(api.notification.seed);

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />

      {/* iOS Navigation Bar */}
      <View
        className="flex-row items-center justify-between bg-white/95 px-4 pb-3"
        style={{
          paddingTop: insets.top + 10,
          borderBottomWidth: 0.5,
          borderBottomColor: "rgba(60, 60, 67, 0.14)",
        }}
      >
        <View className="flex-row items-center gap-2.5">
          <Pressable
            accessibilityLabel="Back"
            onPress={() => router.back()}
            className="h-9 w-9 items-center justify-center rounded-full bg-[#F2F2F7] active:opacity-75"
          >
            <Ionicons name="chevron-back" size={20} color="#1C1C1E" />
          </Pressable>
          <View>
            <Text className="font-poppins-bold text-[18px] leading-6 text-[#1C1C1E]">
              Notifications
            </Text>
            {unreadCount > 0 && (
              <Text
                className="font-poppins-medium text-[11px] text-[#16A34A]"
                style={{ fontVariant: ["tabular-nums"] }}
              >
                {unreadCount} unread
              </Text>
            )}
          </View>
        </View>

        <Pressable
          disabled={unreadCount === 0}
          onPress={() => markAllRead()}
          className="px-1 py-1.5 active:opacity-70"
        >
          <Text
            className={`font-poppins-semibold text-[13px] ${
              unreadCount > 0 ? "text-[#16A34A]" : "text-[#C7C7CC]"
            }`}
          >
            Mark all read
          </Text>
        </Pressable>
      </View>

      <FlatList
        data={items}
        keyExtractor={(i) => i._id}
        contentContainerClassName="gap-2.5 px-4 pt-3.5"
        contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          data === undefined ? (
            <ActivityIndicator
              color="#16A34A"
              style={{ paddingVertical: 64 }}
            />
          ) : (
            <View className="items-center gap-2.5 py-20">
              <View className="h-14 w-14 items-center justify-center rounded-full bg-white">
                <Ionicons
                  name="notifications-off-outline"
                  size={26}
                  color="#8E8E93"
                />
              </View>
              <Text className="font-poppins-bold text-[16px] text-[#1C1C1E]">
                All caught up
              </Text>
              <Text className="px-8 text-center font-poppins text-[13px] text-[#8E8E93]">
                Order updates, rider arrivals, and promos will appear here.
              </Text>
              {__DEV__ && (
                <Pressable
                  onPress={() => seed()}
                  className="mt-2 rounded-[12px] bg-[#16A34A] px-4 py-2.5 active:opacity-80"
                >
                  <Text className="font-poppins-semibold text-[13px] text-white">
                    Add test notification
                  </Text>
                </Pressable>
              )}
            </View>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => !item.read && markRead({ id: item._id })}
            className={`flex-row items-start gap-3 rounded-[18px] px-4 py-3.5 active:opacity-85 ${
              item.read ? "bg-white" : "border border-[#16A34A]/20 bg-white"
            }`}
          >
            <View
              className={`mt-0.5 h-9 w-9 items-center justify-center rounded-full ${
                item.read ? "bg-[#F2F2F7]" : "bg-[#16A34A]/12"
              }`}
            >
              <Ionicons
                name={item.read ? "notifications-outline" : "notifications"}
                size={17}
                color={item.read ? "#8E8E93" : "#16A34A"}
              />
            </View>

            <View className="flex-1 gap-0.5">
              <View className="flex-row items-center justify-between gap-2">
                <Text
                  numberOfLines={1}
                  className={`flex-1 text-[14px] ${
                    item.read
                      ? "font-poppins-medium text-[#1C1C1E]"
                      : "font-poppins-semibold text-[#1C1C1E]"
                  }`}
                >
                  {item.title}
                </Text>
                <Text
                  className="font-poppins text-[11px] text-[#8E8E93]"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {timeAgo(item.createdAt)}
                </Text>
              </View>

              <Text className="font-poppins text-[13px] leading-[18px] text-[#636366]">
                {item.body}
              </Text>
            </View>

            {!item.read && (
              <View className="mt-2 h-2 w-2 rounded-full bg-[#16A34A]" />
            )}
          </Pressable>
        )}
      />
    </View>
  );
}
