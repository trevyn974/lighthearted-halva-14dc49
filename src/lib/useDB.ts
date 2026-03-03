import { useState, useEffect, useCallback, useSyncExternalStore } from 'react';
import { db } from './db';
import type { Player, Ban, Incident, AdminShift, WhitelistApp, Template, ActivityLog, ServerConfig, AuditEntry, Announcement, DepartmentInfo } from './db';

function useDBSync() {
  const subscribe = useCallback((cb: () => void) => db.subscribe(cb), []);
  const getSnapshot = useCallback(() => db.getDB()._version, []);
  return useSyncExternalStore(subscribe, getSnapshot);
}

export function usePlayers() {
  useDBSync();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const all = db.getPlayers();
  const filtered = all.filter(p => {
    if (filter === 'online' && p.status !== 'online') return false;
    if (filter === 'offline' && p.status !== 'offline') return false;
    if (filter === 'banned' && p.status !== 'banned') return false;
    if (search) { const q = search.toLowerCase(); return p.name.toLowerCase().includes(q) || p.steamId.includes(q) || p.role.toLowerCase().includes(q); }
    return true;
  });
  return {
    all, filtered, search, setSearch, filter, setFilter,
    add: (p: Omit<Player, 'id'>, actor?: string) => db.addPlayer(p, actor),
    update: (id: string, u: Partial<Player>, actor?: string) => db.updatePlayer(id, u, actor),
    remove: (id: string, actor?: string) => db.deletePlayer(id, actor),
    warn: (id: string, reason: string, actor?: string) => db.warnPlayer(id, reason, actor),
    counts: { all: all.length, online: all.filter(p => p.status === 'online').length, offline: all.filter(p => p.status === 'offline').length, banned: all.filter(p => p.status === 'banned').length },
  };
}

export function useBans() {
  useDBSync();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const all = db.getBans();
  const filtered = all.filter(b => {
    if (filter !== 'all' && b.status !== filter) return false;
    if (search) { const q = search.toLowerCase(); return b.playerName.toLowerCase().includes(q) || b.reason.toLowerCase().includes(q) || b.steamId.includes(q); }
    return true;
  });
  return {
    all, filtered, search, setSearch, filter, setFilter,
    add: (b: Omit<Ban, 'id'>, actor?: string) => db.addBan(b, actor),
    revoke: (id: string, actor?: string) => db.revokeBan(id, actor),
    reduce: (id: string, d: string, e: string, actor?: string) => db.reduceBan(id, d, e, actor),
    counts: { all: all.length, active: all.filter(b => b.status === 'active').length, expired: all.filter(b => b.status === 'expired').length, revoked: all.filter(b => b.status === 'revoked').length },
  };
}

export function useIncidents() {
  useDBSync();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const all = db.getIncidents();
  const filtered = all.filter(i => {
    if (filter !== 'all' && i.status !== filter) return false;
    if (search) { const q = search.toLowerCase(); return i.title.toLowerCase().includes(q) || i.category.toLowerCase().includes(q) || i.description.toLowerCase().includes(q); }
    return true;
  });
  return {
    all, filtered, search, setSearch, filter, setFilter,
    add: (i: Omit<Incident, 'id'>, actor?: string) => db.addIncident(i, actor),
    update: (id: string, u: Partial<Incident>, actor?: string) => db.updateIncident(id, u, actor),
    counts: { all: all.length, open: all.filter(i => i.status === 'open').length, investigating: all.filter(i => i.status === 'investigating').length, resolved: all.filter(i => i.status === 'resolved').length, closed: all.filter(i => i.status === 'closed').length },
  };
}

export function useShifts() {
  useDBSync();
  const [filter, setFilter] = useState('all');
  const all = db.getShifts();
  const filtered = filter === 'all' ? all : all.filter(s => s.status === filter);
  return {
    all, filtered, filter, setFilter,
    add: (s: Omit<AdminShift, 'id'>, actor?: string) => db.addShift(s, actor),
    update: (id: string, u: Partial<AdminShift>) => db.updateShift(id, u),
    counts: { all: all.length, active: all.filter(s => s.status === 'active').length, scheduled: all.filter(s => s.status === 'scheduled').length, completed: all.filter(s => s.status === 'completed').length },
  };
}

export function useWhitelist() {
  useDBSync();
  const [filter, setFilter] = useState('all');
  const all = db.getWhitelistApps();
  const filtered = filter === 'all' ? all : all.filter(w => w.status === filter);
  return {
    all, filtered, filter, setFilter,
    add: (w: Omit<WhitelistApp, 'id'>, actor?: string) => db.addWhitelistApp(w, actor),
    update: (id: string, u: Partial<WhitelistApp>, actor?: string) => db.updateWhitelistApp(id, u, actor),
    counts: { all: all.length, pending: all.filter(w => w.status === 'pending').length, interview: all.filter(w => w.status === 'interview').length, approved: all.filter(w => w.status === 'approved').length, denied: all.filter(w => w.status === 'denied').length },
  };
}

export function useTemplates() {
  useDBSync();
  const [search, setSearch] = useState('');
  const all = db.getTemplates();
  const filtered = search ? all.filter(t => t.name.toLowerCase().includes(search.toLowerCase()) || t.category.toLowerCase().includes(search.toLowerCase())) : all;
  return {
    all, filtered, search, setSearch,
    add: (t: Omit<Template, 'id'>, actor?: string) => db.addTemplate(t, actor),
    update: (id: string, u: Partial<Template>) => db.updateTemplate(id, u),
    remove: (id: string, actor?: string) => db.deleteTemplate(id, actor),
    use: (id: string) => db.useTemplate(id),
  };
}

export function useActivity(): ActivityLog[] {
  useDBSync();
  const [, setTick] = useState(0);
  useEffect(() => { const i = setInterval(() => setTick(t => t + 1), 30000); return () => clearInterval(i); }, []);
  return db.getActivities();
}

export function useAuditLog(): AuditEntry[] {
  useDBSync();
  return db.getAuditLog();
}

export function useAnnouncements() {
  useDBSync();
  const all = db.getAnnouncements();
  return {
    all,
    add: (a: Omit<Announcement, 'id'>) => db.addAnnouncement(a),
    remove: (id: string) => db.deleteAnnouncement(id),
  };
}

export function useDepartments() {
  useDBSync();
  const all = db.getDepartments();
  return {
    all,
    update: (id: string, u: Partial<DepartmentInfo>) => db.updateDepartment(id, u),
    add: (d: Omit<DepartmentInfo, 'id'>) => db.addDepartment(d),
  };
}

export function useStats() { useDBSync(); return db.getStats(); }

export function useServerConfig(): [ServerConfig, (u: Partial<ServerConfig>, actor?: string) => void] {
  useDBSync();
  return [db.getServerConfig(), (u, actor) => db.updateServerConfig(u, actor)];
}

export function useDBActions() {
  return {
    exportDB: () => db.exportDB(),
    importDB: (json: string, actor?: string) => db.importDB(json, actor),
    resetDB: () => db.resetDB(),
  };
}

export type { Player, Ban, Incident, AdminShift, WhitelistApp, Template, ActivityLog, ServerConfig, AuditEntry, Announcement, DepartmentInfo };
