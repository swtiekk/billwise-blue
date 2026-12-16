import React from "react";
import { Platform } from "react-native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { ScreenFade } from "../components/Motion";  
import type { RootStackParamList } from "./routes";

import SplashScreen from "../screens/auth/SplashScreen";
import LoginScreen from "../screens/auth/LoginScreen";
import SignupScreen from "../screens/auth/SignupScreen";
import GoogleOtpScreen from "../screens/auth/GoogleOtpScreen"; // ✅ Added import

import SetupHouseholdScreen from "../screens/setup/SetupHouseholdScreen";
import SetupIncomeScreen from "../screens/setup/SetupIncomeScreen";
import SetupBillsScreen from "../screens/setup/SetupBillsScreen";
import SetupRangesScreen from "../screens/setup/SetupRangesScreen";
import AnalysisScreen from "../screens/setup/AnalysisScreen";

import HomeScreen from "../screens/tabs/HomeScreen";
import BudgetScreen from "../screens/tabs/BudgetScreen";
import TipsScreen from "../screens/tabs/TipsScreen";
import ProfileScreen from "../screens/tabs/ProfileScreen";
import NotificationsScreen from "../screens/NotificationsScreen";
import ReportsScreen from "../screens/ReportsScreen";

import ScanBillScreen from "../screens/bills/ScanBillScreen";
import BillFormModal from "../screens/bills/BillFormModal";
import AddBillerScreen from "../screens/bills/AddBillerScreen";
import BillDetailScreen from "../screens/bills/BillDetailScreen";
import EditBillsScreen from "../screens/bills/EditBillsScreen";
import UpdateBillsScreen from "../screens/bills/UpdateBillsScreen";

import AboutScreen from "../screens/profile/AboutScreen";
import PrivacyScreen from "../screens/profile/PrivacyScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const TAB_ROUTES: string[] = ["Home", "Budget", "Tips", "Profile"];

export default function RootNavigator() {
  return (
    <Stack.Navigator
      initialRouteName="Splash"
      screenOptions={{ headerShown: false, animation: "slide_from_right" }}
      // Phones get native slide/fade transitions. A web browser doesn't run those, so there each screen fades in.
      // The four tabs are left out: only their content fades (inside each tab screen), so the bottom bar stays still.
      screenLayout={
        Platform.OS === "web"
          ? ({ route, children }) => (TAB_ROUTES.includes(route.name) ? children : <ScreenFade>{children}</ScreenFade>)
          : undefined
      }
    >
      {/* Entry + auth */}
      <Stack.Screen name="Splash" component={SplashScreen} options={{ animation: "fade" }} />
      <Stack.Screen name="Login" component={LoginScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="Signup" component={SignupScreen} />
      
      {/* ✅ Added Google OTP Screen */}
      <Stack.Screen name="GoogleOtp" component={GoogleOtpScreen} />

      {/* First-time setup wizard */}
      <Stack.Screen name="SetupHousehold" component={SetupHouseholdScreen} options={{ gestureEnabled: false }} />
      <Stack.Screen name="SetupIncome" component={SetupIncomeScreen} />
      <Stack.Screen name="SetupBills" component={SetupBillsScreen} />
      <Stack.Screen name="SetupRanges" component={SetupRangesScreen} />
      <Stack.Screen name="Analysis" component={AnalysisScreen} options={{ animation: "fade", gestureEnabled: false }} />

      {/* Tabs */}
      <Stack.Screen name="Home" component={HomeScreen} options={{ animation: "none", gestureEnabled: false }} />
      <Stack.Screen name="Budget" component={BudgetScreen} options={{ animation: "none", gestureEnabled: false }} />
      <Stack.Screen name="Tips" component={TipsScreen} options={{ animation: "none", gestureEnabled: false }} />
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ animation: "none", gestureEnabled: false }} />

      {/* Profile > Edit Setup: the same setup screens, opened with saved data */}
      <Stack.Screen name="UpdateBills" component={UpdateBillsScreen} />
      <Stack.Screen name="EditHousehold" component={SetupHouseholdScreen} />
      <Stack.Screen name="EditIncome" component={SetupIncomeScreen} />
      <Stack.Screen name="EditBills" component={EditBillsScreen} />
      <Stack.Screen name="EditRanges" component={SetupRangesScreen} />

      {/* Other */}
      <Stack.Screen name="About" component={AboutScreen} />
      <Stack.Screen name="Privacy" component={PrivacyScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Reports" component={ReportsScreen} />

      {/* Bill entry */}
      <Stack.Screen name="ScanBill" component={ScanBillScreen} options={{ animation: "slide_from_bottom" }} />
      <Stack.Screen name="BillDetail" component={BillDetailScreen} />
      <Stack.Screen name="AddBiller" component={AddBillerScreen} />
      <Stack.Screen name="BillForm" component={BillFormModal} options={{ animation: "slide_from_bottom" }} />
    </Stack.Navigator>
  );
}