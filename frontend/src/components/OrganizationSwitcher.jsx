import React, { useState, useEffect, useRef } from 'react';
import { useOrganization } from '../contexts/OrganizationContext';
import { Building2, ChevronDown, Check, Plus, Loader2 } from 'lucide-react';

const OrganizationSwitcher = () => {
  const {
    organizations,
    currentOrganization,
    loading,
    switchOrganization,
  } = useOrganization();

  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSwitch = (orgId) => {
    switchOrganization(orgId);
    setIsOpen(false);
  };

  // Get role badge color
  const getRoleBadgeColor = (role) => {
    switch (role) {
      case 'owner':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      case 'admin':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200';
      case 'member':
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
      case 'viewer':
        return 'bg-slate-100 text-slate-800 dark:bg-slate-700 dark:text-slate-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-700 dark:text-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-lg">
        <Loader2 className="h-4 w-4 animate-spin text-slate-600 dark:text-slate-400" />
        <span className="text-sm text-slate-600 dark:text-slate-400">Loading...</span>
      </div>
    );
  }

  if (organizations.length === 0) {
    return (
      <a
        href="/organizations"
        className="flex items-center gap-2 px-3 py-2 bg-blue-50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
      >
        <Plus className="h-4 w-4" />
        <span className="text-sm font-medium">Create Organization</span>
      </a>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      {/* Trigger Button */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors min-w-[200px]"
      >
        <Building2 className="h-4 w-4 text-slate-600 dark:text-slate-400" />
        <div className="flex-1 text-left">
          <div className="text-sm font-medium text-slate-900 dark:text-white truncate">
            {currentOrganization?.name || 'Select Organization'}
          </div>
          {currentOrganization?.user_role && (
            <div className="text-xs text-slate-500 dark:text-slate-400 capitalize">
              {currentOrganization.user_role}
            </div>
          )}
        </div>
        <ChevronDown
          className={`h-4 w-4 text-slate-600 dark:text-slate-400 transition-transform ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Dropdown Menu */}
      {isOpen && (
        <div className="absolute top-full left-0 mt-2 w-full min-w-[280px] bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 z-50 max-h-[400px] overflow-y-auto">
          {/* Header */}
          <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-700">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Switch Organization
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {organizations.length} organization{organizations.length !== 1 ? 's' : ''} available
            </p>
          </div>

          {/* Organizations List */}
          <div className="py-2">
            {organizations.map((org) => (
              <button
                key={org.id}
                onClick={() => handleSwitch(org.id)}
                className={`w-full px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors ${
                  currentOrganization?.id === org.id ? 'bg-blue-50 dark:bg-blue-900/20' : ''
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex-1 min-w-0">
                    {/* Organization Name */}
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {org.name}
                      </span>
                      {currentOrganization?.id === org.id && (
                        <Check className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0" />
                      )}
                    </div>

                    {/* Organization Details */}
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* Role Badge */}
                      <span
                        className={`text-xs px-2 py-0.5 rounded-full font-medium capitalize ${getRoleBadgeColor(
                          org.user_role
                        )}`}
                      >
                        {org.user_role}
                      </span>

                      {/* Member Count */}
                      {org.member_count !== undefined && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          {org.member_count} member{org.member_count !== 1 ? 's' : ''}
                        </span>
                      )}
                    </div>

                    {/* Description (if available) */}
                    {org.description && (
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                        {org.description}
                      </p>
                    )}
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Footer - Manage Organizations Link */}
          <div className="px-4 py-3 border-t border-slate-200 dark:border-slate-700">
            <a
              href="/organizations"
              className="flex items-center gap-2 text-sm font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
              onClick={() => setIsOpen(false)}
            >
              <Building2 className="h-4 w-4" />
              Manage Organizations
            </a>
          </div>
        </div>
      )}
    </div>
  );
};

export default OrganizationSwitcher;
