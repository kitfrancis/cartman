import { Ionicons } from "@expo/vector-icons";
import { useState } from "react";
import {
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from "react-native";
import Animated, {
  FadeInDown,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const BARANGAYS = [
  { name: "Brgy. Funda-Dalipe", fee: 35, eta: "15-20" },
  { name: "Brgy. 8 Poblacion", fee: 30, eta: "10-15" },
  { name: "Brgy. San Pedro", fee: 45, eta: "20-30" },
  { name: "Maybato Norte", fee: 40, eta: "18-25" },
  { name: "San Angel", fee: 35, eta: "15-20" },
  { name: "Atabay", fee: 35, eta: "15-22" },
  { name: "Badiang", fee: 45, eta: "20-28" },
];

export default function Navbar() {
  const { height } = useWindowDimensions();
  const insets = useSafeAreaInsets();

  // barangay picker
  const [visible, setVisible] = useState(false);
  const [selected, setSelected] = useState(BARANGAYS[0]);

  // login
  const [loginVisible, setLoginVisible] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // 0 = closed, 1 = open
  const progress = useSharedValue(0);
  const loginProgress = useSharedValue(0);

  const openSheet = () => {
    setVisible(true);
    progress.value = withTiming(1, { duration: 300 });
  };

  const closeSheet = () => {
    progress.value = withTiming(0, { duration: 250 }, (finished) => {
      if (finished) runOnJS(setVisible)(false);
    });
  };

  const openLogin = () => {
    setLoginVisible(true);
    loginProgress.value = withTiming(1, { duration: 300 });
  };

  const closeLogin = () => {
    loginProgress.value = withTiming(0, { duration: 250 }, (finished) => {
      if (finished) runOnJS(setLoginVisible)(false);
    });
    setPassword("");
    setShowPassword(false);
  };

  const handleLogin = () => {
    // TODO: hook up real auth here
    console.log("login", email);
    closeLogin();
  };

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: progress.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(progress.value, [0, 1], [height, 0]) },
    ],
  }));

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [
      { rotate: `${interpolate(progress.value, [0, 1], [0, 180])}deg` },
    ],
  }));

  const loginBackdropStyle = useAnimatedStyle(() => ({
    opacity: loginProgress.value,
  }));

  const loginSheetStyle = useAnimatedStyle(() => ({
    transform: [
      { translateY: interpolate(loginProgress.value, [0, 1], [height, 0]) },
    ],
  }));

  return (
    <View className="w-full bg-[#132A1F] px-4 pt-3 pb-4 gap-3">
      {/* header row */}
      <View className="flex-row items-center justify-between">
        <View className="flex-row gap-2 items-center">
          <Image
            source={require("@/assets/images/cartman.jpg")}
            className="w-10 h-10 rounded-full"
          />
          <View>
            <Text className="text-xl text-slate-100 font-poppins-bold">
              Cartman
            </Text>
            <Text className="text-xs font-poppins-medium text-[#8CE052]">
              San Jose, Antique
            </Text>
          </View>
        </View>

        <Pressable
          accessibilityRole="button"
          onPress={openLogin}
          className="flex-row items-center gap-1 px-4 py-2 rounded-lg active:opacity-80"
        >
          <Ionicons name="log-in-outline" size={22} color="#E2E8F0" />
          <Text className="text-sm font-poppins-semibold text-slate-200">
            Login/Sign up
          </Text>
        </Pressable>
      </View>

      {/* deliver to */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Select delivery barangay"
        onPress={openSheet}
        className="flex-row items-center gap-3 rounded-xl border border-white/10 bg-white/10 px-3 py-2 active:opacity-80"
      >
        <View className="h-7 w-7 items-center justify-center rounded-full bg-green-800">
          <Ionicons name="location-sharp" size={16} color="#8CE052" />
        </View>

        <View className="flex-1">
          <Text className="text-xs font-poppins text-slate-300">
            Deliver to San Jose de Buenavista
          </Text>
          <Text
            numberOfLines={1}
            className="text-sm font-poppins-semibold text-slate-100"
          >
            {selected.name} • ₱{selected.fee} fee • {selected.eta} min
          </Text>
        </View>

        <Animated.View style={chevronStyle}>
          <Ionicons name="chevron-down" size={18} color="#8CE052" />
        </Animated.View>
      </Pressable>

      {/* barangay picker */}
      <Modal
        visible={visible}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeSheet}
      >
        <View className="flex-1 justify-end">
          {/* backdrop (fades) */}
          <Animated.View
            style={backdropStyle}
            className="absolute inset-0 bg-black/60"
          >
            <Pressable className="flex-1" onPress={closeSheet} />
          </Animated.View>

          {/* sheet (slides) */}
          <Animated.View
            style={sheetStyle}
            className="max-h-[80%] rounded-t-3xl bg-white px-5 pt-5"
          >
            <View className="flex-row items-start justify-between mb-4">
              <View>
                <Text className="text-xs font-poppins-semibold text-green-800 uppercase">
                  San Jose de Buenavista
                </Text>
                <Text className="text-xl font-poppins-bold text-slate-900">
                  Select Delivery Barangay
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={closeSheet}
                className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:opacity-80"
              >
                <Ionicons name="close" size={22} color="#334155" />
              </Pressable>
            </View>

            <FlatList
              data={BARANGAYS}
              keyExtractor={(item) => item.name}
              contentContainerClassName="gap-3"
              contentContainerStyle={{ paddingBottom: insets.bottom + 16 }}
              renderItem={({ item, index }) => {
                const active = item.name === selected.name;
                return (
                  <Animated.View
                    entering={FadeInDown.delay(150 + index * 60).duration(300)}
                  >
                    <Pressable
                      onPress={() => {
                        setSelected(item);
                        closeSheet();
                      }}
                      className={`flex-row items-center justify-between rounded-2xl border px-4 py-3 active:opacity-80 ${
                        active
                          ? "border-green-800 bg-green-50"
                          : "border-slate-200 bg-white"
                      }`}
                    >
                      <View className="flex-1 pr-3">
                        <Text className="text-sm font-poppins-semibold text-slate-900">
                          {item.name}, San Jose
                        </Text>
                        <Text className="text-xs font-poppins text-slate-500">
                          Estimated arrival: {item.eta} min
                        </Text>
                      </View>
                      <Text className="text-sm font-poppins-bold text-green-800">
                        ₱{item.fee} fee
                      </Text>
                    </Pressable>
                  </Animated.View>
                );
              }}
            />
          </Animated.View>
        </View>
      </Modal>

      {/* login modal */}
      <Modal
        visible={loginVisible}
        transparent
        animationType="none"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={closeLogin}
      >
        <KeyboardAvoidingView behavior="padding" className="flex-1 justify-end">
          {/* backdrop (fades) */}
          <Animated.View
            style={loginBackdropStyle}
            className="absolute inset-0 bg-black/60"
          >
            <Pressable className="flex-1" onPress={closeLogin} />
          </Animated.View>

          {/* sheet (slides) */}
          <Animated.View
            style={[loginSheetStyle, { paddingBottom: insets.bottom + 20 }]}
            className="rounded-t-3xl bg-white px-5 pt-5 gap-4"
          >
            <View className="flex-row items-start justify-between">
              <View>
                <Text className="text-xs font-poppins-semibold text-green-800 uppercase">
                  Welcome back
                </Text>
                <Text className="text-xl font-poppins-bold text-slate-900">
                  Login to Cartman
                </Text>
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={closeLogin}
                className="h-10 w-10 items-center justify-center rounded-full bg-slate-100 active:opacity-80"
              >
                <Ionicons name="close" size={22} color="#334155" />
              </Pressable>
            </View>

            <View className="gap-3">
              <View className="flex-row items-center gap-2 rounded-xl border border-slate-200 px-3">
                <Ionicons name="mail-outline" size={18} color="#64748B" />
                <TextInput
                  value={email}
                  onChangeText={setEmail}
                  placeholder="Email"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                  keyboardType="email-address"
                  autoComplete="email"
                  className="flex-1 py-3 text-sm font-poppins text-slate-900"
                />
              </View>

              <View className="flex-row items-center gap-2 rounded-xl border border-slate-200 px-3">
                <Ionicons
                  name="lock-closed-outline"
                  size={18}
                  color="#64748B"
                />
                <TextInput
                  value={password}
                  onChangeText={setPassword}
                  placeholder="Password"
                  placeholderTextColor="#94A3B8"
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoComplete="password"
                  className="flex-1 py-3 text-sm font-poppins text-slate-900"
                />
                <Pressable
                  onPress={() => setShowPassword((s) => !s)}
                  accessibilityLabel="Toggle password visibility"
                  hitSlop={8}
                >
                  <Ionicons
                    name={showPassword ? "eye-off-outline" : "eye-outline"}
                    size={18}
                    color="#64748B"
                  />
                </Pressable>
              </View>
            </View>

            <Pressable
              onPress={handleLogin}
              disabled={!email || !password}
              className={`items-center rounded-xl py-3 active:opacity-80 ${
                email && password ? "bg-[#1E6F3D]" : "bg-slate-300"
              }`}
            >
              <Text className="text-base font-poppins-bold text-slate-100">
                Login
              </Text>
            </Pressable>
          </Animated.View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}
