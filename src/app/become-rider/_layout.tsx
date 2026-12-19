import { RiderOnboardingProvider } from "@/lib/rider-onboard";
import { useAuth } from "@clerk/expo";
import { Redirect, Stack } from "expo-router";

export default function BecomeRiderLayout() {
  const { isLoaded, isSignedIn } = useAuth();
  if (!isLoaded) return null;
  if (!isSignedIn) return <Redirect href="/sign-in" />;

  return (
    <RiderOnboardingProvider>
      <Stack screenOptions={{ headerShown: false }} />
    </RiderOnboardingProvider>
  );
}
