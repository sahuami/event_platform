import React, { createContext, useContext, useEffect, useState } from 'react';
import type { AdminUser, Organization } from '../types';
import { api } from '../utils/api';

interface AuthContextValue {
  organization: Organization | null;
  admin: AdminUser | null;
  loadingOrg: boolean;
  loadingAdmin: boolean;
  setOrgSession: (token: string, org: Organization) => void;
  updateOrgData: (org: Organization) => void;
  logoutOrg: () => void;
  setAdminSession: (token: string, admin: AdminUser) => void;
  logoutAdmin: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [organization, setOrganization] = useState<Organization | null>(null);
  const [admin, setAdmin] = useState<AdminUser | null>(null);
  const [loadingOrg, setLoadingOrg] = useState(true);
  const [loadingAdmin, setLoadingAdmin] = useState(true);

  useEffect(() => {
    const orgToken = localStorage.getItem('eventdesk_org_token');
    if (orgToken) {
      api
        .get('/auth/me')
        .then((res) => setOrganization(res.data.data.organization))
        .catch(() => {
          localStorage.removeItem('eventdesk_org_token');
          setOrganization(null);
        })
        .finally(() => setLoadingOrg(false));
    } else {
      setLoadingOrg(false);
    }

    const adminToken = localStorage.getItem('eventdesk_admin_token');
    if (adminToken) {
      api
        .get('/admin/me')
        .then((res) => setAdmin(res.data.data.admin))
        .catch(() => {
          localStorage.removeItem('eventdesk_admin_token');
          setAdmin(null);
        })
        .finally(() => setLoadingAdmin(false));
    } else {
      setLoadingAdmin(false);
    }
  }, []);

  const setOrgSession = (token: string, org: Organization) => {
    localStorage.setItem('eventdesk_org_token', token);
    setOrganization(org);
  };

  const updateOrgData = (org: Organization) => {
    setOrganization(org);
  };

  const logoutOrg = () => {
    localStorage.removeItem('eventdesk_org_token');
    setOrganization(null);
  };

  const setAdminSession = (token: string, adminUser: AdminUser) => {
    localStorage.setItem('eventdesk_admin_token', token);
    setAdmin(adminUser);
  };

  const logoutAdmin = () => {
    localStorage.removeItem('eventdesk_admin_token');
    setAdmin(null);
  };

  return (
    <AuthContext.Provider
      value={{
        organization,
        admin,
        loadingOrg,
        loadingAdmin,
        setOrgSession,
        updateOrgData,
        logoutOrg,
        setAdminSession,
        logoutAdmin,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
