// ═══════════════════════════════════════════════════════════
// Bricksville RP Admin Panel v2.0 — Auth System
// aodka = Server Owner (main account)
// ═══════════════════════════════════════════════════════════

const AUTH_KEY = 'bricksville_rp_auth_v2';

export type AccountRole = 'Owner' | 'Admin' | 'Moderator' | 'Trial Mod';

export interface Account {
  id: string;
  username: string;
  displayName: string;
  role: AccountRole;
  avatar: string;
  color: string;
  pin: string;
  department?: string;
  permissions: {
    canBan: boolean;
    canPermaBan: boolean;
    canManagePlayers: boolean;
    canResetServer: boolean;
    canFullWipe: boolean;
    canManageWhitelist: boolean;
    canApproveWhitelist: boolean;
    canManageIncidents: boolean;
    canManageShifts: boolean;
    canManageTemplates: boolean;
    canSendDiscord: boolean;
    canExportDB: boolean;
    canImportDB: boolean;
    canViewAllData: boolean;
    canEditServerConfig: boolean;
    canManageAccounts: boolean;
    canManageDepartments: boolean;
    canViewAuditLog: boolean;
    canPostAnnouncements: boolean;
  };
}

const ALL_TRUE: Account['permissions'] = {
  canBan: true, canPermaBan: true, canManagePlayers: true, canResetServer: true, canFullWipe: true,
  canManageWhitelist: true, canApproveWhitelist: true, canManageIncidents: true, canManageShifts: true,
  canManageTemplates: true, canSendDiscord: true, canExportDB: true, canImportDB: true, canViewAllData: true,
  canEditServerConfig: true, canManageAccounts: true, canManageDepartments: true, canViewAuditLog: true,
  canPostAnnouncements: true,
};

export const ACCOUNTS: Account[] = [
  {
    id: 'aodka', username: 'aodka', displayName: 'aodka', role: 'Owner',
    avatar: '👑', color: 'from-amber-500 to-orange-600', pin: '0000',
    permissions: { ...ALL_TRUE },
  },
  {
    id: 'jj45', username: 'jj45', displayName: 'jj45', role: 'Admin',
    avatar: '🛡️', color: 'from-purple-500 to-indigo-600', pin: '1234',
    permissions: {
      ...ALL_TRUE,
      canFullWipe: false, canImportDB: false, canEditServerConfig: false,
      canManageAccounts: false,
    },
  },
  {
    id: 'Mod_Phoenix', username: 'Mod_Phoenix', displayName: 'Mod_Phoenix', role: 'Moderator',
    avatar: '🔥', color: 'from-orange-500 to-red-600', pin: '5678',
    permissions: {
      canBan: true, canPermaBan: false, canManagePlayers: true, canResetServer: false, canFullWipe: false,
      canManageWhitelist: true, canApproveWhitelist: false, canManageIncidents: true, canManageShifts: true,
      canManageTemplates: true, canSendDiscord: true, canExportDB: false, canImportDB: false, canViewAllData: true,
      canEditServerConfig: false, canManageAccounts: false, canManageDepartments: false, canViewAuditLog: true,
      canPostAnnouncements: false,
    },
  },
  {
    id: 'Deputy_Cole', username: 'Deputy_Cole', displayName: 'Deputy Cole', role: 'Moderator',
    avatar: '🚔', color: 'from-blue-500 to-blue-700', pin: '9012', department: 'PD',
    permissions: {
      canBan: true, canPermaBan: false, canManagePlayers: true, canResetServer: false, canFullWipe: false,
      canManageWhitelist: false, canApproveWhitelist: false, canManageIncidents: true, canManageShifts: true,
      canManageTemplates: true, canSendDiscord: true, canExportDB: false, canImportDB: false, canViewAllData: true,
      canEditServerConfig: false, canManageAccounts: false, canManageDepartments: false, canViewAuditLog: false,
      canPostAnnouncements: false,
    },
  },
  {
    id: 'TrialMod_Sam', username: 'TrialMod_Sam', displayName: 'TrialMod Sam', role: 'Trial Mod',
    avatar: '🌱', color: 'from-emerald-500 to-green-700', pin: '3456',
    permissions: {
      canBan: false, canPermaBan: false, canManagePlayers: false, canResetServer: false, canFullWipe: false,
      canManageWhitelist: false, canApproveWhitelist: false, canManageIncidents: true, canManageShifts: true,
      canManageTemplates: false, canSendDiscord: false, canExportDB: false, canImportDB: false, canViewAllData: true,
      canEditServerConfig: false, canManageAccounts: false, canManageDepartments: false, canViewAuditLog: false,
      canPostAnnouncements: false,
    },
  },
];

class AuthManager {
  private listeners = new Set<() => void>();

  getCurrentAccount(): Account | null {
    try {
      const s = localStorage.getItem(AUTH_KEY);
      if (s) return ACCOUNTS.find(a => a.id === JSON.parse(s)) || null;
    } catch { /* */ }
    return null;
  }

  login(id: string, pin: string): { success: boolean; error?: string } {
    const acc = ACCOUNTS.find(a => a.id === id);
    if (!acc) return { success: false, error: 'Account not found' };
    if (acc.pin !== pin) return { success: false, error: 'Incorrect PIN' };
    localStorage.setItem(AUTH_KEY, JSON.stringify(id));
    this.notify();
    return { success: true };
  }

  quickSwitch(id: string) {
    const acc = ACCOUNTS.find(a => a.id === id);
    if (!acc) return false;
    localStorage.setItem(AUTH_KEY, JSON.stringify(id));
    this.notify();
    return true;
  }

  logout() { localStorage.removeItem(AUTH_KEY); this.notify(); }
  subscribe(fn: () => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  private notify() { this.listeners.forEach(fn => fn()); }
  hasPermission(perm: keyof Account['permissions']): boolean { return this.getCurrentAccount()?.permissions[perm] || false; }
  isOwner(): boolean { return this.getCurrentAccount()?.role === 'Owner'; }
}

export const auth = new AuthManager();

export function getRoleColor(role: AccountRole): string {
  switch (role) {
    case 'Owner': return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
    case 'Admin': return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
    case 'Moderator': return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
    case 'Trial Mod': return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  }
}

export function getRoleIcon(role: AccountRole): string {
  switch (role) {
    case 'Owner': return '👑';
    case 'Admin': return '🛡️';
    case 'Moderator': return '🔰';
    case 'Trial Mod': return '🌱';
  }
}
