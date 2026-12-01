import Navbar from "@/components/navbar";
import { Tabs } from "expo-router";
import {
  Car,
  Home,
  Receipt,
  ShoppingBasket,
  User,
  type LucideIcon,
} from "lucide-react-native";
import { Platform } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const TABS: { name: string; title: string; Icon: LucideIcon }[] = [
  { name: "index", title: "Home", Icon: Home },
  { name: "hatud", title: "Hatud", Icon: Car },
  { name: "order", title: "Orders", Icon: Receipt },
  { name: "pabakal", title: "Pabakal", Icon: ShoppingBasket },
  { name: "account", title: "Account", Icon: User },
];

export default function AppTabs() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        header: () => (
          <SafeAreaView edges={["top"]} className="bg-[#0F2A24]">
            <Navbar />
          </SafeAreaView>
        ),
        tabBarActiveTintColor: "#8CE052",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarStyle: {
          backgroundColor: "#132A1F",
          borderTopWidth: 0,
          height: 62 + insets.bottom,
          paddingBottom: insets.bottom + (Platform.OS === "android" ? 6 : 0),
          paddingTop: 6,
        },
        tabBarLabelStyle: { fontFamily: "Poppins-Medium", fontSize: 11 },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size, focused }) => (
              <tab.Icon
                size={size}
                color={color}
                strokeWidth={focused ? 2.5 : 1.75}
              />
            ),
          }}
        />
      ))}

      <Tabs.Screen
        name="sign-in"
        options={{
          href: null,
          headerShown: false,
          tabBarStyle: { display: "none" },
        }}
      />
      <Tabs.Screen
        name="sign-up"
        options={{
          href: null,
          headerShown: false,
          tabBarStyle: { display: "none" },
        }}
      />
    </Tabs>
  );
}
