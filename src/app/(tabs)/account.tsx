import BecomeRiderCard from "@/components/rider/BecomeRiderCard";
import { useTabBarPadding } from "@/hooks/use-tab-bar-padding";
import { useClerk } from "@clerk/expo";
import { Ionicons } from "@expo/vector-icons";
import { useConvexAuth, useQuery } from "convex/react";
import { useRouter } from "expo-router";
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
  const phone = clerkUser?.primaryPhoneNumber?.phoneNumber;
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
      <View className="flex-1 items-center justify-center bg-slate-50">
        <ActivityIndicator color="#1E6F3D" />
      </View>
    );
  }

  if (!isAuthenticated) {
    return (
      <View className="flex-1 items-center justify-center bg-slate-50 px-6 gap-4">
        <Text className="text-center font-poppins text-slate-600">
          Sign in to view your account.
        </Text>
        <Pressable
          onPress={() => router.push("/sign-in")}
          className="w-full items-center rounded-xl bg-[#1E6F3D] py-3 active:opacity-80"
        >
          <Text className="font-poppins-bold text-white">Sign in</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <View className="flex-1 bg-slate-50">
      <ScrollView
        contentContainerClassName="gap-3 p-4"
        contentContainerStyle={{ paddingBottom: tabPadding }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile card */}
        {user === undefined ? (
          <ActivityIndicator color="#1E6F3D" />
        ) : user ? (
          <View className="rounded-2xl border border-slate-200 bg-white p-4">
            <View className="flex-row items-center gap-4">
              {clerkUser?.imageUrl ? (
                <Image
                  source={{ uri: clerkUser.imageUrl }}
                  className="h-16 w-16 rounded-full bg-slate-200"
                />
              ) : (
                <View className="h-16 w-16 items-center justify-center rounded-full bg-[#BE185D]">
                  <Text className="font-poppins-bold text-2xl text-white">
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
                    className="shrink font-poppins-bold text-lg text-slate-900"
                  >
                    {displayName}
                  </Text>
                  <BadgeCheck size={16} color="#1E6F3D" />
                  <Pressable
                    accessibilityRole="button"
                    className="ml-auto flex-row items-center gap-1 rounded-lg border border-slate-300 px-2.5 py-1.5 active:opacity-80"
                  >
                    <Pencil size={12} color="#334155" />
                    <Text className="font-poppins-medium text-xs text-slate-700">
                      Edit Profile
                    </Text>
                  </Pressable>
                </View>
                {!!displayEmail && (
                  <Text
                    numberOfLines={1}
                    className="font-poppins text-xs text-slate-500"
                  >
                    {displayEmail}
                  </Text>
                )}
                <View className="mt-1.5 flex-row items-center gap-2">
                  <View className="flex-row items-center gap-1 rounded-full bg-green-100 px-2.5 py-1">
                    <BadgeCheck size={12} color="#1E6F3D" />
                    <Text className="font-poppins-medium text-xs text-[#1E6F3D]">
                      Verified Member
                    </Text>
                  </View>
                  <View className="rounded-full bg-slate-100 px-2.5 py-1">
                    <Text className="font-poppins text-xs text-slate-600">
                      Member since {new Date(user._creationTime).getFullYear()}
                    </Text>
                  </View>
                </View>
              </View>
            </View>

            {/* Stats row */}
            <View className="mt-4 flex-row items-center justify-between border-t border-slate-100 pt-3">
              <View className="flex-row items-center gap-1.5">
                <ReceiptText size={14} color="#64748B" />
                <Text className="font-poppins-medium text-xs text-slate-700">
                  {orderCount ?? 0} Orders
                </Text>
              </View>
              <View className="h-4 w-px bg-slate-200" />
              <View className="flex-row items-center gap-1.5">
                <Star size={14} color="#F59E0B" fill="#F59E0B" />
                <Text className="font-poppins-medium text-xs text-slate-700">
                  {user.rating?.toFixed(1) ?? "—"} Rating
                </Text>
              </View>
              <View className="h-4 w-px bg-slate-200" />
              <View className="flex-row items-center gap-1.5">
                <Award size={14} color="#64748B" />
                <Text className="font-poppins text-xs text-slate-600">
                  Rewards:{" "}
                  <Text className="font-poppins-bold text-slate-900">
                    {(user.rewardPoints ?? 0).toLocaleString()} pts
                  </Text>
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <Text className="text-center font-poppins text-slate-600">
            Your account is still being set up. If this continues, retry the
            database connection.
          </Text>
        )}

        {/* Clerk status */}
        <View className="flex-row items-center gap-3 rounded-2xl border border-green-200 bg-green-50 px-4 py-3">
          <Zap size={22} color="#1E6F3D" />
          <View className="flex-1">
            <Text className="font-poppins-semibold text-sm text-slate-900">
              Account Managed with Clerk
            </Text>
            <Text className="font-poppins text-xs text-slate-600">
              Security Status: Verified
            </Text>
          </View>
          <Lock size={18} color="#64748B" />
        </View>

        <BecomeRiderCard status="none" />
        <Group title="Activity & Orders">
          <Row
            icon={<ReceiptText size={18} color="#1E6F3D" />}
            label="My Orders"
            rightText="View history"
          />
          <Row
            icon={<Bike size={18} color="#1E6F3D" />}
            label="Hatud & Pabakal Trips"
            sublabel="Your rides & errands"
          />
          <Row
            icon={<ListClock size={18} color="#1E6F3D" />}
            label="Activity Summary"
            last
          />
        </Group>

        <Group title="Payments & Addresses">
          <Row
            icon={<CreditCard size={18} color="#1E6F3D" />}
            label="Payment Methods"
            rightText="GCash, Cards, Cash"
          />
          <Row
            icon={<MapPin size={18} color="#1E6F3D" />}
            label="Addresses"
            sublabel="Saved home, work & other locations"
            last
          />
        </Group>

        <Group title="Account & Security">
          <Row
            icon={<ShieldCheck size={18} color="#1E6F3D" />}
            label="Manage Clerk Security & Devices"
          />
          <Row
            icon={<Link2 size={18} color="#1E6F3D" />}
            label="Connected Accounts"
            right={
              <View className="flex-row items-center gap-2">
                <Ionicons name="logo-google" size={16} color="#EA4335" />
                <Ionicons name="call" size={16} color="#1E6F3D" />
              </View>
            }
          />
          <Row
            icon={<Headphones size={18} color="#1E6F3D" />}
            label="Help & Support"
            last
          />
        </Group>

        {!!logoutError && (
          <Text className="font-poppins text-sm text-red-600">
            {logoutError}
          </Text>
        )}

        <Pressable
          accessibilityRole="button"
          onPress={handleSignOut}
          disabled={signingOut}
          className="flex-row items-center justify-center gap-2 rounded-xl border border-red-300 bg-white py-3.5 active:opacity-80"
        >
          {signingOut ? (
            <ActivityIndicator color="#DC2626" />
          ) : (
            <>
              <LogOut size={18} color="#DC2626" />
              <Text className="font-poppins-semibold text-md text-red-600">
                Log Out
              </Text>
            </>
          )}
        </Pressable>
      </ScrollView>
    </View>
  );
}

function Tile({ icon, label }: { icon: ReactNode; label: string }) {
  return (
    <Pressable className="flex-1 items-center gap-2 rounded-2xl border border-slate-200 bg-white py-4 active:opacity-80">
      {icon}
      <Text className="font-poppins-medium text-xs text-slate-800">
        {label}
      </Text>
    </Pressable>
  );
}

function Group({ title, children }: { title?: string; children: ReactNode }) {
  return (
    <View className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
      {!!title && (
        <Text className="px-4 pb-1 pt-3 font-poppins-semibold text-xs text-slate-900">
          {title}
        </Text>
      )}
      {children}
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
      className={`flex-row items-center gap-3 px-4 py-3 active:bg-slate-50 ${
        last ? "" : "border-b border-slate-100"
      }`}
    >
      {icon}
      <View className="flex-1">
        <Text className="font-poppins-medium text-slate-800">{label}</Text>
        {!!sublabel && (
          <Text className="font-poppins text-xs text-slate-500">
            {sublabel}
          </Text>
        )}
      </View>
      {!!rightText && (
        <Text className="font-poppins text-xs text-slate-500">{rightText}</Text>
      )}
      {right}
      <ChevronRight size={16} color="#94A3B8" />
    </Pressable>
  );
}
