import Navbar from "@/components/navbar";
import { Ionicons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

type IconName = React.ComponentProps<typeof Ionicons>["name"];

const TABS: {
  name: string;
  title: string;
  icon: IconName;
  iconFocused: IconName;
}[] = [
  { name: "index", title: "Home", icon: "home-outline", iconFocused: "home" },

  {
    name: "hatud",
    title: "Hatud",
    icon: "car",
    iconFocused: "car",
  },
  {
    name: "order",
    title: "Orders",
    icon: "receipt-outline",
    iconFocused: "receipt",
  },
  {
    name: "search",
    title: "Search",
    icon: "search-outline",
    iconFocused: "search",
  },
  {
    name: "account",
    title: "Account",
    icon: "person-outline",
    iconFocused: "person",
  },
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
          height: 56 + insets.bottom,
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
              <Ionicons
                name={focused ? tab.iconFocused : tab.icon}
                size={size}
                color={color as string}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
