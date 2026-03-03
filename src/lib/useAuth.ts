import { useCallback, useSyncExternalStore } from 'react';
import { auth, ACCOUNTS } from './auth';
import type { Account, AccountRole } from './auth';

const NO_PERMS: Account['permissions'] = {
  canBan: false, canPermaBan: false, canManagePlayers: false, canResetServer: false, canFullWipe: false,
  canManageWhitelist: false, canApproveWhitelist: false, canManageIncidents: false, canManageShifts: false,
  canManageTemplates: false, canSendDiscord: false, canExportDB: false, canImportDB: false, canViewAllData: false,
  canEditServerConfig: false, canManageAccounts: false, canManageDepartments: false, canViewAuditLog: false,
  canPostAnnouncements: false,
};

export function useAuth() {
  const subscribe = useCallback((cb: () => void) => auth.subscribe(cb), []);
  const getSnapshot = useCallback(() => auth.getCurrentAccount()?.id || null, []);
  const currentId = useSyncExternalStore(subscribe, getSnapshot);
  const account = currentId ? ACCOUNTS.find(a => a.id === currentId) || null : null;

  return {
    account,
    isLoggedIn: !!account,
    username: account?.username || 'Unknown',
    displayName: account?.displayName || 'Unknown',
    role: (account?.role || 'Trial Mod') as AccountRole,
    avatar: account?.avatar || '?',
    color: account?.color || 'from-gray-500 to-gray-700',
    permissions: account?.permissions || NO_PERMS,
    isOwner: account?.role === 'Owner',
    isAdmin: account?.role === 'Owner' || account?.role === 'Admin',
    login: (id: string, pin: string) => auth.login(id, pin),
    quickSwitch: (id: string) => auth.quickSwitch(id),
    logout: () => auth.logout(),
    allAccounts: ACCOUNTS,
    can: (perm: keyof Account['permissions']) => account?.permissions[perm] || false,
  };
}

export type { Account, AccountRole };
