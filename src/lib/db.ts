// ═══════════════════════════════════════════════════════════
// Bricksville RP Admin Panel v2.0 — Shared Real-Time DB
// localStorage + BroadcastChannel + Discord Webhook
// FRESH: No seed data — all empty by default
// ═══════════════════════════════════════════════════════════

import { discord } from './discord';

const DB_KEY = 'bricksville_rp_db_v2';
const CHANNEL_NAME = 'bricksville_sync_v2';

export interface Player {
  id: string;
  name: string;
  steamId: string;
  joinDate: string;
  lastSeen: string;
  playtime: string;
  warnings: number;
  bans: number;
  status: 'online' | 'offline' | 'banned';
  role: 'Civilian' | 'PD' | 'FD' | 'EMS' | 'DOT' | 'Admin' | 'Mod' | 'SWAT' | 'Dispatch';
  notes: string;
  whitelisted: boolean;
  department?: string;
  rank?: string;
  callsign?: string;
}

export interface Ban {
  id: string;
  playerName: string;
  steamId: string;
  reason: string;
  issuedBy: string;
  issuedDate: string;
  expiresDate: string | null;
  status: 'active' | 'expired' | 'appealed' | 'revoked';
  type: 'temp' | 'permanent';
  duration: string;
  evidence?: string;
  appealNotes?: string;
}

export interface Incident {
  id: string;
  title: string;
  description: string;
  involvedPlayers: string[];
  reportedBy: string;
  date: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'open' | 'investigating' | 'resolved' | 'closed';
  category: string;
  actionTaken: string;
  location?: string;
  evidence?: string;
}

export interface AdminShift {
  id: string;
  admin: string;
  date: string;
  startTime: string;
  endTime: string;
  duration: string;
  actionsCount: number;
  notes: string;
  status: 'completed' | 'active' | 'scheduled';
}

export interface WhitelistApp {
  id: string;
  playerName: string;
  steamId: string;
  discordTag: string;
  appliedDate: string;
  age: number;
  experience: string;
  whyJoin: string;
  rpScenario: string;
  status: 'pending' | 'approved' | 'denied' | 'interview';
  reviewedBy: string | null;
  reviewNotes?: string;
}

export interface Template {
  id: string;
  name: string;
  category: string;
  content: string;
  usageCount: number;
  lastUsed: string;
}

export interface ActivityLog {
  id: string;
  time: string;
  timestamp: number;
  action: string;
  detail: string;
  type: 'join' | 'leave' | 'ban' | 'warning' | 'whitelist' | 'incident' | 'shift' | 'update' | 'training' | 'unban' | 'reset' | 'template' | 'edit' | 'login' | 'config' | 'department' | 'announcement';
  actor?: string;
  discordSent?: boolean;
}

export interface AuditEntry {
  id: string;
  timestamp: number;
  actor: string;
  action: string;
  target: string;
  details: string;
  category: 'auth' | 'ban' | 'player' | 'incident' | 'whitelist' | 'shift' | 'template' | 'config' | 'data';
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  date: string;
  priority: 'low' | 'normal' | 'high' | 'urgent';
  pinned: boolean;
  readBy: string[];
}

export interface DepartmentInfo {
  id: string;
  name: string;
  abbr: string;
  color: string;
  icon: string;
  lead: string;
  memberCount: number;
  description: string;
  active: boolean;
}

export interface ServerConfig {
  version: string;
  password: string;
  maxPlayers: number;
  serverName: string;
  lastRestart: string;
  nextScheduledRestart: string;
  motd: string;
  maintenanceMode: boolean;
  scheduledRestarts: { time: string; type: string; status: string }[];
}

export interface Database {
  players: Player[];
  bans: Ban[];
  incidents: Incident[];
  adminShifts: AdminShift[];
  whitelistApps: WhitelistApp[];
  templates: Template[];
  activityLog: ActivityLog[];
  auditLog: AuditEntry[];
  announcements: Announcement[];
  departments: DepartmentInfo[];
  serverConfig: ServerConfig;
  _version: number;
  _createdAt: number;
}

