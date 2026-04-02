import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { ActivityIndicator, View } from 'react-native';
import AppNavigator from './navigation/AppNavigator';
import { getStoredToken, getStoredUser } from './services/api';

export default function App() {
  const [initialRoute, setInitialRoute] = useState(null);

  useEffect(() => {
    (async () => {
      const token = await getStoredToken();
      if (!token) {
        setInitialRoute('RoleSelection');
        return;
      }
      const user = await getStoredUser();
      if (user?.role === 'admin') {
        setInitialRoute('AdminDashboard');
      } else if (user?.role === 'hospital') {
        setInitialRoute('HospitalDashboard');
      } else {
        setInitialRoute('UserDashboard');
      }
    })();
  }, []);

  if (!initialRoute) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color="#E53935" />
      </View>
    );
  }

  return (
    <NavigationContainer>
      <AppNavigator initialRouteName={initialRoute} />
    </NavigationContainer>
  );
}

