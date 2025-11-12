import React, { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { io } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { useOrganization } from './OrganizationContext';

const SocketContext = createContext();

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};

export const SocketProvider = ({ children }) => {
  const { isAuthenticated, token } = useAuth();
  const { organizations } = useOrganization();
  const [socket, setSocket] = useState(null);
  const [connected, setConnected] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [events, setEvents] = useState([]);

  // Initialize socket connection
  useEffect(() => {
    if (!isAuthenticated || !token) {
      // Clean up existing connection
      if (socket) {
        socket.close();
        setSocket(null);
        setConnected(false);
        setAuthenticated(false);
      }
      return;
    }

    // Create new socket connection
    const newSocket = io('http://localhost:8000', {
      transports: ['websocket', 'polling'],
      auth: {
        token: token
      }
    });

    // Connection event handlers
    newSocket.on('connect', () => {
      console.log('✅ WebSocket connected:', newSocket.id);
      setConnected(true);

      // Authenticate after connection
      const orgIds = organizations.map(org => org.id);
      newSocket.emit('authenticate', {
        token: token,
        organization_ids: orgIds
      });
    });

    newSocket.on('disconnect', () => {
      console.log('❌ WebSocket disconnected');
      setConnected(false);
      setAuthenticated(false);
    });

    newSocket.on('authenticated', (data) => {
      console.log('🔐 WebSocket authenticated:', data);
      setAuthenticated(true);
    });

    newSocket.on('error', (error) => {
      console.error('❌ WebSocket error:', error);
    });

    newSocket.on('connect_error', (error) => {
      console.error('❌ WebSocket connection error:', error);
    });

    // Pong response for ping health check
    newSocket.on('pong', (data) => {
      console.log('🏓 Pong received:', data);
    });

    setSocket(newSocket);

    // Cleanup on unmount
    return () => {
      console.log('🔌 Closing WebSocket connection');
      newSocket.close();
    };
  }, [isAuthenticated, token]);

  // Re-authenticate when organizations change
  useEffect(() => {
    if (socket && connected && organizations.length > 0) {
      const orgIds = organizations.map(org => org.id);
      socket.emit('authenticate', {
        token: token,
        organization_ids: orgIds
      });
    }
  }, [organizations, socket, connected, token]);

  // Add event to history (for debugging/display)
  const addEvent = useCallback((eventName, data) => {
    setEvents(prev => [
      { eventName, data, timestamp: new Date().toISOString() },
      ...prev.slice(0, 49) // Keep last 50 events
    ]);
  }, []);

  // Subscribe to event
  const on = useCallback((eventName, handler) => {
    if (!socket) return;

    const wrappedHandler = (data) => {
      addEvent(eventName, data);
      handler(data);
    };

    socket.on(eventName, wrappedHandler);

    // Return cleanup function
    return () => {
      socket.off(eventName, wrappedHandler);
    };
  }, [socket, addEvent]);

  // Emit event
  const emit = useCallback((eventName, data) => {
    if (!socket) {
      console.warn('Socket not connected, cannot emit:', eventName);
      return;
    }
    socket.emit(eventName, data);
  }, [socket]);

  // Join organization room
  const joinOrganization = useCallback((organizationId) => {
    if (!socket || !connected) return;
    emit('join_organization', { organization_id: organizationId });
  }, [socket, connected, emit]);

  // Leave organization room
  const leaveOrganization = useCallback((organizationId) => {
    if (!socket || !connected) return;
    emit('leave_organization', { organization_id: organizationId });
  }, [socket, connected, emit]);

  // Ping server
  const ping = useCallback(() => {
    if (!socket || !connected) return;
    emit('ping', {});
  }, [socket, connected, emit]);

  const value = {
    socket,
    connected,
    authenticated,
    events,
    on,
    emit,
    joinOrganization,
    leaveOrganization,
    ping
  };

  return (
    <SocketContext.Provider value={value}>
      {children}
    </SocketContext.Provider>
  );
};