// ─── Fresh Default (Empty) DB ───
function getDefaultDB(): Database {
  return {
    _version: 1,
    _createdAt: Date.now(),
    serverConfig: {
      version: '2.0.0',
      password: 'Code3',
      maxPlayers: 32,
      serverName: 'Bricksville RP',
      lastRestart: new Date().toISOString(),
      nextScheduledRestart: new Date(Date.now() + 3600000 * 12).toISOString(),
      motd: 'Welcome to Bricksville RP! Follow all server guidelines. Have fun and RP responsibly!',
      maintenanceMode: false,
      scheduledRestarts: [
        { time: 'Daily 04:00 AM', type: 'Auto Soft Reset', status: 'active' },
        { time: 'Weekly Sunday 03:00 AM', type: 'Auto Hard Reset', status: 'active' },
      ],
    },
    players: [],
    bans: [],
    incidents: [],
    adminShifts: [],
    whitelistApps: [],
    templates: [],
    activityLog: [],
    auditLog: [],
    announcements: [],
    departments: [
      { id: 'PD', name: 'Police Department', abbr: 'PD', color: '#3b82f6', icon: '🚔', lead: 'Unassigned', memberCount: 0, description: 'Law enforcement and patrol', active: true },
      { id: 'FD', name: 'Fire Department', abbr: 'FD', color: '#ef4444', icon: '🚒', lead: 'Unassigned', memberCount: 0, description: 'Fire response and rescue', active: true },
      { id: 'EMS', name: 'Emergency Medical', abbr: 'EMS', color: '#10b981', icon: '🚑', lead: 'Unassigned', memberCount: 0, description: 'Medical response and transport', active: true },
      { id: 'DOT', name: 'Dept. of Transportation', abbr: 'DOT', color: '#f59e0b', icon: '🚧', lead: 'Unassigned', memberCount: 0, description: 'Road maintenance and traffic', active: true },
      { id: 'SWAT', name: 'SWAT Team', abbr: 'SWAT', color: '#6366f1', icon: '🛡️', lead: 'Unassigned', memberCount: 0, description: 'Special weapons and tactics', active: true },
      { id: 'DISPATCH', name: 'Dispatch Center', abbr: 'DSP', color: '#8b5cf6', icon: '📡', lead: 'Unassigned', memberCount: 0, description: 'Emergency dispatch coordination', active: true },
    ],
  };
}

// ─── Database Class ───
class BricksvilleDB {
  private channel: BroadcastChannel | null = null;
  private listeners: Set<() => void> = new Set();

  constructor() {
    try {
      this.channel = new BroadcastChannel(CHANNEL_NAME);
      this.channel.onmessage = () => this.notifyListeners();
    } catch { /* unsupported */ }
  }

  private notifyListeners() { this.listeners.forEach(fn => fn()); }

  private broadcast() {
    try { this.channel?.postMessage({ type: 'sync', t: Date.now() }); } catch { /* */ }
    this.notifyListeners();
  }

  subscribe(fn: () => void) { this.listeners.add(fn); return () => this.listeners.delete(fn); }

