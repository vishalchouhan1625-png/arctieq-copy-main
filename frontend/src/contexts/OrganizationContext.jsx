import React, { createContext, useState, useContext, useEffect } from 'react';
import { useAuth } from './AuthContext';

const OrganizationContext = createContext();

export const useOrganization = () => {
  const context = useContext(OrganizationContext);
  if (!context) {
    throw new Error('useOrganization must be used within an OrganizationProvider');
  }
  return context;
};

export const OrganizationProvider = ({ children }) => {
  const { isAuthenticated, user, token } = useAuth();
  const [organizations, setOrganizations] = useState([]);
  const [currentOrganization, setCurrentOrganization] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load user's organizations
  useEffect(() => {
    if (isAuthenticated && token) {
      loadOrganizations();
    } else {
      setOrganizations([]);
      setCurrentOrganization(null);
      setLoading(false);
    }
  }, [isAuthenticated, token]);

  // Load organizations from API
  const loadOrganizations = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch('http://localhost:8000/api/organizations', {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();

      if (data.success && data.organizations) {
        setOrganizations(data.organizations);

        // Set current organization from localStorage or first available
        const savedOrgId = localStorage.getItem('currentOrganizationId');
        if (savedOrgId) {
          const savedOrg = data.organizations.find(
            (org) => org.id === parseInt(savedOrgId)
          );
          if (savedOrg) {
            setCurrentOrganization(savedOrg);
          } else {
            // Saved org not found, use first
            setCurrentOrganization(data.organizations[0] || null);
          }
        } else {
          // No saved org, use first
          setCurrentOrganization(data.organizations[0] || null);
        }
      } else {
        setError(data.message || 'Failed to load organizations');
      }
    } catch (err) {
      console.error('Failed to load organizations:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  // Switch to a different organization
  const switchOrganization = (organizationId) => {
    const org = organizations.find((o) => o.id === organizationId);
    if (org) {
      setCurrentOrganization(org);
      localStorage.setItem('currentOrganizationId', organizationId.toString());
    }
  };

  // Get user's role in current organization
  const getCurrentUserRole = () => {
    if (!currentOrganization || !user) return null;
    return currentOrganization.user_role; // Assuming API returns this
  };

  // Check if user has permission in current organization
  const hasPermission = (requiredRole) => {
    const role = getCurrentUserRole();
    if (!role) return false;

    const roleHierarchy = { owner: 4, admin: 3, member: 2, viewer: 1 };
    const userLevel = roleHierarchy[role] || 0;
    const requiredLevel = roleHierarchy[requiredRole] || 0;

    return userLevel >= requiredLevel;
  };

  // Refresh organizations list
  const refreshOrganizations = async () => {
    await loadOrganizations();
  };

  // Create new organization and switch to it
  const createAndSwitchOrganization = async (newOrgData) => {
    try {
      const response = await fetch('http://localhost:8000/api/organizations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(newOrgData),
      });

      const data = await response.json();

      if (data.success && data.organization) {
        // Refresh organizations list
        await refreshOrganizations();
        // Switch to new organization
        switchOrganization(data.organization.id);
        return { success: true, organization: data.organization };
      } else {
        return { success: false, error: data.message || 'Failed to create organization' };
      }
    } catch (err) {
      console.error('Failed to create organization:', err);
      return { success: false, error: err.message };
    }
  };

  const value = {
    organizations,
    currentOrganization,
    loading,
    error,
    switchOrganization,
    getCurrentUserRole,
    hasPermission,
    refreshOrganizations,
    createAndSwitchOrganization,
  };

  return (
    <OrganizationContext.Provider value={value}>
      {children}
    </OrganizationContext.Provider>
  );
};
