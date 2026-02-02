import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { Provider as PaperProvider } from 'react-native-paper';
import { QueryClient, QueryClientProvider } from 'react-query';
import { SocketProvider } from './contexts/SocketContext';
import { AuthProvider } from './contexts/AuthContext';

// Screens
import LoginScreen from './screens/LoginScreen';
import HomeScreen from './screens/HomeScreen';
import TaskPostScreen from './screens/TaskPostScreen';
import TaskDetailScreen from './screens/TaskDetailScreen';
import TrackingScreen from './screens/TrackingScreen';
import ProfileScreen from './screens/ProfileScreen';

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();
const queryClient = new QueryClient();

function HomeTabs() {
  return (
    <Tab.Navigator screenOptions={{ headerShown: false }}>
      <Tab.Screen name="Tasks" component={HomeScreen} />
      <Tab.Screen name="Post" component={TaskPostScreen} />
      <Tab.Screen name="Tracking" component={TrackingScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PaperProvider>
        <AuthProvider>
          <SocketProvider>
            <NavigationContainer>
              <Stack.Navigator>
                <Stack.Screen 
                  name="Login" 
                  component={LoginScreen} 
                  options={{ headerShown: false }}
                />
                <Stack.Screen 
                  name="Main" 
                  component={HomeTabs} 
                  options={{ headerShown: false }}
                />
                <Stack.Screen 
                  name="TaskDetail" 
                  component={TaskDetailScreen} 
                  options={{ title: 'Task Details' }}
                />
              </Stack.Navigator>
            </NavigationContainer>
          </SocketProvider>
        </AuthProvider>
      </PaperProvider>
    </QueryClientProvider>
  );
}