  getDB(): Database {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        // Ensure new fields exist
        if (!parsed.auditLog) parsed.auditLog = [];
        if (!parsed.announcements) parsed.announcements = [];
        if (!parsed.departments) parsed.departments = getDefaultDB().departments;
        if (!parsed.serverConfig.motd) parsed.serverConfig.motd = '';
        if (parsed.serverConfig.maintenanceMode === undefined) parsed.serverConfig.maintenanceMode = false;
        return parsed;
      }
    } catch { /* */ }
    const fresh = getDefaultDB();
    this.saveDB(fresh);
    return fresh;
  }

  private saveDB(d: Database) {
    d._version = (d._version || 0) + 1;
    localStorage.setItem(DB_KEY, JSON.stringify(d));
    this.broadcast();
  }

  resetDB() {
    const fresh = getDefaultDB();
    this.saveDB(fresh);
    discord.serverReset({ type: 'Full Database Wipe', performedBy: 'System' });
    return fresh;
  }

  // ─── Audit Log ───
  private addAudit(actor: string, action: string, target: string, details: string, category: AuditEntry['category']) {
    const d = this.getDB();
    const id = `AUD${Date.now()}`;
    d.auditLog.unshift({ id, timestamp: Date.now(), actor, action, target, details, category });
    if (d.auditLog.length > 500) d.auditLog = d.auditLog.slice(0, 500);
    this.saveDB(d);
  }

  getAuditLog(): AuditEntry[] { return this.getDB().auditLog; }

  // ─── Activity Log ───
  addActivity(action: string, detail: string, type: ActivityLog['type'], actor?: string, discordSent = false) {
    const d = this.getDB();
    const id = `A${Date.now()}`;
    d.activityLog.unshift({ id, time: 'Just now', timestamp: Date.now(), action, detail, type, actor, discordSent });
    if (d.activityLog.length > 200) d.activityLog = d.activityLog.slice(0, 200);
    this.saveDB(d);
  }

  getActivities(): ActivityLog[] {
    return this.getDB().activityLog.map(a => ({ ...a, time: this.relTime(a.timestamp) }));
  }

  private relTime(ts: number): string {
    const d = Date.now() - ts;
    const m = Math.floor(d / 60000);
    if (m < 1) return 'Just now';
    if (m < 60) return `${m}m ago`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h ago`;
    return `${Math.floor(h / 24)}d ago`;
  }

  // ─── Announcements ───
  getAnnouncements(): Announcement[] { return this.getDB().announcements; }

  addAnnouncement(a: Omit<Announcement, 'id'>): Announcement {
    const d = this.getDB();
    const id = `ANN${Date.now()}`;
    const entry = { ...a, id };
    d.announcements.unshift(entry);
    this.saveDB(d);
    this.addActivity('Announcement posted', a.title, 'announcement', a.author, true);
    this.addAudit(a.author, 'Created announcement', a.title, a.content.substring(0, 100), 'config');
    discord.custom(`📢 ${a.title}`, a.content.substring(0, 2000), a.priority === 'urgent' ? 'red' : a.priority === 'high' ? 'amber' : 'brand');
    return entry;
  }

  deleteAnnouncement(id: string) {
    const d = this.getDB();
    d.announcements = d.announcements.filter(a => a.id !== id);
    this.saveDB(d);
  }

  // ─── Departments ───
  getDepartments(): DepartmentInfo[] { return this.getDB().departments; }

  updateDepartment(id: string, updates: Partial<DepartmentInfo>) {
    const d = this.getDB();
    const idx = d.departments.findIndex(dep => dep.id === id);
    if (idx !== -1) {
      d.departments[idx] = { ...d.departments[idx], ...updates };
      this.saveDB(d);
    }
    return d.departments[idx];
  }

  addDepartment(dept: Omit<DepartmentInfo, 'id'>): DepartmentInfo {
    const d = this.getDB();
    const id = dept.abbr.toUpperCase();
    const entry = { ...dept, id };
    d.departments.push(entry);
    this.saveDB(d);
    this.addActivity('Department created', dept.name, 'department', undefined, true);
    discord.custom('🏛️ New Department', `**${dept.name}** (${dept.abbr}) has been created.`, 'brand');
    return entry;
  }

  // ─── Players ───
  getPlayers(): Player[] { return this.getDB().players; }

  addPlayer(p: Omit<Player, 'id'>, actor?: string): Player {
    const d = this.getDB();
    const id = `P${String(d.players.length + 1).padStart(3, '0')}`;
    const entry = { ...p, id };
    d.players.push(entry);
    this.saveDB(d);
    this.addActivity('Player added', `${p.name} added to records`, 'edit', actor, true);
    this.addAudit(actor || 'System', 'Added player', p.name, `Role: ${p.role}, Steam: ${p.steamId}`, 'player');
    discord.playerAdded({ name: p.name, role: p.role, steamId: p.steamId });
    return entry;
  }

  updatePlayer(id: string, updates: Partial<Player>, actor?: string) {
    const d = this.getDB();
    const idx = d.players.findIndex(p => p.id === id);
    if (idx !== -1) {
      const old = d.players[idx];
      d.players[idx] = { ...old, ...updates };
      this.saveDB(d);
      const changes = Object.keys(updates).join(', ');
      this.addActivity('Player updated', `${d.players[idx].name} → ${changes}`, 'edit', actor, true);
      this.addAudit(actor || 'System', 'Updated player', d.players[idx].name, changes, 'player');
      discord.playerUpdated({ name: d.players[idx].name, changes });
    }
    return d.players[idx];
  }

  deletePlayer(id: string, actor?: string) {
    const d = this.getDB();
    const p = d.players.find(pl => pl.id === id);
    d.players = d.players.filter(pl => pl.id !== id);
    this.saveDB(d);
    if (p) {
      this.addActivity('Player removed', p.name, 'edit', actor, true);
      this.addAudit(actor || 'System', 'Removed player', p.name, '', 'player');
      discord.playerRemoved({ name: p.name });
    }
  }

  warnPlayer(id: string, reason: string, actor?: string) {
    const d = this.getDB();
    const p = d.players.find(pl => pl.id === id);
    if (p) {
      p.warnings += 1;
      this.saveDB(d);
      this.addActivity('Warning issued', `${p.name}: ${reason}`, 'warning', actor, true);
      this.addAudit(actor || 'System', 'Warned player', p.name, reason, 'player');
      discord.playerWarned({ name: p.name, reason, totalWarnings: p.warnings, warnedBy: actor });
    }
    return p;
  }

  // ─── Bans ───
  getBans(): Ban[] { return this.getDB().bans; }

  addBan(b: Omit<Ban, 'id'>, actor?: string): Ban {
    const d = this.getDB();
    const id = `B${String(d.bans.length + 1).padStart(3, '0')}`;
    const entry = { ...b, id };
    d.bans.push(entry);
    const p = d.players.find(pl => pl.name === b.playerName || pl.steamId === b.steamId);
    if (p) { p.status = 'banned'; p.bans += 1; }
    this.saveDB(d);
    this.addActivity('Ban issued', `${b.playerName}: ${b.reason.substring(0, 60)}`, 'ban', actor, true);
    this.addAudit(actor || b.issuedBy, 'Issued ban', b.playerName, `${b.type} - ${b.duration}: ${b.reason}`, 'ban');
    discord.banIssued({ playerName: b.playerName, steamId: b.steamId, reason: b.reason, issuedBy: b.issuedBy, type: b.type, duration: b.duration });
    return entry;
  }

  revokeBan(id: string, actor?: string) {
    const d = this.getDB();
    const b = d.bans.find(ban => ban.id === id);
    if (b) {
      b.status = 'revoked';
      const hasOther = d.bans.some(ban => ban.steamId === b.steamId && ban.id !== id && ban.status === 'active');
      const p = d.players.find(pl => pl.steamId === b.steamId);
      if (p && !hasOther) p.status = 'offline';
      this.saveDB(d);
      this.addActivity('Ban revoked', b.playerName, 'unban', actor, true);
      this.addAudit(actor || 'System', 'Revoked ban', b.playerName, '', 'ban');
      discord.banRevoked({ playerName: b.playerName, steamId: b.steamId, revokedBy: actor });
    }
    return b;
  }

  reduceBan(id: string, newDuration: string, newExpiry: string, actor?: string) {
    const d = this.getDB();
    const b = d.bans.find(ban => ban.id === id);
    if (b) {
      b.duration = newDuration; b.expiresDate = newExpiry; b.type = 'temp';
      this.saveDB(d);
      this.addActivity('Ban reduced', `${b.playerName} → ${newDuration}`, 'edit', actor, true);
      this.addAudit(actor || 'System', 'Reduced ban', b.playerName, `New: ${newDuration}`, 'ban');
      discord.banReduced({ playerName: b.playerName, newDuration, reducedBy: actor });
    }
    return b;
  }

  // ─── Incidents ───
  getIncidents(): Incident[] { return this.getDB().incidents; }

  addIncident(i: Omit<Incident, 'id'>, actor?: string): Incident {
    const d = this.getDB();
    const id = `INC${String(d.incidents.length + 1).padStart(3, '0')}`;
    const entry = { ...i, id };
    d.incidents.push(entry);
    this.saveDB(d);
    this.addActivity('Incident reported', i.title, 'incident', actor, true);
    this.addAudit(actor || i.reportedBy, 'Created incident', i.title, `${i.severity} - ${i.category}`, 'incident');
    discord.incidentCreated({ id, title: i.title, severity: i.severity, category: i.category, reportedBy: i.reportedBy, involvedPlayers: i.involvedPlayers, description: i.description });
    return entry;
  }

  updateIncident(id: string, updates: Partial<Incident>, actor?: string) {
    const d = this.getDB();
    const idx = d.incidents.findIndex(i => i.id === id);
    if (idx !== -1) {
      d.incidents[idx] = { ...d.incidents[idx], ...updates };
      this.saveDB(d);
      this.addActivity('Incident updated', `${d.incidents[idx].title} → ${updates.status || 'updated'}`, 'incident', actor, true);
      if (updates.status) {
        this.addAudit(actor || 'System', 'Updated incident', d.incidents[idx].title, `Status: ${updates.status}`, 'incident');
        discord.incidentUpdated({ id, title: d.incidents[idx].title, newStatus: updates.status, updatedBy: actor });
      }
    }
    return d.incidents[idx];
  }

  // ─── Admin Shifts ───
  getShifts(): AdminShift[] { return this.getDB().adminShifts; }

  addShift(s: Omit<AdminShift, 'id'>, actor?: string): AdminShift {
    const d = this.getDB();
    const id = `S${String(d.adminShifts.length + 1).padStart(3, '0')}`;
    const entry = { ...s, id };
    d.adminShifts.push(entry);
    this.saveDB(d);
    this.addActivity('Shift logged', `${s.admin} - ${s.date} (${s.duration})`, 'shift', actor, true);
    this.addAudit(actor || s.admin, 'Logged shift', s.admin, `${s.date} ${s.startTime}-${s.endTime}`, 'shift');
    discord.shiftLogged({ admin: s.admin, date: s.date, duration: s.duration, startTime: s.startTime, endTime: s.endTime, status: s.status, notes: s.notes });
    return entry;
  }

  updateShift(id: string, updates: Partial<AdminShift>) {
    const d = this.getDB();
    const idx = d.adminShifts.findIndex(s => s.id === id);
    if (idx !== -1) { d.adminShifts[idx] = { ...d.adminShifts[idx], ...updates }; this.saveDB(d); }
    return d.adminShifts[idx];
  }

  // ─── Whitelist ───
  getWhitelistApps(): WhitelistApp[] { return this.getDB().whitelistApps; }

  addWhitelistApp(w: Omit<WhitelistApp, 'id'>, actor?: string): WhitelistApp {
    const d = this.getDB();
    const id = `WL${String(d.whitelistApps.length + 1).padStart(3, '0')}`;
    const entry = { ...w, id };
    d.whitelistApps.push(entry);
    this.saveDB(d);
    this.addActivity('Whitelist application', `${w.playerName} submitted`, 'whitelist', actor, true);
    this.addAudit(actor || 'System', 'Whitelist submitted', w.playerName, '', 'whitelist');
    discord.whitelistSubmitted({ playerName: w.playerName, discordTag: w.discordTag, age: w.age });
    return entry;
  }

  updateWhitelistApp(id: string, updates: Partial<WhitelistApp>, actor?: string) {
    const d = this.getDB();
    const idx = d.whitelistApps.findIndex(w => w.id === id);
    if (idx !== -1) {
      d.whitelistApps[idx] = { ...d.whitelistApps[idx], ...updates };
      const app = d.whitelistApps[idx];
      const reviewer = updates.reviewedBy || actor || 'Admin';

      if (updates.status === 'approved') {
        this.addActivity('Whitelist approved', app.playerName, 'whitelist', actor, true);
        this.addAudit(reviewer, 'Approved whitelist', app.playerName, '', 'whitelist');
        discord.whitelistApproved({ playerName: app.playerName, reviewedBy: reviewer });
        if (!d.players.find(p => p.steamId === app.steamId)) {
          const pid = `P${String(d.players.length + 1).padStart(3, '0')}`;
          d.players.push({
            id: pid, name: app.playerName, steamId: app.steamId,
            joinDate: new Date().toISOString().split('T')[0], lastSeen: 'Never', playtime: '0h',
            warnings: 0, bans: 0, status: 'offline', role: 'Civilian',
            notes: `Whitelisted by ${reviewer}.`, whitelisted: true,
          });
        }
      } else if (updates.status === 'denied') {
        this.addActivity('Whitelist denied', app.playerName, 'whitelist', actor, true);
        this.addAudit(reviewer, 'Denied whitelist', app.playerName, updates.reviewNotes || '', 'whitelist');
        discord.whitelistDenied({ playerName: app.playerName, reviewedBy: reviewer });
      } else if (updates.status === 'interview') {
        this.addActivity('Interview scheduled', app.playerName, 'whitelist', actor, true);
        this.addAudit(reviewer, 'Scheduled interview', app.playerName, '', 'whitelist');
        discord.whitelistInterview({ playerName: app.playerName, reviewedBy: reviewer });
      }
      this.saveDB(d);
    }
    return d.whitelistApps[idx];
  }

  // ─── Templates ───
  getTemplates(): Template[] { return this.getDB().templates; }

  addTemplate(t: Omit<Template, 'id'>, actor?: string): Template {
    const d = this.getDB();
    const id = `T${String(d.templates.length + 1).padStart(3, '0')}`;
    const entry = { ...t, id };
    d.templates.push(entry);
    this.saveDB(d);
    this.addActivity('Template created', t.name, 'template', actor, true);
    this.addAudit(actor || 'System', 'Created template', t.name, t.category, 'template');
    discord.templateCreated({ name: t.name, category: t.category });
    return entry;
  }

  updateTemplate(id: string, updates: Partial<Template>) {
    const d = this.getDB();
    const idx = d.templates.findIndex(t => t.id === id);
    if (idx !== -1) { d.templates[idx] = { ...d.templates[idx], ...updates }; this.saveDB(d); }
    return d.templates[idx];
  }

  deleteTemplate(id: string, actor?: string) {
    const d = this.getDB();
    const t = d.templates.find(tpl => tpl.id === id);
    d.templates = d.templates.filter(tpl => tpl.id !== id);
    this.saveDB(d);
    if (t) {
      this.addActivity('Template deleted', t.name, 'template', actor, true);
      this.addAudit(actor || 'System', 'Deleted template', t.name, '', 'template');
      discord.templateDeleted({ name: t.name });
    }
  }

  useTemplate(id: string) {
    const d = this.getDB();
    const t = d.templates.find(tpl => tpl.id === id);
    if (t) { t.usageCount += 1; t.lastUsed = new Date().toISOString().split('T')[0]; this.saveDB(d); }
    return t;
  }

  // ─── Server Config ───
  getServerConfig(): ServerConfig { return this.getDB().serverConfig; }

  updateServerConfig(updates: Partial<ServerConfig>, actor?: string) {
    const d = this.getDB();
    d.serverConfig = { ...d.serverConfig, ...updates };
    this.saveDB(d);
    const changes = Object.keys(updates).join(', ');
    this.addActivity('Server config updated', changes, 'config', actor, true);
    this.addAudit(actor || 'System', 'Updated config', 'ServerConfig', changes, 'config');
    discord.serverConfigUpdated({ changes });
    return d.serverConfig;
  }

  // ─── Computed Stats ───
  getStats() {
    const d = this.getDB();
    const p = d.players, b = d.bans, i = d.incidents, w = d.whitelistApps;
    const mkDept = (role: string) => ({ total: p.filter(pl => pl.role === role).length, online: p.filter(pl => pl.role === role && pl.status === 'online').length });
    return {
      totalPlayers: p.length,
      onlineNow: p.filter(pl => pl.status === 'online').length,
      offlineNow: p.filter(pl => pl.status === 'offline').length,
      bannedNow: p.filter(pl => pl.status === 'banned').length,
      totalBans: b.length,
      activeBans: b.filter(bn => bn.status === 'active').length,
      expiredBans: b.filter(bn => bn.status === 'expired').length,
      totalWarnings: p.reduce((a, pl) => a + pl.warnings, 0),
      totalIncidents: i.length,
      openIncidents: i.filter(inc => inc.status === 'open' || inc.status === 'investigating').length,
      criticalIncidents: i.filter(inc => inc.severity === 'critical' && inc.status !== 'closed').length,
      whitelistPending: w.filter(wl => wl.status === 'pending').length,
      whitelistTotal: p.filter(pl => pl.whitelisted).length,
      serverUptime: '99.7%',
      version: d.serverConfig.version,
      peakPlayers: Math.max(p.filter(pl => pl.status === 'online').length, 0),
      totalActivities: d.activityLog.length,
      totalAuditEntries: d.auditLog.length,
      announcementCount: d.announcements.length,
      departments: {
        PD: mkDept('PD'), FD: mkDept('FD'), EMS: mkDept('EMS'), DOT: mkDept('DOT'),
        Civilian: mkDept('Civilian'), Admin: mkDept('Admin'), Mod: mkDept('Mod'),
        SWAT: mkDept('SWAT'), Dispatch: mkDept('Dispatch'),
      },
    };
  }

  // ─── Export/Import ───
  exportDB(): string {
    discord.databaseExported();
    this.addAudit('System', 'Exported database', 'Database', '', 'data');
    return JSON.stringify(this.getDB(), null, 2);
  }

  importDB(json: string, actor?: string): boolean {
    try {
      const d = JSON.parse(json) as Database;
      if (d.players && d.bans) {
        this.saveDB(d);
        discord.databaseImported();
        this.addAudit(actor || 'System', 'Imported database', 'Database', '', 'data');
        return true;
      }
    } catch { /* */ }
    return false;
  }

  // ─── Discord helpers ───
  sendDailySummary() {
    const s = this.getStats();
    discord.dailySummary({ totalPlayers: s.totalPlayers, onlineNow: s.onlineNow, activeBans: s.activeBans, openIncidents: s.openIncidents, whitelistPending: s.whitelistPending, shiftsToday: 0, warningsToday: 0 });
  }

  sendCustomDiscord(title: string, description: string, actor?: string) {
    discord.custom(title, description, 'brand');
    this.addActivity('Discord message', `Sent: ${title}`, 'update', actor, true);
  }
}

export const db = new BricksvilleDB();
