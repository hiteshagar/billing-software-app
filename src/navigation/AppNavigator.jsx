import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import AsyncStorage from '@react-native-async-storage/async-storage';
import InvoiceListScreen from '../screens/InvoiceListScreen';
import CreateInvoiceScreen from '../screens/CreateInvoiceScreen';
import EditInvoiceScreen from '../screens/EditInvoiceScreen';
import ViewInvoiceScreen from '../screens/ViewInvoiceScreen';
import LoginScreen from '../screens/LoginScreen';

const Stack = createStackNavigator();

export default function AppNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(null); // null = loading

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem('employee_token');
      const expiry = await AsyncStorage.getItem('employee_token_expiry');
      if (token && expiry && Date.now() < parseInt(expiry, 10)) {
        setIsLoggedIn(true);
      } else {
        await AsyncStorage.multiRemove([
          'employee_token',
          'employee_data',
          'employee_token_expiry',
        ]);
        setIsLoggedIn(false);
      }
    } catch (e) {
      console.error('[Auth] checkAuth error:', e.message);
      setIsLoggedIn(false);
    }
  };

  const handleLogout = async () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign Out',
        style: 'destructive',
        onPress: async () => {
          await AsyncStorage.multiRemove([
            'employee_token',
            'employee_data',
            'employee_token_expiry',
          ]);
          setIsLoggedIn(false);
        },
      },
    ]);
  };

  // Show loading spinner while checking auth
  if (isLoggedIn === null) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#1a73e8" />
      </View>
    );
  }

  // Show login screen if not authenticated
  if (!isLoggedIn) {
    return <LoginScreen onLoginSuccess={() => setIsLoggedIn(true)} />;
  }

  // Show main app
  return (
    <NavigationContainer>
      <Stack.Navigator
        initialRouteName="InvoiceList"
        screenOptions={{
          headerStyle: { backgroundColor: '#1a73e8' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: 'bold', fontSize: 18 },
          cardStyle: { backgroundColor: '#f5f5f5' },
        }}
      >
        <Stack.Screen
          name="InvoiceList"
          component={InvoiceListScreen}
          options={{
            title: 'Invoices - OM SHREE TEXTILES',
            headerRight: () => (
              <View style={{ marginRight: 12 }}>
                <LogoutButton onLogout={handleLogout} />
              </View>
            ),
          }}
        />
        <Stack.Screen
          name="CreateInvoice"
          component={CreateInvoiceScreen}
          options={{ title: 'New Invoice' }}
        />
        <Stack.Screen
          name="EditInvoice"
          component={EditInvoiceScreen}
          options={{ title: 'Edit Invoice' }}
        />
        <Stack.Screen
          name="ViewInvoice"
          component={ViewInvoiceScreen}
          options={{ title: 'Invoice Detail' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

function LogoutButton({ onLogout }) {
  return (
    <TouchableOpacity onPress={onLogout} style={{ paddingHorizontal: 4 }}>
      <Text style={{ color: '#fff', fontSize: 14, fontWeight: '500' }}>Sign Out</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f0f2f5',
  },
});
