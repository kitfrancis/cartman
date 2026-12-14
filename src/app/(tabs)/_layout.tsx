import Navbar from "@/components/navbar";
import { Tabs } from "expo-router";
import { Car, Home, Receipt, ShoppingBasket, User } from "lucide-react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

export default function TabLayout() {
  const insets = useSafeAreaInsets();

  return (
    <Tabs
      screenOptions={{
        header: () => (
          <SafeAreaView edges={["top"]} className="bg-[#0F2A24]">
            <Navbar />
          </SafeAreaView>
        ),
        tabBarActiveTintColor: "#0F9D6B",
        tabBarInactiveTintColor: "#94A3B8",
        tabBarActiveBackgroundColor: "#D9F2E4",
        tabBarHideOnKeyboard: true,
        tabBarStyle: {
          position: "absolute",
          left: 16,
          right: 16,
          bottom: insets.bottom + 8,
          height: 72,
          borderRadius: 28,
          backgroundColor: "#FFFFFF",
          borderTopWidth: 0,
          paddingTop: 0,
          paddingBottom: 0,
          elevation: 12,
          shadowColor: "#0F2A24",
          shadowOpacity: 0.12,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 6 },
        },
        tabBarItemStyle: {
          marginVertical: 8,
          marginHorizontal: 4,
          borderRadius: 20,
        },
        tabBarLabelStyle: { fontFamily: "Poppins-Medium", fontSize: 11 },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Home",
          tabBarIcon: ({ color, size, focused }) => (
            <Home
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="hatud"
        options={{
          title: "Hatud",
          tabBarIcon: ({ color, size, focused }) => (
            <Car size={size} color={color} strokeWidth={focused ? 2.5 : 1.75} />
          ),
        }}
      />
      <Tabs.Screen
        name="order"
        options={{
          title: "Orders",
          tabBarIcon: ({ color, size, focused }) => (
            <Receipt
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="pabakal"
        options={{
          title: "Pabakal",
          tabBarIcon: ({ color, size, focused }) => (
            <ShoppingBasket
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="account"
        options={{
          title: "Account",
          tabBarIcon: ({ color, size, focused }) => (
            <User
              size={size}
              color={color}
              strokeWidth={focused ? 2.5 : 1.75}
            />
          ),
        }}
      />
    </Tabs>
  );
}
