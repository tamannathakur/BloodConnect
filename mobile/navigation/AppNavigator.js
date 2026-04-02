import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import RoleSelectionScreen from '../screens/RoleSelectionScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import HomeScreen from '../screens/HomeScreen';
import UserDashboardScreen from '../screens/UserDashboardScreen';
import HospitalDashboardScreen from '../screens/HospitalDashboardScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import NearbyRequestsScreen from '../screens/NearbyRequestsScreen';
import CreateRequestScreen from '../screens/CreateRequestScreen';
import DonorProfileScreen from '../screens/DonorProfileScreen';
import MyRequestsScreen from '../screens/MyRequestsScreen';
import BloodBankLocatorScreen from '../screens/BloodBankLocatorScreen';
import InventoryScreen from '../screens/InventoryScreen';
import HospitalDonorsScreen from '../screens/HospitalDonorsScreen';

const Stack = createNativeStackNavigator();

const headerOptions = {
  headerStyle: { backgroundColor: '#E53935' },
  headerTintColor: '#fff',
  headerTitleStyle: { fontWeight: '700' },
  headerBackTitleVisible: false,
};

export default function AppNavigator({ initialRouteName = 'RoleSelection' }) {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={headerOptions}
    >
      {/* Role selection */}
      <Stack.Screen name="RoleSelection" component={RoleSelectionScreen} options={{ headerShown: false }} />

      {/* User auth stack */}
      <Stack.Screen
        name="UserLogin"
        component={LoginScreen}
        initialParams={{ role: 'user' }}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="UserRegister"
        component={RegisterScreen}
        initialParams={{ role: 'user' }}
        options={{ headerShown: false }}
      />

      {/* Hospital auth stack */}
      <Stack.Screen
        name="HospitalLogin"
        component={LoginScreen}
        initialParams={{ role: 'hospital' }}
        options={{ headerShown: false }}
      />
      <Stack.Screen
        name="HospitalRegister"
        component={RegisterScreen}
        initialParams={{ role: 'hospital' }}
        options={{ headerShown: false }}
      />

      {/* Admin auth */}
      <Stack.Screen
        name="AdminLogin"
        component={LoginScreen}
        initialParams={{ role: 'admin' }}
        options={{ headerShown: false }}
      />

      {/* User flow */}
      <Stack.Screen name="Home" component={HomeScreen} options={{ headerShown: false }} />
      <Stack.Screen name="UserDashboard" component={UserDashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="NearbyRequests" component={NearbyRequestsScreen} options={{ title: 'Nearby Requests' }} />
      <Stack.Screen name="CreateRequest" component={CreateRequestScreen} options={{ title: 'New Request' }} />
      <Stack.Screen name="DonorProfile" component={DonorProfileScreen} options={{ title: 'My Donor Profile' }} />
      <Stack.Screen name="MyRequests" component={MyRequestsScreen} options={{ title: 'My Requests' }} />
      <Stack.Screen name="BloodBankLocator" component={BloodBankLocatorScreen} options={{ title: 'Blood Banks' }} />

      {/* Hospital flow */}
      <Stack.Screen name="HospitalDashboard" component={HospitalDashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Inventory" component={InventoryScreen} options={{ title: 'Blood Inventory' }} />
      <Stack.Screen name="HospitalDonors" component={HospitalDonorsScreen} options={{ title: 'Accepting Donors' }} />

      {/* Admin flow */}
      <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} options={{ headerShown: false }} />
    </Stack.Navigator>
  );
}
