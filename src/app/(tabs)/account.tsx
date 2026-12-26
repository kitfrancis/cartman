import BecomeRiderCard from "@/components/rider/BecomeRiderCard";
import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { useClerk } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useConvexAuth, useQuery } from "convex/react";
import { useRouter } from "expo-router";
import { StatusBar } from "expo-status-bar";
import {
  Award,
  BadgeCheck,
  Bike,
  ChevronRight,
  CreditCard,
  Headphones,
  Link2,
  ListClock,
  Lock,
  LogOut,
  MapPin,
  Pencil,
  ReceiptText,
  ShieldCheck,
  Star,
  Zap,
} from "lucide-react-native";
import { useState, type ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { api } from "../../../convex/_generated/api";

export default function Account() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const user = useQuery(api.users.current, isAuthenticated ? {} : "skip");
  const orderCount = useQuery(
    api.order.countMine,
    isAuthenticated ? {} : "skip",
  );
  const clerk = useClerk();
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const { user: clerkUser } = clerk;
  const displayName =
    user?.name ??
    clerkUser?.fullName ??
    clerkUser?.firstName ??
    "Cartman account";
  const displayEmail =
    user?.email ?? clerkUser?.primaryEmailAddress?.emailAddress;
  const tabPadding = useTabBarPadding();

  const handleSignOut = async () => {
    setLogoutError("");
    setSigningOut(true);

    try {
      await clerk.signOut();
      router.replace("/(tabs)");
    } catch (error) {
      console.error("Failed to sign out", error);
      setLogoutError("Couldn't sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-[#F2F2F7]">
        <StatusBar style="dark" />
        <ActivityIndicator color="#16A34A" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View className="flex-1 items-center justify-center gap-4 bg-[#F2F2F7] px-6">
        <StatusBar style="dark" />
        <View className="h-14 w-14 items-center justify-center rounded-full bg-white">
          <Ionicons name="person-outline" size={26} color="#8E8E93" />
        </View>
        <Text className="text-center font-poppins text-[14px] text-[#636366]">
          Sign in to view your account, orders, and rewards.
        </Text>
        <Pressable
          onPress={() => router.push("/sign-in")}
          className="w-full items-center rounded-[14px] bg-[#16A34A] py-3.5 active:opacity-85"
        >
          <Text className="font-poppins-semibold text-[15px] text-white">
            Sign In
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-[#F2F2F7]">
      <StatusBar style="dark" />
      <ScrollView
        contentContainerClassName="gap-4 px-4 pt-3.5"
        contentContainerStyle={{ paddingBottom: tabPadding + 20 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile Card */}
        {user === undefined ? (
          <ActivityIndicator color="#16A34A" style={{ paddingVertical: 32 }} />
        ) : user ? (
          <View className="rounded-[20px] bg-white p-4">
            <View className="flex-row items-center gap-3.5">
              {clerkUser?.imageUrl ? (
                <Image
                  source={{ uri: clerkUser.imageUrl }}
                  className="h-15 w-15 rounded-full bg-[#F2F2F7]"
                />
              ) : (
                <View className="h-15 w-15 items-center justify-center rounded-full bg-[#16A34A]">
                  <Text className="font-poppins-bold text-[22px] text-white">
                    {(displayName !== "Cartman account"
                      ? displayName
                      : (displayEmail ?? "C")
                    )
                      .charAt(0)
                      .toUpperCase()}
                  </Text>
                </View>
              )}

              <View className="flex-1 gap-0.5">
                <View className="flex-row items-center gap-1.5">
                  <Text
                    numberOfLines={1}
                    className="shrink font-poppins-bold text-[17px] text-[#1C1C1E]"
                  >
                    {displayName}
                  </Text>
                  <BadgeCheck size={15} color="#16A34A" />
                </View>

                {!!displayEmail && (
                  <Text
                    numberOfLines={1}
                    className="font-poppins text-[12px] text-[#8E8E93]"
                  >
                    {displayEmail}
                  </Text>
                )}

                <View className="mt-1.5 flex-row flex-wrap items-center gap-1.5">
                  <View className="flex-row items-center gap-1 rounded-full bg-[#16A34A]/10 px-2 py-0.5">
                    <BadgeCheck size={11} color="#16A34A" />
                    <Text className="font-poppins-semibold text-[11px] text-[#16A34A]">
                      Verified
                    </Text>
                  </View>
                  <View className="rounded-full bg-[#F2F2F7] px-2 py-0.5">
                    <Text
                      className="font-poppins text-[11px] text-[#636366]"
                      style={{ fontVariant: ["tabular-nums"] }}
                    >
                      Since {new Date(user._creationTime).getFullYear()}
                    </Text>
                  </View>
                </View>
              </View>

              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Edit profile"
                className="h-9 w-9 items-center justify-center rounded-full bg-[#F2F2F7] active:opacity-75"
              >
                <Pencil size={15} color="#1C1C1E" />
              </Pressable>
            </View>

            {/* Stats Row */}
            <View
              className="mt-4 flex-row items-center justify-between pt-3"
              style={{
                borderTopWidth: 0.5,
                borderTopColor: "rgba(60, 60, 67, 0.12)",
              }}
            >
              <View className="flex-1 flex-row items-center justify-center gap-1.5">
                <ReceiptText size={14} color="#8E8E93" />
                <Text
                  className="font-poppins-semibold text-[12px] text-[#1C1C1E]"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {orderCount ?? 0}{" "}
                  <Text className="font-poppins text-[#8E8E93]">Orders</Text>
                </Text>
              </View>

              <View
                style={{
                  width: 0.5,
                  height: 16,
                  backgroundColor: "rgba(60, 60, 67, 0.14)",
                }}
              />

              <View className="flex-1 flex-row items-center justify-center gap-1.5">
                <Star size={14} color="#FF9500" fill="#FF9500" />
                <Text
                  className="font-poppins-semibold text-[12px] text-[#1C1C1E]"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {user.rating?.toFixed(1) ?? "—"}
                </Text>
              </View>

              <View
                style={{
                  width: 0.5,
                  height: 16,
                  backgroundColor: "rgba(60, 60, 67, 0.14)",
                }}
              />

              <View className="flex-1 flex-row items-center justify-center gap-1.5">
                <Award size={14} color="#16A34A" />
                <Text
                  className="font-poppins-semibold text-[12px] text-[#1C1C1E]"
                  style={{ fontVariant: ["tabular-nums"] }}
                >
                  {(user.rewardPoints ?? 0).toLocaleString()} pts
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <Text className="text-center font-poppins text-[13px] text-[#8E8E93]">
            Your account is still being set up. If this continues, retry the
            database connection.
          </Text>
        )}

        {/* Clerk Status */}
        <View className="flex-row items-center gap-3 rounded-[16px] bg-white px-4 py-3">
          <View className="h-9 w-9 items-center justify-center rounded-[10px] bg-[#16A34A]/10">
            <Zap size={18} color="#16A34A" />
          </View>
          <View className="flex-1">
            <Text className="font-poppins-semibold text-[13px] text-[#1C1C1E]">
              Account Managed with Clerk
            </Text>
            <Text className="font-poppins text-[12px] text-[#8E8E93]">
              Security Status: Verified
            </Text>
          </View>
          <Lock size={16} color="#8E8E93" />
        </View>

        <BecomeRiderCard status="none" />

        <Pressable
          accessibilityRole="button"
          onPress={() => router.push("/rider")}
          className="flex-row items-center justify-center gap-2 rounded-[16px] bg-[#16A34A] py-3.5 active:opacity-85"
        >
          <Bike size={17} color="#fff" />
          <Text className="font-poppins-semibold text-[15px] text-white">
            Rider mode
          </Text>
        </Pressable>

        <Group title="Activity & Orders">
          <Row
            icon={<ReceiptText size={16} color="#16A34A" />}
            label="My Orders"
            rightText="View history"
            onPress={() => router.push("/(tabs)/order")}
          />
          <Row
            icon={<Bike size={16} color="#16A34A" />}
            label="Hatud & Pabakal Trips"
            sublabel="Your rides & errands"
          />
          <Row
            icon={<ListClock size={16} color="#16A34A" />}
            label="Activity Summary"
            last
          />
        </Group>

        <Group title="Payments & Addresses">
          <Row
            icon={<CreditCard size={16} color="#16A34A" />}
            label="Payment Methods"
            rightText="GCash, Cards, Cash"
          />
          <Row
            icon={<MapPin size={16} color="#16A34A" />}
            label="Addresses"
            sublabel="Saved home, work & other locations"
            last
          />
        </Group>

        <Group title="Account & Security">
          <Row
            icon={<ShieldCheck size={16} color="#16A34A" />}
            label="Clerk Security & Devices"
          />
          <Row
            icon={<Link2 size={16} color="#16A34A" />}
            label="Connected Accounts"
            right={
              <View className="flex-row items-center gap-2">
                <Ionicons name="logo-google" size={15} color="#EA4335" />
                <Ionicons name="call" size={15} color="#16A34A" />
              </View>
            }
          />
          <Row
            icon={<Headphones size={16} color="#16A34A" />}
            label="Help & Support"
            last
          />
        </Group>

        {!!logoutError && (
          <Text className="px-1 font-poppins text-[13px] text-[#FF3B30]">
            {logoutError}
          </Text>
        )}

        {/* iOS Destructive Action Row */}
        <Pressable
          accessibilityRole="button"
          onPress={handleSignOut}
          disabled={signingOut}
          className="flex-row items-center justify-center gap-2 rounded-[16px] bg-white py-3.5 active:opacity-75"
        >
          {signingOut ? (
            <ActivityIndicator color="#FF3B30" />
          ) : (
            <>
              <LogOut size={17} color="#FF3B30" />
              <Text className="font-poppins-semibold text-[15px] text-[#FF3B30]">
                Log Out
              </Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View className="gap-1.5">
      {!!title && (
        <Text className="px-3 font-poppins-semibold text-[11px] uppercase tracking-wider text-[#8E8E93]">
          {title}
        </Text>
      )}
      <View className="overflow-hidden rounded-[18px] bg-white">
        {children}
      </View>
    </View>
  );
}

function Row({
  icon,
  label,
  sublabel,
  rightText,
  last,
  onPress,
  right,
}: {
  icon: ReactNode;
  label: string;
  sublabel?: string;
  rightText?: string;
  last?: boolean;
  onPress?: () => void;
  right?: ReactNode;
}) {
  return (
    <Pressable
      onPress={onPress}
      className="flex-row items-center gap-3 px-4 py-3 active:bg-[#F2F2F7]"
    >
      <View className="h-8 w-8 items-center justify-center rounded-[8px] bg-[#16A34A]/10">
        {icon}
      </View>
      <View
        className="flex-1 flex-row items-center gap-2"
        style={
          last
            ? undefined
            : {
                paddingBottom: 12,
                marginBottom: -12,
                borderBottomWidth: 0.5,
                borderBottomColor: "rgba(60, 60, 67, 0.12)",
              }
        }
      >
        <View className="flex-1">
          <Text className="font-poppins-medium text-[14px] text-[#1C1C1E]">
            {label}
          </Text>
          {!!sublabel && (
            <Text className="font-poppins text-[12px] text-[#8E8E93]">
              {sublabel}
            </Text>
          )}
        </View>
        {!!rightText && (
          <Text className="font-poppins text-[12px] text-[#8E8E93]">
            {rightText}
          </Text>
        )}
        {right}
        <ChevronRight size={16} color="#C7C7CC" />
      </View>
    </Pressable>
  );
}
