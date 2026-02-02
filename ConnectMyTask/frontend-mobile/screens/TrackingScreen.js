import React, { useEffect, useState, useContext } from 'react';
import { View, StyleSheet, Text, TouchableOpacity } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { SocketContext } from '../contexts/SocketContext';
import { useQuery } from 'react-query';
import { api } from '../services/api';

export default function TrackingScreen({ route }) {
  const { taskId } = route.params || {};
  const { socket } = useContext(SocketContext);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [routePath, setRoutePath] = useState([]);

  // Fetch initial task location
  const { data: taskData } = useQuery(
    ['task', taskId],
    () => api.get(`/tasks/${taskId}`),
    { enabled: !!taskId }
  );

  // Real-time tracking via WebSocket
  useEffect(() => {
    if (!socket || !taskId) return;

    socket.emit('join-tracking', taskId);
    
    socket.on('location-update', (data) => {
      if (data.taskId === taskId) {
        setCurrentLocation(data);
        setRoutePath(prev => [...prev, {
          latitude: data.latitude,
          longitude: data.longitude
        }]);
      }
    });

    return () => {
      socket.off('location-update');
    };
  }, [socket, taskId]);

  // Get current device location for provider
  const updateProviderLocation = () => {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude, longitude } = position.coords;
        const locationData = {
          taskId,
          latitude,
          longitude,
          accuracy: position.coords.accuracy,
          timestamp: new Date().toISOString()
        };
        
        // Send to backend
        api.post('/tracking/update', locationData);
        
        // Send via WebSocket
        if (socket) {
          socket.emit('location-update', locationData);
        }
      },
      (error) => console.error('Location error:', error),
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 }
    );
  };

  return (
    <View style={styles.container}>
      <MapView
        style={styles.map}
        initialRegion={{
          latitude: taskData?.latitude || 10.762622,
          longitude: taskData?.longitude || 106.660172,
          latitudeDelta: 0.0922,
          longitudeDelta: 0.0421,
        }}
      >
        {/* Task Location Marker */}
        {taskData && (
          <Marker
            coordinate={{
              latitude: taskData.latitude,
              longitude: taskData.longitude
            }}
            title="Task Location"
            pinColor="blue"
          />
        )}

        {/* Provider Location Marker */}
        {currentLocation && (
          <Marker
            coordinate={{
              latitude: currentLocation.latitude,
              longitude: currentLocation.longitude
            }}
            title="Provider"
            pinColor="green"
          />
        )}

        {/* Route Path */}
        {routePath.length > 1 && (
          <Polyline
            coordinates={routePath}
            strokeColor="#2563EB"
            strokeWidth={4}
          />
        )}
      </MapView>

      <View style={styles.controls}>
        <TouchableOpacity 
          style={styles.updateButton}
          onPress={updateProviderLocation}
        >
          <Text style={styles.buttonText}>Update My Location</Text>
        </TouchableOpacity>

        {currentLocation && (
          <View style={styles.infoCard}>
            <Text style={styles.infoTitle}>Current Status</Text>
            <Text style={styles.infoText}>
              Distance to task: {currentLocation.distanceFromTask || 'N/A'} km
            </Text>
            <Text style={styles.infoText}>
              Accuracy: {currentLocation.accuracy?.toFixed(2) || 'N/A'} meters
            </Text>
            <Text style={[
              styles.verificationText,
              { color: currentLocation.isAtLocation ? 'green' : 'orange' }
            ]}>
              {currentLocation.isAtLocation ? '✓ At Location' : '→ En Route'}
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  map: {
    flex: 1,
  },
  controls: {
    position: 'absolute',
    bottom: 20,
    left: 20,
    right: 20,
  },
  updateButton: {
    backgroundColor: '#2563EB',
    padding: 16,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  infoCard: {
    backgroundColor: 'white',
    padding: 16,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#1F2937',
  },
  infoText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  verificationText: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 8,
  },
});