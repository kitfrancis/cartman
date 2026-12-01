import { Tabs } from "expo-router";

export default function WebTabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="hatud" />
      <Tabs.Screen name="order" />
      <Tabs.Screen name="pabakal" />
      <Tabs.Screen name="account" />
    </Tabs>
  );
}
