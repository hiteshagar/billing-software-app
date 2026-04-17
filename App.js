/**
 * BillingApp - Invoice Management for OM SHREE TEXTILES
 * React Native CLI Android Tablet Application
 */

import 'react-native-get-random-values';
import React, { useEffect } from 'react';
import { StatusBar, LogBox } from 'react-native';
import AppNavigator from './src/navigation/AppNavigator';
import { startAutoSync } from './src/services/syncService';
import { getDB } from './src/database/db';

// Suppress known harmless warnings from third-party libraries
LogBox.ignoreLogs([
  'Non-serializable values were found in the navigation state',
  'VirtualizedLists should never be nested',
]);

export default function App() {
  useEffect(() => {
    // Initialize the SQLite database on app start
    getDB()
      .then(() => {
        console.log('[App] Database initialized successfully');
      })
      .catch((error) => {
        console.error('[App] Database initialization failed:', error);
      });

    // Start auto-sync: listens for network changes and syncs when connected
    const unsubscribe = startAutoSync((result) => {
      console.log('[App] Auto-sync result:', result);
    });

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);

  return (
    <>
      <StatusBar barStyle="light-content" backgroundColor="#1a73e8" />
      <AppNavigator />
    </>
  );
}
