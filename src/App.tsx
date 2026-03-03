import { useState, useEffect, type ReactNode } from 'react';
import {
  LayoutDashboard, ShieldBan, Users, RotateCcw, BookOpen, AlertTriangle,
  Clock, ListChecks, FileText, Search, ChevronRight, Activity, TrendingUp,
  Server, Wifi, WifiOff, Lock, ChevronDown,
  Plus, Eye, Check, X, User, Shield,
  AlertCircle, MessageSquare, Bell, Send,
  Copy, Edit, Zap, Download, Upload, Database, Trash2,
  LogOut, ChevronUp, KeyRound,
  Megaphone, Building2, ScrollText, Hash, MapPin, Star, Settings,
  Power, RefreshCw, Calendar, Radio,
} from 'lucide-react';
import { cn } from './utils/cn';
import {
  usePlayers, useBans, useIncidents, useShifts, useWhitelist,
  useTemplates, useActivity, useStats, useServerConfig, useDBActions,
  useAuditLog, useAnnouncements, useDepartments,
} from './lib/useDB';
import { getWebhookStatus, subscribeWebhook } from './lib/discord';
import { db } from './lib/db';
import { useAuth } from './lib/useAuth';
import { auth, ACCOUNTS, getRoleColor, getRoleIcon } from './lib/auth';
import type { Player, Ban as BanType, Incident, WhitelistApp, Template, AdminShift } from './lib/db';

type Page = 'dashboard' | 'bans' | 'players' | 'reset' | 'guidelines' | 'incidents' | 'shifts' | 'whitelist' | 'templates' | 'audit' | 'announcements' | 'departments' | 'settings';

// ─── Webhook Status Hook ───
function useWebhookStatus() {
  const [, setT] = useState(0);
  useEffect(() => { const u = subscribeWebhook(() => setT(t => t + 1)); return () => { u(); }; }, []);
  return getWebhookStatus();
}

// ─── Shared UI ───
function StatusBadge({ status, size = 'sm' }: { status: string; size?: 'sm' | 'md' }) {
  const c: Record<string, { bg: string; text: string; dot: string }> = {
    online: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' },
    offline: { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' },
    banned: { bg: 'bg-red-500/10', text: 'text-red-400', dot: 'bg-red-400' },
    active: { bg: 'bg-red-500/10', text: 'text-red-400', dot: 'bg-red-400' },
    expired: { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' },
    revoked: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400' },
    open: { bg: 'bg-amber-500/10', text: 'text-amber-400', dot: 'bg-amber-400' },
    investigating: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400' },
    resolved: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' },
    closed: { bg: 'bg-gray-500/10', text: 'text-gray-400', dot: 'bg-gray-400' },
    completed: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' },
    scheduled: { bg: 'bg-blue-500/10', text: 'text-blue-400', dot: 'bg-blue-400' },
    pending: { bg: 'bg-amber-500/10', text: 'text-amber-400', dot: 'bg-amber-400' },
    approved: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', dot: 'bg-emerald-400' },
    denied: { bg: 'bg-red-500/10', text: 'text-red-400', dot: 'bg-red-400' },
    interview: { bg: 'bg-purple-500/10', text: 'text-purple-400', dot: 'bg-purple-400' },
    appealed: { bg: 'bg-amber-500/10', text: 'text-amber-400', dot: 'bg-amber-400' },
  };
  const x = c[status] || c.offline;
  return <span className={cn('inline-flex items-center gap-1.5 rounded-full font-medium capitalize', x.bg, x.text, size === 'sm' ? 'px-2 py-0.5 text-[11px]' : 'px-2.5 py-1 text-xs')}><span className={cn('w-1.5 h-1.5 rounded-full', x.dot)} />{status}</span>;
}

function SeverityBadge({ severity }: { severity: string }) {
  const c: Record<string, string> = { low: 'bg-blue-500/10 text-blue-400 border-blue-500/20', medium: 'bg-amber-500/10 text-amber-400 border-amber-500/20', high: 'bg-orange-500/10 text-orange-400 border-orange-500/20', critical: 'bg-red-500/10 text-red-400 border-red-500/20' };
  return <span className={cn('inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold uppercase border', c[severity])}>{severity}</span>;
}

function RoleBadge({ role }: { role: string }) {
  const c: Record<string, string> = { Admin: 'bg-purple-500/15 text-purple-400', Mod: 'bg-indigo-500/15 text-indigo-400', PD: 'bg-blue-500/15 text-blue-400', FD: 'bg-red-500/15 text-red-400', EMS: 'bg-emerald-500/15 text-emerald-400', DOT: 'bg-amber-500/15 text-amber-400', Civilian: 'bg-gray-500/15 text-gray-400', SWAT: 'bg-indigo-500/15 text-indigo-400', Dispatch: 'bg-purple-500/15 text-purple-400' };
  return <span className={cn('px-2 py-0.5 rounded text-[11px] font-semibold', c[role] || c.Civilian)}>{role}</span>;
}

function Card({ children, className, padding = true, onClick }: { children: ReactNode; className?: string; padding?: boolean; onClick?: () => void }) {
  return <div className={cn('bg-surface-2 border border-border rounded-xl', padding && 'p-5', className)} onClick={onClick} role={onClick ? 'button' : undefined}>{children}</div>;
}

function StatCard({ label, value, icon, color = 'brand', sub }: { label: string; value: string | number; icon: ReactNode; color?: string; sub?: string }) {
  const cm: Record<string, string> = { brand: 'from-brand-500/20 to-brand-600/5 text-brand-400', green: 'from-emerald-500/20 to-emerald-600/5 text-emerald-400', red: 'from-red-500/20 to-red-600/5 text-red-400', amber: 'from-amber-500/20 to-amber-600/5 text-amber-400', blue: 'from-blue-500/20 to-blue-600/5 text-blue-400', purple: 'from-purple-500/20 to-purple-600/5 text-purple-400' };
  return <Card><div className="flex items-start justify-between"><div><p className="text-xs font-medium text-text-muted mb-1">{label}</p><p className="text-2xl font-bold text-text-primary">{value}</p>{sub && <p className="text-[11px] text-emerald-400 mt-1 flex items-center gap-1"><TrendingUp size={12} />{sub}</p>}</div><div className={cn('w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center', cm[color])}>{icon}</div></div></Card>;
}

function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: ReactNode; wide?: boolean }) {
  if (!open) return null;
  return <div className="fixed inset-0 z-50 flex items-center justify-center p-4"><div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} /><div className={cn('relative bg-surface-2 border border-border rounded-xl shadow-2xl animate-fade-in max-h-[85vh] flex flex-col', wide ? 'w-full max-w-3xl' : 'w-full max-w-lg')}><div className="flex items-center justify-between p-5 border-b border-border"><h2 className="text-lg font-semibold text-text-primary">{title}</h2><button onClick={onClose} className="p-1 rounded-lg hover:bg-surface-4 text-text-muted hover:text-text-primary"><X size={18} /></button></div><div className="p-5 overflow-y-auto flex-1">{children}</div></div></div>;
}

function SearchBar({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder?: string }) {
  return <div className="relative"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" /><input type="text" value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder || 'Search...'} className="w-full pl-9 pr-4 py-2.5 bg-surface-3 border border-border rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20 transition-all" /></div>;
}

function Tabs({ tabs, active, onChange }: { tabs: { id: string; label: string; count?: number }[]; active: string; onChange: (id: string) => void }) {
  return <div className="flex gap-1 bg-surface-3 rounded-lg p-1 flex-wrap">{tabs.map(t => <button key={t.id} onClick={() => onChange(t.id)} className={cn('px-3 py-1.5 rounded-md text-xs font-medium transition-all', active === t.id ? 'bg-brand-600 text-white shadow-sm' : 'text-text-muted hover:text-text-secondary')}>{t.label}{t.count !== undefined ? ` (${t.count})` : ''}</button>)}</div>;
}

function FormField({ label, children }: { label: string; children: ReactNode }) {
  return <div><label className="block text-xs font-medium text-text-muted mb-1.5">{label}</label>{children}</div>;
}

function Input({ value, onChange, placeholder, type = 'text' }: { value: string; onChange: (v: string) => void; placeholder?: string; type?: string }) {
  return <input type={type} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="w-full px-3 py-2 bg-surface-3 border border-border rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-500/50 transition-all" />;
}

function TextArea({ value, onChange, placeholder, rows = 3 }: { value: string; onChange: (v: string) => void; placeholder?: string; rows?: number }) {
  return <textarea value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} rows={rows} className="w-full px-3 py-2 bg-surface-3 border border-border rounded-lg text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-brand-500/50 transition-all resize-none" />;
}

function Select({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return <select value={value} onChange={e => onChange(e.target.value)} className="w-full px-3 py-2 bg-surface-3 border border-border rounded-lg text-sm text-text-primary focus:outline-none focus:border-brand-500/50 transition-all">{options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</select>;
}

function NoPerm({ action }: { action: string }) {
  return <div className="flex items-center gap-2 p-3 bg-red-500/5 border border-red-500/20 rounded-lg text-sm text-red-400"><Lock size={14} /><span>No permission to {action}.</span></div>;
}

function EmptyState({ icon, title, description, action }: { icon: ReactNode; title: string; description: string; action?: ReactNode }) {
  return <div className="flex flex-col items-center justify-center py-16 text-center"><div className="w-16 h-16 rounded-2xl bg-surface-3 flex items-center justify-center mb-4 text-text-muted">{icon}</div><h3 className="text-lg font-semibold text-text-primary mb-1">{title}</h3><p className="text-sm text-text-muted max-w-md mb-4">{description}</p>{action}</div>;
}

function Toast({ msg }: { msg: string }) {
  if (!msg) return null;
  return <div className="fixed top-4 right-4 z-[99] bg-surface-2 border border-brand-500/30 text-text-primary px-4 py-2.5 rounded-lg text-sm font-medium shadow-xl animate-fade-in flex items-center gap-2"><Zap size={14} className="text-brand-400" />{msg}</div>;
}

// ═══════════════════════════════════════
// ─── LOGIN SCREEN ───
// ═══════════════════════════════════════
function LoginScreen() {
  const { login } = useAuth();
  const [sel, setSel] = useState<string | null>(null);
  const [pin, setPin] = useState('');
  const [err, setErr] = useState('');
  const [shake, setShake] = useState(false);

  const handleLogin = () => {
    if (!sel) return;
    const r = login(sel, pin);
    if (!r.success) { setErr(r.error || 'Login failed'); setShake(true); setTimeout(() => setShake(false), 500); }
  };

  const selAcc = sel ? ACCOUNTS.find(a => a.id === sel) : null;

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="w-full max-w-md animate-fade-in">
        <div className="text-center mb-8">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center mx-auto mb-4 shadow-lg shadow-brand-500/20"><Shield size={36} className="text-white" /></div>
          <h1 className="text-3xl font-bold text-text-primary">Bricksville RP</h1>
          <p className="text-sm text-text-muted mt-1">Admin Panel v2.0 — Fresh Start</p>
          <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 bg-amber-500/10 border border-amber-500/20 rounded-full"><Star size={12} className="text-amber-400" /><span className="text-xs text-amber-400 font-medium">Owner: aodka 👑</span></div>
        </div>
        {!sel ? (
          <div className="space-y-2">
            {ACCOUNTS.map(a => (
              <button key={a.id} onClick={() => { setSel(a.id); setPin(''); setErr(''); }} className="w-full flex items-center gap-4 p-4 bg-surface-2 border border-border rounded-xl hover:border-brand-500/30 hover:bg-surface-3 transition-all group">
                <div className={cn('w-12 h-12 rounded-xl bg-gradient-to-br flex items-center justify-center text-2xl shadow-lg', a.color)}>{a.avatar}</div>
                <div className="flex-1 text-left">
                  <div className="flex items-center gap-2"><span className="text-sm font-semibold text-text-primary group-hover:text-brand-400">{a.displayName}</span></div>
                  <span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold mt-1 border', getRoleColor(a.role))}>{getRoleIcon(a.role)} {a.role}</span>
                </div>
                <ChevronRight size={16} className="text-text-muted" />
              </button>
            ))}
          </div>
        ) : (
          <div className={cn('bg-surface-2 border border-border rounded-xl p-6 space-y-5', shake && 'animate-shake')}>
            <button onClick={() => { setSel(null); setPin(''); setErr(''); }} className="flex items-center gap-1.5 text-xs text-text-muted hover:text-text-primary"><ChevronRight size={12} className="rotate-180" /> Back</button>
            <div className="flex items-center gap-4">
              <div className={cn('w-14 h-14 rounded-xl bg-gradient-to-br flex items-center justify-center text-2xl shadow-lg', selAcc?.color)}>{selAcc?.avatar}</div>
              <div><h2 className="text-lg font-bold text-text-primary">{selAcc?.displayName}</h2><span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border', getRoleColor(selAcc?.role || 'Trial Mod'))}>{getRoleIcon(selAcc?.role || 'Trial Mod')} {selAcc?.role}</span></div>
            </div>
            <div>
              <label className="block text-xs font-medium text-text-muted mb-2"><KeyRound size={12} className="inline mr-1" />Enter PIN</label>
              <input type="password" value={pin} onChange={e => { setPin(e.target.value); setErr(''); }} onKeyDown={e => e.key === 'Enter' && handleLogin()} placeholder="••••" maxLength={4} autoFocus className="w-full px-4 py-3 bg-surface-3 border border-border rounded-lg text-center text-2xl font-mono text-text-primary tracking-[0.5em] placeholder:text-text-muted focus:outline-none focus:border-brand-500/50 focus:ring-1 focus:ring-brand-500/20" />
              {err && <p className="text-xs text-red-400 mt-2 flex items-center gap-1"><AlertCircle size={12} />{err}</p>}
            </div>
            <button onClick={handleLogin} disabled={pin.length < 4} className={cn('w-full py-3 rounded-lg text-sm font-semibold transition-all', pin.length >= 4 ? 'bg-brand-600 hover:bg-brand-700 text-white shadow-lg shadow-brand-500/20' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Sign In</button>
            <p className="text-[11px] text-text-muted text-center">PINs — aodka: 0000 · jj45: 1234 · Phoenix: 5678 · Cole: 9012 · Sam: 3456</p>
          </div>
        )}
        <p className="text-center text-[11px] text-text-muted mt-6">🏙️ Bricksville RP v2.0 — No pre-loaded data · Build from scratch</p>
      </div>
    </div>
  );
}

// ─── Sidebar ───
function Sidebar({ active, onNavigate }: { active: Page; onNavigate: (p: Page) => void }) {
  const stats = useStats();
  const { account, logout } = useAuth();
  const [showMenu, setShowMenu] = useState(false);

  const links: { id: Page; label: string; icon: ReactNode; badge?: number; section?: string }[] = [
    { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} />, section: 'Overview' },
    { id: 'announcements', label: 'Announcements', icon: <Megaphone size={18} />, badge: stats.announcementCount },
    { id: 'bans', label: 'Ban Management', icon: <ShieldBan size={18} />, badge: stats.activeBans, section: 'Management' },
    { id: 'players', label: 'Player Records', icon: <Users size={18} />, badge: stats.onlineNow },
    { id: 'incidents', label: 'Incidents', icon: <AlertTriangle size={18} />, badge: stats.openIncidents },
    { id: 'whitelist', label: 'Whitelist', icon: <ListChecks size={18} />, badge: stats.whitelistPending },
    { id: 'departments', label: 'Departments', icon: <Building2 size={18} />, section: 'Organization' },
    { id: 'shifts', label: 'Admin Shifts', icon: <Clock size={18} /> },
    { id: 'templates', label: 'Templates', icon: <FileText size={18} /> },
    { id: 'guidelines', label: 'Guidelines', icon: <BookOpen size={18} />, section: 'System' },
    { id: 'audit', label: 'Audit Log', icon: <ScrollText size={18} />, badge: stats.totalAuditEntries },
    { id: 'reset', label: 'Server Control', icon: <RotateCcw size={18} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={18} /> },
  ];

  let lastSection = '';

  return (
    <aside className="fixed left-0 top-0 bottom-0 w-64 bg-surface-2 border-r border-border flex flex-col z-30">
      <div className="p-5 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 flex items-center justify-center"><Shield size={18} className="text-white" /></div>
          <div><h1 className="font-bold text-sm text-text-primary tracking-tight">Bricksville RP</h1><p className="text-[11px] text-text-muted">v2.0 · Fresh</p></div>
        </div>
      </div>
      <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-0.5">
        {links.map(link => {
          const showSection = link.section && link.section !== lastSection;
          if (link.section) lastSection = link.section;
          return (
            <div key={link.id}>
              {showSection && <p className="text-[10px] font-semibold text-text-muted uppercase tracking-wider px-3 pt-4 pb-1">{link.section}</p>}
              <button onClick={() => onNavigate(link.id)} className={cn('w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all', active === link.id ? 'bg-brand-600/15 text-brand-400' : 'text-text-secondary hover:text-text-primary hover:bg-surface-4')}>
                <span className={cn(active === link.id ? 'text-brand-400' : 'text-text-muted')}>{link.icon}</span>
                <span className="flex-1 text-left">{link.label}</span>
                {link.badge !== undefined && link.badge > 0 && <span className={cn('text-[11px] font-semibold px-1.5 py-0.5 rounded-full min-w-[20px] text-center', active === link.id ? 'bg-brand-500/20 text-brand-300' : 'bg-surface-5 text-text-muted')}>{link.badge}</span>}
              </button>
            </div>
          );
        })}
      </nav>
      <div className="p-4 border-t border-border space-y-2">
        <div className="bg-surface-3 rounded-lg p-3 space-y-1.5">
          <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-success pulse-glow" /><span className="text-xs font-medium text-success">Server Online</span></div>
          <div className="flex items-center justify-between text-[11px] text-text-muted"><span>v{stats.version}</span><span>{stats.totalPlayers} players</span></div>
        </div>
        <div className="relative">
          <button onClick={() => setShowMenu(!showMenu)} className="w-full flex items-center gap-3 p-2.5 bg-surface-3 rounded-lg hover:bg-surface-4 transition-colors">
            <div className={cn('w-8 h-8 rounded-lg bg-gradient-to-br flex items-center justify-center text-lg', account?.color)}>{account?.avatar}</div>
            <div className="flex-1 text-left min-w-0"><p className="text-xs font-semibold text-text-primary truncate">{account?.displayName}</p><p className="text-[10px] text-text-muted">{account?.role}</p></div>
            <ChevronUp size={14} className={cn('text-text-muted transition-transform', !showMenu && 'rotate-180')} />
          </button>
          {showMenu && (
            <div className="absolute bottom-full left-0 right-0 mb-2 bg-surface-2 border border-border rounded-xl shadow-2xl animate-fade-in z-50 overflow-hidden">
              <div className="p-3 border-b border-border"><p className="text-[11px] font-medium text-text-muted uppercase tracking-wider">Switch Account</p></div>
              <div className="p-1.5 space-y-0.5">{ACCOUNTS.map(acc => (
                <button key={acc.id} onClick={() => { if (acc.id !== account?.id) { if (account?.role === 'Owner') auth.quickSwitch(acc.id); else { logout(); } } setShowMenu(false); }} className={cn('w-full flex items-center gap-3 px-3 py-2 rounded-lg transition-colors', acc.id === account?.id ? 'bg-brand-600/10 border border-brand-500/20' : 'hover:bg-surface-4')}>
                  <div className={cn('w-7 h-7 rounded-md bg-gradient-to-br flex items-center justify-center text-sm', acc.color)}>{acc.avatar}</div>
                  <div className="flex-1 text-left"><p className="text-xs font-medium text-text-primary">{acc.displayName}</p><p className="text-[10px] text-text-muted">{acc.role}</p></div>
                  {acc.id === account?.id && <Check size={14} className="text-brand-400" />}
                </button>
              ))}</div>
              <div className="p-1.5 border-t border-border"><button onClick={() => { logout(); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-red-400 hover:bg-red-500/10 text-xs font-medium"><LogOut size={14} />Sign Out</button></div>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
}

// ═══════════════════════════════════════
// ─── DASHBOARD ───
// ═══════════════════════════════════════
function DashboardPage() {
  const stats = useStats();
  const activities = useActivity();
  const players = usePlayers();
  const announcements = useAnnouncements();
  const { account, isOwner } = useAuth();

  const deptList = [
    { name: 'Police', ...stats.departments.PD, color: '#3b82f6', icon: '🚔' },
    { name: 'Fire', ...stats.departments.FD, color: '#ef4444', icon: '🚒' },
    { name: 'EMS', ...stats.departments.EMS, color: '#10b981', icon: '🚑' },
    { name: 'DOT', ...stats.departments.DOT, color: '#f59e0b', icon: '🚧' },
    { name: 'Staff', total: stats.departments.Admin.total + stats.departments.Mod.total, online: stats.departments.Admin.online + stats.departments.Mod.online, color: '#a855f7', icon: '👑' },
    { name: 'Civilian', ...stats.departments.Civilian, color: '#6b7280', icon: '🧑' },
  ];

  const actIcon: Record<string, ReactNode> = { join: <Wifi size={14} className="text-emerald-400" />, leave: <WifiOff size={14} className="text-gray-400" />, ban: <ShieldBan size={14} className="text-red-400" />, warning: <AlertTriangle size={14} className="text-amber-400" />, whitelist: <Check size={14} className="text-emerald-400" />, incident: <AlertCircle size={14} className="text-orange-400" />, shift: <Clock size={14} className="text-blue-400" />, update: <Zap size={14} className="text-purple-400" />, edit: <Edit size={14} className="text-gray-400" />, announcement: <Megaphone size={14} className="text-brand-400" />, department: <Building2 size={14} className="text-indigo-400" />, config: <Settings size={14} className="text-gray-400" />, login: <User size={14} className="text-brand-400" /> };

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-text-primary">Dashboard</h1>
          <p className="text-sm text-text-secondary mt-1">Welcome, <span className="text-brand-400 font-medium">{account?.displayName}</span> {isOwner && '👑'} — Fresh server, build your community!</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-surface-2 border border-border rounded-lg">
          <Power size={14} className="text-emerald-400" />
          <span className="text-xs font-medium text-emerald-400">Online</span>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Players Online" value={stats.onlineNow} icon={<Wifi size={18} />} color="green" />
        <StatCard label="Total Players" value={stats.totalPlayers} icon={<Users size={18} />} color="brand" />
        <StatCard label="Active Bans" value={stats.activeBans} icon={<ShieldBan size={18} />} color="red" />
        <StatCard label="Pending Whitelist" value={stats.whitelistPending} icon={<ListChecks size={18} />} color="amber" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Open Incidents" value={stats.openIncidents} icon={<AlertTriangle size={18} />} color="amber" />
        <StatCard label="Total Warnings" value={stats.totalWarnings} icon={<AlertCircle size={18} />} color="blue" />
        <StatCard label="Audit Entries" value={stats.totalAuditEntries} icon={<ScrollText size={18} />} color="purple" />
        <StatCard label="Server Uptime" value={stats.serverUptime} icon={<Server size={18} />} color="green" />
      </div>

      {/* Pinned Announcements */}
      {announcements.all.filter(a => a.pinned).length > 0 && (
        <div className="space-y-2">
          {announcements.all.filter(a => a.pinned).slice(0, 2).map(a => (
            <div key={a.id} className={cn('p-4 rounded-xl border', a.priority === 'urgent' ? 'bg-red-500/5 border-red-500/20' : a.priority === 'high' ? 'bg-amber-500/5 border-amber-500/20' : 'bg-brand-500/5 border-brand-500/20')}>
              <div className="flex items-center gap-2 mb-1"><Megaphone size={14} className={a.priority === 'urgent' ? 'text-red-400' : 'text-brand-400'} /><span className="text-sm font-semibold text-text-primary">{a.title}</span><span className="text-[10px] text-text-muted">by {a.author} · {a.date}</span></div>
              <p className="text-xs text-text-secondary">{a.content}</p>
            </div>
          ))}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><Building2 size={16} />Departments</h3>
          {deptList.some(d => d.total > 0) ? (
            <div className="space-y-3">{deptList.map(d => (
              <div key={d.name} className="flex items-center gap-3 p-2.5 rounded-lg bg-surface-3/50">
                <span className="text-xl">{d.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between"><span className="text-sm font-medium text-text-primary">{d.name}</span><span className="text-[11px] text-text-muted">{d.total}</span></div>
                  <div className="flex items-center gap-2 mt-1"><div className="flex-1 h-1.5 bg-surface-5 rounded-full overflow-hidden"><div className="h-full rounded-full" style={{ width: `${d.total > 0 ? (d.online / d.total) * 100 : 0}%`, backgroundColor: d.color }} /></div><span className="text-[11px] font-medium" style={{ color: d.color }}>{d.online}</span></div>
                </div>
              </div>
            ))}</div>
          ) : (
            <div className="text-center py-6"><p className="text-sm text-text-muted">No members yet</p><p className="text-xs text-text-muted mt-1">Add players to see department stats</p></div>
          )}
        </Card>

        <Card className="lg:col-span-2" padding={false}>
          <div className="p-5 pb-3 border-b border-border flex items-center justify-between"><h3 className="font-semibold text-text-primary flex items-center gap-2"><Activity size={16} />Activity Feed</h3><span className="text-[11px] text-text-muted">{activities.length} events</span></div>
          {activities.length > 0 ? (
            <div className="divide-y divide-border/50 max-h-[420px] overflow-y-auto">{activities.slice(0, 25).map((item, i) => (
              <div key={item.id + i} className="px-5 py-3 flex items-center gap-3 hover:bg-surface-3/30 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-surface-4 flex items-center justify-center flex-shrink-0">{actIcon[item.type] || <Zap size={14} className="text-gray-400" />}</div>
                <div className="flex-1 min-w-0"><p className="text-sm font-medium text-text-primary">{item.action}</p><p className="text-xs text-text-muted truncate">{item.detail}{item.actor && ` · ${item.actor}`}</p></div>
                <span className="text-[11px] text-text-muted whitespace-nowrap">{item.time}</span>
              </div>
            ))}</div>
          ) : (
            <div className="p-10 text-center"><p className="text-sm text-text-muted">No activity yet</p><p className="text-xs text-text-muted mt-1">Actions will appear here in real-time</p></div>
          )}
        </Card>
      </div>

      {/* Quick Access + Online Players */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-[#5865F2]/10"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-[#5865F2]/10 flex items-center justify-center text-[#5865F2]"><MessageSquare size={18} /></div><div className="flex-1"><p className="text-sm font-medium text-text-primary">Discord Webhook</p><p className="text-xs text-[#5865F2]/70">All actions → Discord</p></div><div className="w-2 h-2 rounded-full bg-[#5865F2]" /></div></Card>
        <Card><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400"><Lock size={18} /></div><div className="flex-1"><p className="text-sm font-medium text-text-primary">Server Password</p><p className="text-xs font-mono text-amber-400">Code3</p></div></div></Card>
        <Card><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-amber-500/10 flex items-center justify-center text-amber-400"><Star size={18} /></div><div className="flex-1"><p className="text-sm font-medium text-text-primary">Server Owner</p><p className="text-xs text-amber-400 font-medium">aodka 👑</p></div></div></Card>
      </div>

      <Card>
        <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><Wifi size={16} className="text-emerald-400" />Online Players ({players.counts.online})</h3>
        {players.counts.online > 0 ? (
          <div className="flex flex-wrap gap-2">{players.all.filter(p => p.status === 'online').map(p => (
            <div key={p.id} className="flex items-center gap-2 bg-surface-3 rounded-lg px-3 py-1.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-400" /><span className="text-sm text-text-primary font-medium">{p.name}</span><RoleBadge role={p.role} /></div>
          ))}</div>
        ) : (
          <p className="text-sm text-text-muted">No players online. Add players via Player Records.</p>
        )}
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── BAN MANAGEMENT ───
// ═══════════════════════════════════════
function BanPage() {
  const bans = useBans();
  const { username, can } = useAuth();
  const [sel, setSel] = useState<BanType | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [confirmRevoke, setConfirmRevoke] = useState<string | null>(null);
  const [nb, setNb] = useState({ playerName: '', steamId: '', reason: '', type: 'permanent' as 'temp' | 'permanent', duration: 'Permanent', evidence: '' });

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  const handleCreate = () => {
    if (!nb.playerName || !nb.reason) return;
    if (nb.type === 'permanent' && !can('canPermaBan')) { doToast('❌ No permission for permanent bans'); return; }
    bans.add({ playerName: nb.playerName, steamId: nb.steamId || `7656119${Date.now().toString().slice(-10)}`, reason: nb.reason, issuedBy: username, issuedDate: new Date().toISOString().split('T')[0], expiresDate: nb.type === 'permanent' ? null : new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0], status: 'active', type: nb.type, duration: nb.duration, evidence: nb.evidence }, username);
    setShowCreate(false); setNb({ playerName: '', steamId: '', reason: '', type: 'permanent', duration: 'Permanent', evidence: '' }); doToast('✅ Ban issued');
  };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-text-primary">Ban Management</h1><p className="text-sm text-text-secondary mt-1">{bans.counts.active} active · {bans.counts.all} total</p></div>
        {can('canBan') ? <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg"><Plus size={16} />New Ban</button> : <span className="text-xs text-text-muted flex items-center gap-1"><Lock size={12} />View Only</span>}
      </div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Tabs tabs={[{ id: 'all', label: 'All', count: bans.counts.all }, { id: 'active', label: 'Active', count: bans.counts.active }, { id: 'expired', label: 'Expired', count: bans.counts.expired }, { id: 'revoked', label: 'Revoked', count: bans.counts.revoked }]} active={bans.filter} onChange={bans.setFilter} />
        <div className="w-full sm:w-72"><SearchBar value={bans.search} onChange={bans.setSearch} placeholder="Search bans..." /></div>
      </div>
      {bans.filtered.length > 0 ? (
        <Card padding={false}>
          <div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-border">{['Player', 'Reason', 'Issued By', 'Type', 'Status', 'Date', ''].map(h => <th key={h} className={cn('text-xs font-medium text-text-muted px-5 py-3', h === '' ? 'text-right' : 'text-left')}>{h}</th>)}</tr></thead><tbody className="divide-y divide-border/50">{bans.filtered.map(b => (
            <tr key={b.id} className="hover:bg-surface-3/30 cursor-pointer" onClick={() => setSel(b)}>
              <td className="px-5 py-3"><p className="text-sm font-medium text-text-primary">{b.playerName}</p><p className="text-[11px] text-text-muted font-mono">{b.steamId}</p></td>
              <td className="px-5 py-3"><p className="text-sm text-text-secondary max-w-xs truncate">{b.reason}</p></td>
              <td className="px-5 py-3 text-sm text-text-secondary">{b.issuedBy}</td>
              <td className="px-5 py-3"><span className={cn('text-[11px] font-semibold uppercase px-2 py-0.5 rounded', b.type === 'permanent' ? 'bg-red-500/10 text-red-400' : 'bg-amber-500/10 text-amber-400')}>{b.duration}</span></td>
              <td className="px-5 py-3"><StatusBadge status={b.status} /></td>
              <td className="px-5 py-3 text-sm text-text-muted whitespace-nowrap">{b.issuedDate}</td>
              <td className="px-5 py-3 text-right"><Eye size={14} className="text-text-muted" /></td>
            </tr>
          ))}</tbody></table></div>
          <div className="px-5 py-3 border-t border-border text-xs text-text-muted flex justify-between"><span>{bans.filtered.length} bans</span><span>Logged in as {username}</span></div>
        </Card>
      ) : (
        <EmptyState icon={<ShieldBan size={32} />} title="No Bans" description="No bans have been issued yet. Issue your first ban to get started." action={can('canBan') ? <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-lg flex items-center gap-2"><Plus size={16} />Issue First Ban</button> : undefined} />
      )}

      <Modal open={!!sel} onClose={() => { setSel(null); setConfirmRevoke(null); }} title={`Ban — ${sel?.playerName}`} wide>
        {sel && <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">{[{ l: 'Player', v: sel.playerName }, { l: 'Steam ID', v: sel.steamId }, { l: 'Issued By', v: sel.issuedBy }, { l: 'Duration', v: sel.duration }, { l: 'Date', v: sel.issuedDate }, { l: 'Expires', v: sel.expiresDate || 'Never' }].map(f => <div key={f.l} className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">{f.l}</p><p className="text-sm font-medium text-text-primary">{f.v}</p></div>)}</div>
          <div className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">Reason</p><p className="text-sm text-text-primary">{sel.reason}</p></div>
          {sel.evidence && <div className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">Evidence</p><p className="text-sm text-text-primary">{sel.evidence}</p></div>}
          <div className="flex items-center gap-2"><StatusBadge status={sel.status} size="md" /></div>
          {sel.status === 'active' && can('canBan') && (
            confirmRevoke === sel.id ? (
              <div className="flex items-center gap-2 p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg"><AlertTriangle size={16} className="text-amber-400" /><span className="text-sm text-text-primary flex-1">Revoke this ban?</span><button onClick={() => { bans.revoke(sel.id, username); setSel(null); setConfirmRevoke(null); doToast('✅ Ban revoked'); }} className="px-3 py-1.5 bg-emerald-600 text-white text-xs font-medium rounded-lg">Yes</button><button onClick={() => setConfirmRevoke(null)} className="px-3 py-1.5 bg-surface-4 text-text-secondary text-xs rounded-lg">Cancel</button></div>
            ) : (
              <button onClick={() => setConfirmRevoke(sel.id)} className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-medium rounded-lg">Revoke Ban</button>
            )
          )}
          {sel.status === 'active' && !can('canBan') && <NoPerm action="revoke bans" />}
        </div>}
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Issue New Ban" wide>
        <div className="space-y-4">
          {!can('canPermaBan') && <div className="p-3 bg-amber-500/5 border border-amber-500/20 rounded-lg text-xs text-amber-400 flex items-center gap-2"><AlertTriangle size={14} />Temp bans only for your role.</div>}
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Player Name *"><Input value={nb.playerName} onChange={v => setNb(p => ({ ...p, playerName: v }))} placeholder="Player name" /></FormField>
            <FormField label="Steam ID"><Input value={nb.steamId} onChange={v => setNb(p => ({ ...p, steamId: v }))} placeholder="76561198..." /></FormField>
            <FormField label="Issued By"><div className="px-3 py-2 bg-surface-4 border border-border rounded-lg text-sm text-text-primary">{username}</div></FormField>
            <FormField label="Ban Type"><Select value={nb.type} onChange={v => setNb(p => ({ ...p, type: v as 'temp' | 'permanent', duration: v === 'permanent' ? 'Permanent' : '7 Days' }))} options={can('canPermaBan') ? [{ value: 'permanent', label: 'Permanent' }, { value: 'temp', label: 'Temporary' }] : [{ value: 'temp', label: 'Temporary' }]} /></FormField>
            {nb.type === 'temp' && <FormField label="Duration"><Select value={nb.duration} onChange={v => setNb(p => ({ ...p, duration: v }))} options={[{ value: '24 Hours', label: '24 Hours' }, { value: '3 Days', label: '3 Days' }, { value: '7 Days', label: '7 Days' }, { value: '14 Days', label: '14 Days' }, { value: '30 Days', label: '30 Days' }]} /></FormField>}
          </div>
          <FormField label="Reason *"><TextArea value={nb.reason} onChange={v => setNb(p => ({ ...p, reason: v }))} placeholder="Reason..." rows={3} /></FormField>
          <FormField label="Evidence (optional)"><TextArea value={nb.evidence} onChange={v => setNb(p => ({ ...p, evidence: v }))} placeholder="Links, screenshots..." rows={2} /></FormField>
          <div className="flex justify-end gap-2 pt-2">
            <button onClick={() => setShowCreate(false)} className="px-4 py-2.5 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button>
            <button onClick={handleCreate} disabled={!nb.playerName || !nb.reason} className={cn('px-6 py-2.5 text-sm font-medium rounded-lg', nb.playerName && nb.reason ? 'bg-red-600 hover:bg-red-700 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Issue Ban</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── PLAYER RECORDS ───
// ═══════════════════════════════════════
function PlayerPage() {
  const players = usePlayers();
  const { username, can } = useAuth();
  const [sel, setSel] = useState<Player | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [warnModal, setWarnModal] = useState<Player | null>(null);
  const [warnReason, setWarnReason] = useState('');
  const [toast, setToast] = useState('');
  const [np, setNp] = useState({ name: '', steamId: '', role: 'Civilian' as Player['role'], notes: '', callsign: '', rank: '' });

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  const handleCreate = () => {
    if (!np.name) return;
    players.add({ name: np.name, steamId: np.steamId || `7656119${Date.now().toString().slice(-10)}`, joinDate: new Date().toISOString().split('T')[0], lastSeen: 'Never', playtime: '0h', warnings: 0, bans: 0, status: 'offline', role: np.role, notes: np.notes || `Added by ${username}`, whitelisted: true, callsign: np.callsign, rank: np.rank }, username);
    setShowCreate(false); setNp({ name: '', steamId: '', role: 'Civilian', notes: '', callsign: '', rank: '' }); doToast('✅ Player added');
  };

  const handleWarn = () => { if (warnModal && warnReason) { players.warn(warnModal.id, warnReason, username); setWarnModal(null); setWarnReason(''); setSel(null); doToast('⚠️ Warning issued'); } };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-text-primary">Player Records</h1><p className="text-sm text-text-secondary mt-1">{players.counts.all} total · {players.counts.online} online</p></div>
        {can('canManagePlayers') ? <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg"><Plus size={16} />Add Player</button> : <span className="text-xs text-text-muted flex items-center gap-1"><Lock size={12} />View Only</span>}
      </div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Tabs tabs={[{ id: 'all', label: 'All', count: players.counts.all }, { id: 'online', label: 'Online', count: players.counts.online }, { id: 'offline', label: 'Offline', count: players.counts.offline }, { id: 'banned', label: 'Banned', count: players.counts.banned }]} active={players.filter} onChange={players.setFilter} />
        <div className="w-full sm:w-72"><SearchBar value={players.search} onChange={players.setSearch} placeholder="Search players..." /></div>
      </div>
      {players.filtered.length > 0 ? (
        <Card padding={false}>
          <div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-border">{['Player', 'Role', 'Status', 'Playtime', 'Warnings', 'Joined'].map(h => <th key={h} className="text-left text-xs font-medium text-text-muted px-5 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-border/50">{players.filtered.map(p => (
            <tr key={p.id} className="hover:bg-surface-3/30 cursor-pointer" onClick={() => setSel(p)}>
              <td className="px-5 py-3"><div className="flex items-center gap-3"><div className={cn('w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold', p.role === 'Admin' ? 'bg-purple-500/20 text-purple-400' : p.role === 'Mod' ? 'bg-indigo-500/20 text-indigo-400' : 'bg-surface-4 text-text-muted')}>{p.name.charAt(0).toUpperCase()}</div><div><p className="text-sm font-medium text-text-primary">{p.name}</p>{p.callsign && <p className="text-[10px] text-text-muted">#{p.callsign}</p>}</div></div></td>
              <td className="px-5 py-3"><RoleBadge role={p.role} /></td>
              <td className="px-5 py-3"><StatusBadge status={p.status} /></td>
              <td className="px-5 py-3 text-sm text-text-secondary">{p.playtime}</td>
              <td className="px-5 py-3"><span className={cn('text-sm font-medium', p.warnings > 2 ? 'text-red-400' : p.warnings > 0 ? 'text-amber-400' : 'text-text-muted')}>{p.warnings}</span></td>
              <td className="px-5 py-3 text-sm text-text-muted whitespace-nowrap">{p.joinDate}</td>
            </tr>
          ))}</tbody></table></div>
        </Card>
      ) : (
        <EmptyState icon={<Users size={32} />} title="No Players" description="No player records exist yet. Add your first player to get started." action={can('canManagePlayers') ? <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg flex items-center gap-2"><Plus size={16} />Add First Player</button> : undefined} />
      )}

      <Modal open={!!sel && !warnModal} onClose={() => setSel(null)} title={`Player — ${sel?.name}`} wide>
        {sel && <div className="space-y-4">
          <div className="flex items-center gap-4 pb-4 border-b border-border">
            <div className={cn('w-14 h-14 rounded-xl flex items-center justify-center text-lg font-bold', sel.role === 'Admin' ? 'bg-purple-500/20 text-purple-400' : 'bg-surface-4 text-text-muted')}>{sel.name.charAt(0).toUpperCase()}</div>
            <div><h3 className="text-lg font-bold text-text-primary">{sel.name}</h3><div className="flex items-center gap-2 mt-1"><RoleBadge role={sel.role} /><StatusBadge status={sel.status} />{sel.callsign && <span className="text-[11px] text-text-muted">#{sel.callsign}</span>}{sel.rank && <span className="text-[11px] text-brand-400">{sel.rank}</span>}</div></div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">{[{ l: 'Steam ID', v: sel.steamId }, { l: 'Player ID', v: sel.id }, { l: 'Playtime', v: sel.playtime }, { l: 'Joined', v: sel.joinDate }, { l: 'Last Seen', v: sel.lastSeen }, { l: 'Warnings', v: String(sel.warnings) }].map(f => <div key={f.l} className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">{f.l}</p><p className="text-sm font-medium text-text-primary">{f.v}</p></div>)}</div>
          {sel.notes && <div className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">Notes</p><p className="text-sm text-text-primary">{sel.notes}</p></div>}
          <div className="flex gap-2 pt-2 flex-wrap">
            {can('canManagePlayers') && <>
              <button onClick={() => setWarnModal(sel)} className="px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-medium rounded-lg flex items-center gap-1.5"><AlertTriangle size={13} />Warn</button>
              <button onClick={() => { const ns = sel.status === 'online' ? 'offline' : 'online'; players.update(sel.id, { status: ns, lastSeen: ns === 'online' ? 'Now' : new Date().toISOString().split('T')[0] }, username); setSel(null); doToast(`✅ ${sel.name} → ${ns}`); }} className="px-3 py-2 bg-surface-4 hover:bg-surface-5 text-text-primary text-xs font-medium rounded-lg flex items-center gap-1.5">{sel.status === 'online' ? <WifiOff size={13} /> : <Wifi size={13} />}{sel.status === 'online' ? 'Set Offline' : 'Set Online'}</button>
              <button onClick={() => { players.remove(sel.id, username); setSel(null); doToast('🗑️ Player removed'); }} className="px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 text-xs font-medium rounded-lg flex items-center gap-1.5"><Trash2 size={13} />Remove</button>
            </>}
          </div>
        </div>}
      </Modal>

      <Modal open={!!warnModal} onClose={() => { setWarnModal(null); setWarnReason(''); }} title={`Warn — ${warnModal?.name}`}>
        <div className="space-y-4">
          <p className="text-sm text-text-secondary">Warning #{(warnModal?.warnings || 0) + 1} · By {username}</p>
          <FormField label="Reason *"><TextArea value={warnReason} onChange={setWarnReason} placeholder="Reason..." /></FormField>
          <div className="flex justify-end gap-2"><button onClick={() => { setWarnModal(null); setWarnReason(''); }} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={handleWarn} disabled={!warnReason} className={cn('px-4 py-2 text-sm font-medium rounded-lg', warnReason ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Issue Warning</button></div>
        </div>
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Add New Player" wide>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Name *"><Input value={np.name} onChange={v => setNp(p => ({ ...p, name: v }))} placeholder="Player name" /></FormField>
            <FormField label="Steam ID"><Input value={np.steamId} onChange={v => setNp(p => ({ ...p, steamId: v }))} placeholder="76561198..." /></FormField>
            <FormField label="Role"><Select value={np.role} onChange={v => setNp(p => ({ ...p, role: v as Player['role'] }))} options={[{ value: 'Civilian', label: 'Civilian' }, { value: 'PD', label: 'PD' }, { value: 'FD', label: 'FD' }, { value: 'EMS', label: 'EMS' }, { value: 'DOT', label: 'DOT' }, { value: 'SWAT', label: 'SWAT' }, { value: 'Dispatch', label: 'Dispatch' }, { value: 'Mod', label: 'Mod' }, { value: 'Admin', label: 'Admin' }]} /></FormField>
            <FormField label="Callsign"><Input value={np.callsign} onChange={v => setNp(p => ({ ...p, callsign: v }))} placeholder="e.g. L-1" /></FormField>
            <FormField label="Rank"><Input value={np.rank} onChange={v => setNp(p => ({ ...p, rank: v }))} placeholder="e.g. Officer" /></FormField>
          </div>
          <FormField label="Notes"><TextArea value={np.notes} onChange={v => setNp(p => ({ ...p, notes: v }))} placeholder="Notes..." /></FormField>
          <div className="flex justify-end gap-2"><button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={handleCreate} disabled={!np.name} className={cn('px-4 py-2 text-sm font-medium rounded-lg', np.name ? 'bg-brand-600 hover:bg-brand-700 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Add Player</button></div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── INCIDENTS ───
// ═══════════════════════════════════════
function IncidentsPage() {
  const incidents = useIncidents();
  const { username, can } = useAuth();
  const [sel, setSel] = useState<Incident | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [ni, setNi] = useState({ title: '', description: '', category: 'FRP', severity: 'medium' as Incident['severity'], involvedPlayers: '', actionTaken: '', location: '' });

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  const handleCreate = () => {
    if (!ni.title || !ni.description) return;
    incidents.add({ title: ni.title, description: ni.description, involvedPlayers: ni.involvedPlayers.split(',').map(s => s.trim()).filter(Boolean), reportedBy: username, date: new Date().toISOString().split('T')[0], severity: ni.severity, status: 'open', category: ni.category, actionTaken: ni.actionTaken || 'Pending', location: ni.location }, username);
    setShowCreate(false); setNi({ title: '', description: '', category: 'FRP', severity: 'medium', involvedPlayers: '', actionTaken: '', location: '' }); doToast('✅ Incident reported');
  };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-text-primary">Incidents</h1><p className="text-sm text-text-secondary mt-1">{incidents.counts.open + incidents.counts.investigating} active</p></div>
        {can('canManageIncidents') && <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 bg-amber-600 hover:bg-amber-700 text-white text-sm font-medium rounded-lg"><Plus size={16} />Report</button>}
      </div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Tabs tabs={[{ id: 'all', label: 'All', count: incidents.counts.all }, { id: 'open', label: 'Open', count: incidents.counts.open }, { id: 'investigating', label: 'Investigating', count: incidents.counts.investigating }, { id: 'resolved', label: 'Resolved', count: incidents.counts.resolved }, { id: 'closed', label: 'Closed', count: incidents.counts.closed }]} active={incidents.filter} onChange={incidents.setFilter} />
        <div className="w-full sm:w-72"><SearchBar value={incidents.search} onChange={incidents.setSearch} placeholder="Search..." /></div>
      </div>
      {incidents.filtered.length > 0 ? (
        <div className="space-y-3">{incidents.filtered.map(inc => (
          <Card key={inc.id} className="cursor-pointer hover:border-border-light" padding={false} onClick={() => setSel(inc)}>
            <div className="p-4">
              <div className="flex items-start justify-between mb-2"><div className="flex items-center gap-2"><span className="text-xs font-mono text-text-muted">{inc.id}</span><SeverityBadge severity={inc.severity} /><span className="text-[11px] bg-surface-4 text-text-muted px-2 py-0.5 rounded">{inc.category}</span></div><div className="flex items-center gap-2"><StatusBadge status={inc.status} /><span className="text-xs text-text-muted">{inc.date}</span></div></div>
              <h3 className="text-sm font-semibold text-text-primary mb-1">{inc.title}</h3>
              <p className="text-xs text-text-muted line-clamp-2">{inc.description}</p>
              <div className="flex items-center gap-3 mt-3"><div className="flex items-center gap-1 text-xs text-text-muted"><User size={12} />{inc.reportedBy}</div>{inc.location && <div className="flex items-center gap-1 text-xs text-text-muted"><MapPin size={12} />{inc.location}</div>}<div className="flex items-center gap-1 text-xs text-text-muted"><Users size={12} />{inc.involvedPlayers.length}</div></div>
            </div>
          </Card>
        ))}</div>
      ) : (
        <EmptyState icon={<AlertTriangle size={32} />} title="No Incidents" description="No incidents reported yet." action={can('canManageIncidents') ? <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-amber-600 text-white text-sm font-medium rounded-lg flex items-center gap-2"><Plus size={16} />Report First Incident</button> : undefined} />
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title={`Incident ${sel?.id}`} wide>
        {sel && <div className="space-y-4">
          <div className="flex items-center gap-2 flex-wrap"><SeverityBadge severity={sel.severity} /><StatusBadge status={sel.status} size="md" /><span className="text-xs bg-surface-4 text-text-muted px-2 py-0.5 rounded">{sel.category}</span></div>
          <h3 className="text-lg font-bold text-text-primary">{sel.title}</h3>
          <div className="bg-surface-3 rounded-lg p-4"><p className="text-sm text-text-primary">{sel.description}</p></div>
          <div className="grid grid-cols-2 gap-3">{[{ l: 'Reported By', v: sel.reportedBy }, { l: 'Date', v: sel.date }, ...(sel.location ? [{ l: 'Location', v: sel.location }] : [])].map(f => <div key={f.l} className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">{f.l}</p><p className="text-sm font-medium text-text-primary">{f.v}</p></div>)}</div>
          {sel.involvedPlayers.length > 0 && <div className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-2">Involved</p><div className="flex flex-wrap gap-2">{sel.involvedPlayers.map(p => <span key={p} className="text-xs bg-surface-4 text-text-primary px-2 py-1 rounded">{p}</span>)}</div></div>}
          <div className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">Action Taken</p><p className="text-sm text-text-primary">{sel.actionTaken}</p></div>
          {sel.status !== 'closed' && can('canManageIncidents') && <div className="flex gap-2 pt-2">
            {sel.status === 'open' && <button onClick={() => { incidents.update(sel.id, { status: 'investigating' }, username); setSel(null); doToast('✅ Investigating'); }} className="px-3 py-2 bg-blue-600 text-white text-xs font-medium rounded-lg">Investigate</button>}
            {(sel.status === 'open' || sel.status === 'investigating') && <button onClick={() => { incidents.update(sel.id, { status: 'resolved' }, username); setSel(null); doToast('✅ Resolved'); }} className="px-3 py-2 bg-emerald-600 text-white text-xs font-medium rounded-lg">Resolve</button>}
            <button onClick={() => { incidents.update(sel.id, { status: 'closed' }, username); setSel(null); doToast('✅ Closed'); }} className="px-3 py-2 bg-gray-600 text-white text-xs font-medium rounded-lg">Close</button>
          </div>}
        </div>}
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Report Incident" wide>
        <div className="space-y-4">
          <FormField label="Title *"><Input value={ni.title} onChange={v => setNi(p => ({ ...p, title: v }))} placeholder="Brief title" /></FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Category"><Select value={ni.category} onChange={v => setNi(p => ({ ...p, category: v }))} options={[{ value: 'VDM', label: 'VDM' }, { value: 'RDM', label: 'RDM' }, { value: 'FRP', label: 'FRP' }, { value: 'Trolling', label: 'Trolling' }, { value: 'Speeding', label: 'Speeding' }, { value: 'Admin Protocol', label: 'Admin Protocol' }, { value: 'Obstruction', label: 'Obstruction' }, { value: 'Vehicle Theft', label: 'Vehicle Theft' }, { value: 'Accident', label: 'Accident' }, { value: 'Other', label: 'Other' }]} /></FormField>
            <FormField label="Severity"><Select value={ni.severity} onChange={v => setNi(p => ({ ...p, severity: v as Incident['severity'] }))} options={[{ value: 'low', label: 'Low' }, { value: 'medium', label: 'Medium' }, { value: 'high', label: 'High' }, { value: 'critical', label: 'Critical' }]} /></FormField>
          </div>
          <FormField label="Description *"><TextArea value={ni.description} onChange={v => setNi(p => ({ ...p, description: v }))} placeholder="Details..." rows={4} /></FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Location"><Input value={ni.location} onChange={v => setNi(p => ({ ...p, location: v }))} placeholder="e.g. Highway 1" /></FormField>
            <FormField label="Involved Players (comma separated)"><Input value={ni.involvedPlayers} onChange={v => setNi(p => ({ ...p, involvedPlayers: v }))} placeholder="Player1, Player2" /></FormField>
          </div>
          <FormField label="Action Taken"><TextArea value={ni.actionTaken} onChange={v => setNi(p => ({ ...p, actionTaken: v }))} placeholder="Actions..." rows={2} /></FormField>
          <div className="flex justify-end gap-2 pt-2"><button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={handleCreate} disabled={!ni.title || !ni.description} className={cn('px-4 py-2 text-sm font-medium rounded-lg', ni.title && ni.description ? 'bg-amber-600 hover:bg-amber-700 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Report</button></div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── WHITELIST ───
// ═══════════════════════════════════════
function WhitelistPage() {
  const whitelist = useWhitelist();
  const { username, can } = useAuth();
  const [sel, setSel] = useState<WhitelistApp | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [nw, setNw] = useState({ playerName: '', steamId: '', discordTag: '', age: '', experience: '', whyJoin: '', rpScenario: '' });

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-text-primary">Whitelist</h1><p className="text-sm text-text-secondary mt-1">{whitelist.counts.pending} pending</p></div>
        {can('canManageWhitelist') && <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg"><Plus size={16} />New App</button>}
      </div>
      <Tabs tabs={[{ id: 'all', label: 'All', count: whitelist.counts.all }, { id: 'pending', label: 'Pending', count: whitelist.counts.pending }, { id: 'interview', label: 'Interview', count: whitelist.counts.interview }, { id: 'approved', label: 'Approved', count: whitelist.counts.approved }, { id: 'denied', label: 'Denied', count: whitelist.counts.denied }]} active={whitelist.filter} onChange={whitelist.setFilter} />
      {whitelist.filtered.length > 0 ? (
        <div className="space-y-3">{whitelist.filtered.map(app => (
          <Card key={app.id} className="cursor-pointer hover:border-border-light" onClick={() => setSel(app)}>
            <div className="flex items-start justify-between"><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-surface-4 flex items-center justify-center text-text-muted font-bold text-sm">{app.playerName.charAt(0).toUpperCase()}</div><div><div className="flex items-center gap-2"><h3 className="text-sm font-semibold text-text-primary">{app.playerName}</h3><StatusBadge status={app.status} /></div><p className="text-xs text-text-muted mt-0.5">{app.discordTag} · Age: {app.age} · {app.appliedDate}</p></div></div><ChevronRight size={16} className="text-text-muted" /></div>
            {app.whyJoin && <p className="text-xs text-text-muted mt-3 line-clamp-1">{app.whyJoin}</p>}
          </Card>
        ))}</div>
      ) : (
        <EmptyState icon={<ListChecks size={32} />} title="No Applications" description="No whitelist applications yet." action={can('canManageWhitelist') ? <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg flex items-center gap-2"><Plus size={16} />Create Application</button> : undefined} />
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title={`App — ${sel?.playerName}`} wide>
        {sel && <div className="space-y-4">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[{ l: 'Steam ID', v: sel.steamId }, { l: 'Discord', v: sel.discordTag }, { l: 'Age', v: String(sel.age) }, { l: 'Applied', v: sel.appliedDate }].map(f => <div key={f.l} className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">{f.l}</p><p className="text-sm font-medium text-text-primary">{f.v}</p></div>)}</div>
          {sel.experience && <div className="bg-surface-3 rounded-lg p-4"><p className="text-[11px] text-text-muted mb-2">Experience</p><p className="text-sm text-text-primary">{sel.experience}</p></div>}
          {sel.whyJoin && <div className="bg-surface-3 rounded-lg p-4"><p className="text-[11px] text-text-muted mb-2">Why Join?</p><p className="text-sm text-text-primary">{sel.whyJoin}</p></div>}
          <div className="bg-surface-3 rounded-lg p-4"><p className="text-[11px] text-text-muted mb-2">RP Scenario</p><p className="text-sm text-text-primary">{sel.rpScenario}</p></div>
          {(sel.status === 'pending' || sel.status === 'interview') && can('canApproveWhitelist') && <div className="flex gap-2 pt-2">
            <button onClick={() => { whitelist.update(sel.id, { status: 'approved', reviewedBy: username }, username); setSel(null); doToast('✅ Approved!'); }} className="flex-1 px-4 py-2.5 bg-emerald-600 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2"><Check size={16} />Approve</button>
            {sel.status === 'pending' && <button onClick={() => { whitelist.update(sel.id, { status: 'interview', reviewedBy: username }, username); setSel(null); doToast('🎤 Interview'); }} className="flex-1 px-4 py-2.5 bg-purple-600 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2"><Users size={16} />Interview</button>}
            <button onClick={() => { whitelist.update(sel.id, { status: 'denied', reviewedBy: username }, username); setSel(null); doToast('❌ Denied'); }} className="flex-1 px-4 py-2.5 bg-red-600 text-white text-sm font-medium rounded-lg flex items-center justify-center gap-2"><X size={16} />Deny</button>
          </div>}
          {(sel.status === 'pending' || sel.status === 'interview') && !can('canApproveWhitelist') && <NoPerm action="approve whitelist apps (Owner/Admin only)" />}
        </div>}
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Application" wide>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Player Name *"><Input value={nw.playerName} onChange={v => setNw(p => ({ ...p, playerName: v }))} placeholder="Name" /></FormField>
            <FormField label="Discord"><Input value={nw.discordTag} onChange={v => setNw(p => ({ ...p, discordTag: v }))} placeholder="user#1234" /></FormField>
            <FormField label="Steam ID"><Input value={nw.steamId} onChange={v => setNw(p => ({ ...p, steamId: v }))} placeholder="76561198..." /></FormField>
            <FormField label="Age"><Input type="number" value={nw.age} onChange={v => setNw(p => ({ ...p, age: v }))} placeholder="18" /></FormField>
          </div>
          <FormField label="Experience"><TextArea value={nw.experience} onChange={v => setNw(p => ({ ...p, experience: v }))} placeholder="RP experience..." /></FormField>
          <FormField label="Why Join?"><TextArea value={nw.whyJoin} onChange={v => setNw(p => ({ ...p, whyJoin: v }))} placeholder="Motivation..." /></FormField>
          <FormField label="RP Scenario *"><TextArea value={nw.rpScenario} onChange={v => setNw(p => ({ ...p, rpScenario: v }))} placeholder="Describe how you'd handle a traffic stop..." rows={4} /></FormField>
          <div className="flex justify-end gap-2"><button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={() => { if (!nw.playerName || !nw.rpScenario) return; whitelist.add({ playerName: nw.playerName, steamId: nw.steamId || `7656119${Date.now().toString().slice(-10)}`, discordTag: nw.discordTag, appliedDate: new Date().toISOString().split('T')[0], age: parseInt(nw.age) || 18, experience: nw.experience, whyJoin: nw.whyJoin, rpScenario: nw.rpScenario, status: 'pending', reviewedBy: null }, username); setShowCreate(false); setNw({ playerName: '', steamId: '', discordTag: '', age: '', experience: '', whyJoin: '', rpScenario: '' }); doToast('✅ Submitted'); }} disabled={!nw.playerName || !nw.rpScenario} className={cn('px-4 py-2 text-sm font-medium rounded-lg', nw.playerName && nw.rpScenario ? 'bg-brand-600 hover:bg-brand-700 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Submit</button></div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── SHIFTS ───
// ═══════════════════════════════════════
function ShiftsPage() {
  const shifts = useShifts();
  const { username, can } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [ns, setNs] = useState({ admin: username, date: new Date().toISOString().split('T')[0], startTime: '09:00', endTime: '17:00', duration: '8h', notes: '', status: 'scheduled' as AdminShift['status'] });

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-text-primary">Admin Shifts</h1></div>
        {can('canManageShifts') && <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg"><Plus size={16} />Log Shift</button>}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Total Hours" value={`${shifts.all.filter(s => s.status === 'completed').reduce((a, s) => a + parseInt(s.duration), 0)}h`} icon={<Clock size={18} />} color="brand" />
        <StatCard label="Total Actions" value={shifts.all.reduce((a, s) => a + s.actionsCount, 0)} icon={<Activity size={18} />} color="green" />
        <StatCard label="Active Now" value={shifts.counts.active} icon={<Shield size={18} />} color="purple" />
      </div>
      <Tabs tabs={[{ id: 'all', label: 'All', count: shifts.counts.all }, { id: 'active', label: 'Active', count: shifts.counts.active }, { id: 'scheduled', label: 'Scheduled', count: shifts.counts.scheduled }, { id: 'completed', label: 'Completed', count: shifts.counts.completed }]} active={shifts.filter} onChange={shifts.setFilter} />
      {shifts.filtered.length > 0 ? (
        <Card padding={false}><div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-border">{['Admin', 'Date', 'Time', 'Duration', 'Actions', 'Status', 'Notes'].map(h => <th key={h} className="text-left text-xs font-medium text-text-muted px-5 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-border/50">{shifts.filtered.map(s => (
          <tr key={s.id} className="hover:bg-surface-3/30"><td className="px-5 py-3 text-sm font-medium text-text-primary">{s.admin}</td><td className="px-5 py-3 text-sm text-text-secondary">{s.date}</td><td className="px-5 py-3 text-sm text-text-secondary">{s.startTime}-{s.endTime}</td><td className="px-5 py-3 text-sm font-medium text-text-primary">{s.duration}</td><td className="px-5 py-3 text-sm text-text-primary">{s.actionsCount}</td><td className="px-5 py-3"><StatusBadge status={s.status} /></td><td className="px-5 py-3 text-xs text-text-muted max-w-xs truncate">{s.notes}</td></tr>
        ))}</tbody></table></div></Card>
      ) : (
        <EmptyState icon={<Clock size={32} />} title="No Shifts" description="No admin shifts logged yet." action={can('canManageShifts') ? <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg flex items-center gap-2"><Plus size={16} />Log First Shift</button> : undefined} />
      )}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Log Shift">
        <div className="space-y-4">
          <FormField label="Admin"><div className="px-3 py-2 bg-surface-4 border border-border rounded-lg text-sm text-text-primary">{username}</div></FormField>
          <FormField label="Date"><Input type="date" value={ns.date} onChange={v => setNs(p => ({ ...p, date: v }))} /></FormField>
          <div className="grid grid-cols-2 gap-4"><FormField label="Start"><Input type="time" value={ns.startTime} onChange={v => setNs(p => ({ ...p, startTime: v }))} /></FormField><FormField label="End"><Input type="time" value={ns.endTime} onChange={v => setNs(p => ({ ...p, endTime: v }))} /></FormField></div>
          <FormField label="Duration"><Input value={ns.duration} onChange={v => setNs(p => ({ ...p, duration: v }))} placeholder="8h" /></FormField>
          <FormField label="Status"><Select value={ns.status} onChange={v => setNs(p => ({ ...p, status: v as AdminShift['status'] }))} options={[{ value: 'scheduled', label: 'Scheduled' }, { value: 'active', label: 'Active' }, { value: 'completed', label: 'Completed' }]} /></FormField>
          <FormField label="Notes"><TextArea value={ns.notes} onChange={v => setNs(p => ({ ...p, notes: v }))} placeholder="Notes..." /></FormField>
          <div className="flex justify-end gap-2"><button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={() => { shifts.add({ ...ns, admin: username, actionsCount: ns.status === 'completed' ? Math.floor(Math.random() * 15) : 0 }, username); setShowCreate(false); doToast('✅ Shift logged'); }} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg">Log</button></div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── TEMPLATES ───
// ═══════════════════════════════════════
function TemplatesPage() {
  const templates = useTemplates();
  const { can, username } = useAuth();
  const [sel, setSel] = useState<Template | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [toast, setToast] = useState('');
  const [nt, setNt] = useState({ name: '', category: 'Warnings', content: '' });

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };
  const catColors: Record<string, string> = { Warnings: 'bg-amber-500/10 text-amber-400', Bans: 'bg-red-500/10 text-red-400', Whitelist: 'bg-emerald-500/10 text-emerald-400', Reports: 'bg-blue-500/10 text-blue-400', Admin: 'bg-purple-500/10 text-purple-400', Departments: 'bg-indigo-500/10 text-indigo-400' };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-text-primary">Templates</h1><p className="text-sm text-text-secondary mt-1">{templates.all.length} templates</p></div>
        {can('canManageTemplates') && <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg"><Plus size={16} />New</button>}
      </div>
      <SearchBar value={templates.search} onChange={templates.setSearch} placeholder="Search templates..." />
      {templates.filtered.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">{templates.filtered.map(t => (
          <Card key={t.id} className="group">
            <div className="flex items-start justify-between mb-3"><span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded', catColors[t.category] || 'bg-surface-4 text-text-muted')}>{t.category}</span>
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                <button onClick={() => { navigator.clipboard.writeText(t.content).catch(() => {}); templates.use(t.id); setCopied(t.id); setTimeout(() => setCopied(null), 2000); }} className="p-1.5 rounded-lg hover:bg-surface-4 text-text-muted">{copied === t.id ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}</button>
                <button onClick={() => setSel(t)} className="p-1.5 rounded-lg hover:bg-surface-4 text-text-muted"><Eye size={14} /></button>
              </div>
            </div>
            <h3 className="text-sm font-semibold text-text-primary mb-2">{t.name}</h3>
            <pre className="text-xs text-text-muted font-mono bg-surface-3 rounded-lg p-3 whitespace-pre-wrap line-clamp-4 overflow-hidden">{t.content}</pre>
            <p className="text-[11px] text-text-muted mt-2">Used {t.usageCount}x · Last: {t.lastUsed}</p>
          </Card>
        ))}</div>
      ) : (
        <EmptyState icon={<FileText size={32} />} title="No Templates" description="Create your first message template." action={can('canManageTemplates') ? <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg flex items-center gap-2"><Plus size={16} />Create Template</button> : undefined} />
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title={sel?.name || ''} wide>
        {sel && <div className="space-y-4">
          <pre className="text-sm text-text-primary font-mono bg-surface-3 rounded-lg p-4 whitespace-pre-wrap">{sel.content}</pre>
          <div className="flex gap-2">
            <button onClick={() => { navigator.clipboard.writeText(sel.content).catch(() => {}); templates.use(sel.id); setCopied(sel.id); setTimeout(() => setCopied(null), 2000); }} className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 text-white text-sm font-medium rounded-lg">{copied === sel.id ? <><Check size={16} />Copied!</> : <><Copy size={16} />Copy</>}</button>
            {can('canManageTemplates') && <button onClick={() => { templates.remove(sel.id, username); setSel(null); doToast('🗑️ Deleted'); }} className="flex items-center gap-2 px-4 py-2.5 bg-red-600/20 text-red-400 text-sm font-medium rounded-lg"><Trash2 size={16} />Delete</button>}
          </div>
        </div>}
      </Modal>

      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="New Template" wide>
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4"><FormField label="Name *"><Input value={nt.name} onChange={v => setNt(p => ({ ...p, name: v }))} placeholder="Name" /></FormField><FormField label="Category"><Select value={nt.category} onChange={v => setNt(p => ({ ...p, category: v }))} options={[{ value: 'Warnings', label: 'Warnings' }, { value: 'Bans', label: 'Bans' }, { value: 'Whitelist', label: 'Whitelist' }, { value: 'Reports', label: 'Reports' }, { value: 'Admin', label: 'Admin' }, { value: 'Departments', label: 'Departments' }]} /></FormField></div>
          <FormField label="Content *"><TextArea value={nt.content} onChange={v => setNt(p => ({ ...p, content: v }))} placeholder="Use [PLACEHOLDER] for variables..." rows={8} /></FormField>
          <div className="flex justify-end gap-2"><button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={() => { if (!nt.name || !nt.content) return; templates.add({ ...nt, usageCount: 0, lastUsed: 'Never' }, username); setShowCreate(false); setNt({ name: '', category: 'Warnings', content: '' }); doToast('✅ Created'); }} disabled={!nt.name || !nt.content} className={cn('px-4 py-2 text-sm font-medium rounded-lg', nt.name && nt.content ? 'bg-brand-600 hover:bg-brand-700 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Create</button></div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── GUIDELINES ───
// ═══════════════════════════════════════
function GuidelinesPage() {
  const [expanded, setExpanded] = useState<string | null>('general');
  const guidelines = [
    { id: 'general', title: 'General Conduct', icon: <BookOpen size={18} />, color: 'brand', rules: [{ title: 'No FRP', desc: 'All actions must be realistic.' }, { title: 'No RDM', desc: 'Cannot kill without RP reason.' }, { title: 'No VDM', desc: 'No vehicle attacks.' }, { title: 'Value Your Life', desc: 'Act realistically.' }, { title: 'Stay In Character', desc: 'Use /ooc for OOC.' }, { title: 'No Metagaming', desc: 'No outside info in RP.' }, { title: 'Respect Everyone', desc: 'No harassment or toxicity.' }] },
    { id: 'emergency', title: 'Emergency Protocol', icon: <Radio size={18} />, color: 'red', rules: [{ title: 'Yield to Admin Vehicles', desc: 'Green/purple lights = admin. 24hr ban for not yielding.' }, { title: 'Pull Over for Emergency', desc: 'PD/FD/EMS with lights = pull right & stop.' }, { title: 'No Scene Blocking', desc: 'Stay away from active scenes.' }, { title: 'No Vehicle Theft', desc: 'Cannot steal emergency vehicles without admin approval.' }] },
    { id: 'speed', title: 'Speed Limits', icon: <Hash size={18} />, color: 'amber', rules: [{ title: 'Main Roads: 55 MPH', desc: 'All primary roads.' }, { title: 'Side Streets: 35 MPH', desc: 'Residential areas.' }, { title: 'Highway: 65 MPH', desc: 'Highway 1 only.' }, { title: 'Construction: 25 MPH', desc: 'Active DOT zones.' }] },
    { id: 'admin', title: 'Admin Authority', icon: <Star size={18} />, color: 'purple', rules: [{ title: 'Owner Authority', desc: 'aodka has ultimate authority on everything.' }, { title: 'Admin Final Say', desc: 'Admins have final authority on disputes.' }, { title: 'Admin Vehicles', desc: 'Green/purple lighting. Always yield.' }, { title: 'Admin Sits', desc: 'Comply immediately when summoned.' }, { title: 'Disrespect = Ban', desc: 'Arguing with admin commands = permanent removal.' }] },
    { id: 'building', title: 'Building & Vehicles', icon: <Building2 size={18} />, color: 'green', rules: [{ title: 'Appropriate Builds', desc: 'Must be realistic.' }, { title: 'Max 3 Vehicles', desc: 'Per player at any time.' }, { title: 'Road Blockades', desc: 'PD/DOT only with authorization.' }] },
    { id: 'comms', title: 'Communication', icon: <MessageSquare size={18} />, color: 'blue', rules: [{ title: 'Proper Radio Channels', desc: 'Don\'t interfere with other departments.' }, { title: 'No Mic Spam', desc: 'No music or excessive noise.' }, { title: 'Use 10-Codes', desc: 'Learn proper codes on duty.' }] },
  ];
  const colorMap: Record<string, { bg: string; text: string; border: string }> = { brand: { bg: 'bg-brand-500/10', text: 'text-brand-400', border: 'border-brand-500/20' }, red: { bg: 'bg-red-500/10', text: 'text-red-400', border: 'border-red-500/20' }, amber: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20' }, blue: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20' }, purple: { bg: 'bg-purple-500/10', text: 'text-purple-400', border: 'border-purple-500/20' }, green: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20' } };

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-text-primary">Server Guidelines</h1><p className="text-sm text-text-secondary mt-1">Complete server rules and protocols</p></div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">{[{ l: 'Main', v: '55 MPH', i: '🛣️' }, { l: 'Side', v: '35 MPH', i: '🏘️' }, { l: 'Highway', v: '65 MPH', i: '🛤️' }, { l: 'Construction', v: '25 MPH', i: '🚧' }].map(x => <div key={x.l} className="bg-surface-2 border border-border rounded-lg p-3 flex items-center gap-3"><span className="text-xl">{x.i}</span><div><p className="text-[11px] text-text-muted">{x.l}</p><p className="text-lg font-bold text-text-primary">{x.v}</p></div></div>)}</div>
      <div className="space-y-2">{guidelines.map(s => { const c = colorMap[s.color] || colorMap.brand; const open = expanded === s.id; return (
        <Card key={s.id} padding={false} className={cn(open && c.border)}>
          <button onClick={() => setExpanded(open ? null : s.id)} className="w-full flex items-center justify-between p-4 text-left"><div className="flex items-center gap-3"><div className={cn('w-9 h-9 rounded-lg flex items-center justify-center', c.bg, c.text)}>{s.icon}</div><div><h3 className="text-sm font-semibold text-text-primary">{s.title}</h3><p className="text-[11px] text-text-muted">{s.rules.length} rules</p></div></div><ChevronDown size={16} className={cn('text-text-muted transition-transform', open && 'rotate-180')} /></button>
          {open && <div className="px-4 pb-4 space-y-2 animate-fade-in">{s.rules.map((r, i) => <div key={i} className="flex gap-3 p-3 bg-surface-3/50 rounded-lg"><div className={cn('w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5 text-[10px] font-bold', c.bg, c.text)}>{i + 1}</div><div><p className="text-sm font-medium text-text-primary">{r.title}</p><p className="text-xs text-text-muted mt-0.5">{r.desc}</p></div></div>)}</div>}
        </Card>
      ); })}</div>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── AUDIT LOG ───
// ═══════════════════════════════════════
function AuditPage() {
  const audit = useAuditLog();
  const { can } = useAuth();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('all');

  if (!can('canViewAuditLog')) return <div className="space-y-6"><h1 className="text-2xl font-bold text-text-primary">Audit Log</h1><NoPerm action="view audit log" /></div>;

  const filtered = audit.filter(e => {
    if (catFilter !== 'all' && e.category !== catFilter) return false;
    if (search) { const q = search.toLowerCase(); return e.actor.toLowerCase().includes(q) || e.action.toLowerCase().includes(q) || e.target.toLowerCase().includes(q); }
    return true;
  });

  const catCounts = { all: audit.length, auth: audit.filter(e => e.category === 'auth').length, ban: audit.filter(e => e.category === 'ban').length, player: audit.filter(e => e.category === 'player').length, incident: audit.filter(e => e.category === 'incident').length, whitelist: audit.filter(e => e.category === 'whitelist').length, config: audit.filter(e => e.category === 'config').length, data: audit.filter(e => e.category === 'data').length };

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-text-primary">Audit Log</h1><p className="text-sm text-text-secondary mt-1">{audit.length} entries · Immutable action history</p></div>
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <Tabs tabs={[{ id: 'all', label: 'All', count: catCounts.all }, { id: 'ban', label: 'Bans', count: catCounts.ban }, { id: 'player', label: 'Players', count: catCounts.player }, { id: 'incident', label: 'Incidents', count: catCounts.incident }, { id: 'whitelist', label: 'Whitelist', count: catCounts.whitelist }, { id: 'config', label: 'Config', count: catCounts.config }]} active={catFilter} onChange={setCatFilter} />
        <div className="w-full sm:w-72"><SearchBar value={search} onChange={setSearch} placeholder="Search audit..." /></div>
      </div>
      {filtered.length > 0 ? (
        <Card padding={false}>
          <div className="overflow-x-auto"><table className="w-full"><thead><tr className="border-b border-border">{['Time', 'Actor', 'Action', 'Target', 'Category', 'Details'].map(h => <th key={h} className="text-left text-xs font-medium text-text-muted px-5 py-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-border/50">{filtered.slice(0, 100).map(e => (
            <tr key={e.id} className="hover:bg-surface-3/30"><td className="px-5 py-3 text-xs text-text-muted whitespace-nowrap">{new Date(e.timestamp).toLocaleString()}</td><td className="px-5 py-3 text-sm font-medium text-brand-400">{e.actor}</td><td className="px-5 py-3 text-sm text-text-primary">{e.action}</td><td className="px-5 py-3 text-sm text-text-secondary">{e.target}</td><td className="px-5 py-3"><span className="text-[11px] font-semibold uppercase px-2 py-0.5 rounded bg-surface-4 text-text-muted">{e.category}</span></td><td className="px-5 py-3 text-xs text-text-muted max-w-xs truncate">{e.details}</td></tr>
          ))}</tbody></table></div>
        </Card>
      ) : (
        <EmptyState icon={<ScrollText size={32} />} title="No Audit Entries" description="All admin actions will be logged here automatically." />
      )}
    </div>
  );
}

// ═══════════════════════════════════════
// ─── ANNOUNCEMENTS ───
// ═══════════════════════════════════════
function AnnouncementsPage() {
  const announcements = useAnnouncements();
  const { can, username } = useAuth();
  const [showCreate, setShowCreate] = useState(false);
  const [toast, setToast] = useState('');
  const [na, setNa] = useState({ title: '', content: '', priority: 'normal' as 'low' | 'normal' | 'high' | 'urgent', pinned: false });

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };
  const prioColors: Record<string, string> = { low: 'bg-gray-500/10 text-gray-400', normal: 'bg-blue-500/10 text-blue-400', high: 'bg-amber-500/10 text-amber-400', urgent: 'bg-red-500/10 text-red-400' };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div className="flex items-center justify-between">
        <div><h1 className="text-2xl font-bold text-text-primary">Announcements</h1><p className="text-sm text-text-secondary mt-1">{announcements.all.length} announcements</p></div>
        {can('canPostAnnouncements') && <button onClick={() => setShowCreate(true)} className="flex items-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg"><Plus size={16} />Post</button>}
      </div>
      {announcements.all.length > 0 ? (
        <div className="space-y-3">{announcements.all.map(a => (
          <Card key={a.id} className={cn(a.pinned && 'border-brand-500/20')}>
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">{a.pinned && <Star size={14} className="text-amber-400" />}<span className={cn('text-[11px] font-semibold px-2 py-0.5 rounded uppercase', prioColors[a.priority])}>{a.priority}</span><span className="text-xs text-text-muted">{a.date} · by {a.author}</span></div>
              {can('canPostAnnouncements') && <button onClick={() => { announcements.remove(a.id); doToast('🗑️ Deleted'); }} className="p-1 rounded-lg hover:bg-surface-4 text-text-muted"><X size={14} /></button>}
            </div>
            <h3 className="text-sm font-semibold text-text-primary mb-1">{a.title}</h3>
            <p className="text-xs text-text-secondary whitespace-pre-wrap">{a.content}</p>
          </Card>
        ))}</div>
      ) : (
        <EmptyState icon={<Megaphone size={32} />} title="No Announcements" description="Post your first server announcement." action={can('canPostAnnouncements') ? <button onClick={() => setShowCreate(true)} className="px-4 py-2 bg-brand-600 text-white text-sm font-medium rounded-lg flex items-center gap-2"><Plus size={16} />Post Announcement</button> : undefined} />
      )}
      <Modal open={showCreate} onClose={() => setShowCreate(false)} title="Post Announcement" wide>
        <div className="space-y-4">
          <FormField label="Title *"><Input value={na.title} onChange={v => setNa(p => ({ ...p, title: v }))} placeholder="Announcement title" /></FormField>
          <FormField label="Content *"><TextArea value={na.content} onChange={v => setNa(p => ({ ...p, content: v }))} placeholder="Announcement content..." rows={5} /></FormField>
          <div className="grid grid-cols-2 gap-4">
            <FormField label="Priority"><Select value={na.priority} onChange={v => setNa(p => ({ ...p, priority: v as typeof na.priority }))} options={[{ value: 'low', label: 'Low' }, { value: 'normal', label: 'Normal' }, { value: 'high', label: 'High' }, { value: 'urgent', label: 'Urgent' }]} /></FormField>
            <FormField label="Pin"><label className="flex items-center gap-2 mt-2 cursor-pointer"><input type="checkbox" checked={na.pinned} onChange={e => setNa(p => ({ ...p, pinned: e.target.checked }))} className="rounded" /><span className="text-sm text-text-primary">Pin to Dashboard</span></label></FormField>
          </div>
          <div className="flex justify-end gap-2"><button onClick={() => setShowCreate(false)} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={() => { if (!na.title || !na.content) return; announcements.add({ title: na.title, content: na.content, author: username, date: new Date().toISOString().split('T')[0], priority: na.priority, pinned: na.pinned, readBy: [] }); setShowCreate(false); setNa({ title: '', content: '', priority: 'normal', pinned: false }); doToast('📢 Posted!'); }} disabled={!na.title || !na.content} className={cn('px-4 py-2 text-sm font-medium rounded-lg', na.title && na.content ? 'bg-brand-600 hover:bg-brand-700 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Post</button></div>
        </div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── DEPARTMENTS ───
// ═══════════════════════════════════════
function DepartmentsPage() {
  const departments = useDepartments();
  const players = usePlayers();
  const { can } = useAuth();
  const [sel, setSel] = useState<string | null>(null);

  const selDept = sel ? departments.all.find(d => d.id === sel) : null;
  const deptPlayers = sel ? players.all.filter(p => p.role === sel || (sel === 'DISPATCH' && p.role === 'Dispatch')) : [];

  return (
    <div className="space-y-6">
      <div><h1 className="text-2xl font-bold text-text-primary">Departments</h1><p className="text-sm text-text-secondary mt-1">Manage server departments and their members</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">{departments.all.map(d => {
        const members = players.all.filter(p => p.role === d.abbr || (d.abbr === 'DSP' && p.role === 'Dispatch'));
        const online = members.filter(p => p.status === 'online').length;
        return (
          <Card key={d.id} className="cursor-pointer hover:border-border-light transition-all" onClick={() => setSel(d.id)}>
            <div className="flex items-center gap-3 mb-3"><span className="text-2xl">{d.icon}</span><div className="flex-1"><h3 className="text-sm font-semibold text-text-primary">{d.name}</h3><p className="text-[11px] text-text-muted">{d.abbr} · Lead: {d.lead}</p></div><div className={cn('w-2 h-2 rounded-full', d.active ? 'bg-emerald-400' : 'bg-gray-400')} /></div>
            <p className="text-xs text-text-muted mb-3">{d.description}</p>
            <div className="flex items-center justify-between"><span className="text-xs text-text-muted">{members.length} members</span><span className="text-xs font-medium" style={{ color: d.color }}>{online} online</span></div>
            <div className="h-1.5 bg-surface-5 rounded-full overflow-hidden mt-2"><div className="h-full rounded-full transition-all" style={{ width: `${members.length > 0 ? (online / members.length) * 100 : 0}%`, backgroundColor: d.color }} /></div>
          </Card>
        );
      })}</div>

      <Modal open={!!sel} onClose={() => setSel(null)} title={selDept ? `${selDept.icon} ${selDept.name}` : ''} wide>
        {selDept && <div className="space-y-4">
          <div className="grid grid-cols-3 gap-3">{[{ l: 'Lead', v: selDept.lead }, { l: 'Members', v: String(deptPlayers.length) }, { l: 'Status', v: selDept.active ? 'Active' : 'Inactive' }].map(f => <div key={f.l} className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">{f.l}</p><p className="text-sm font-medium text-text-primary">{f.v}</p></div>)}</div>
          <div className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">Description</p><p className="text-sm text-text-primary">{selDept.description}</p></div>
          <h4 className="text-sm font-semibold text-text-primary">Members ({deptPlayers.length})</h4>
          {deptPlayers.length > 0 ? (
            <div className="space-y-1">{deptPlayers.map(p => <div key={p.id} className="flex items-center justify-between p-2.5 bg-surface-3 rounded-lg"><div className="flex items-center gap-2"><span className="text-sm font-medium text-text-primary">{p.name}</span>{p.callsign && <span className="text-[10px] text-text-muted">#{p.callsign}</span>}{p.rank && <span className="text-[10px] text-brand-400">{p.rank}</span>}</div><StatusBadge status={p.status} /></div>)}</div>
          ) : <p className="text-sm text-text-muted">No members assigned to this department yet.</p>}
          {can('canManageDepartments') && <div className="pt-2"><FormField label="Update Lead"><Input value={selDept.lead} onChange={v => { departments.update(selDept.id, { lead: v }); }} placeholder="Lead name" /></FormField></div>}
        </div>}
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── SERVER CONTROL (RESET) ───
// ═══════════════════════════════════════
function ResetPage() {
  const [config] = useServerConfig();
  const { exportDB, importDB, resetDB } = useDBActions();
  const { can, username } = useAuth();
  const [confirmReset, setConfirmReset] = useState('');
  const [resetType, setResetType] = useState<'soft' | 'hard' | 'full' | null>(null);
  const [toast, setToast] = useState('');
  const [showImport, setShowImport] = useState(false);
  const [importData, setImportData] = useState('');

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  if (!can('canResetServer') && !can('canExportDB')) return <div className="space-y-6"><h1 className="text-2xl font-bold text-text-primary">Server Control</h1><NoPerm action="access server controls" /></div>;

  const resets = [
    { type: 'soft' as const, title: 'Soft Reset', desc: 'Refresh connections.', icon: <RefreshCw size={20} />, color: 'blue', confirm: 'SOFT RESET', perm: 'canResetServer' as const },
    { type: 'hard' as const, title: 'Hard Reset', desc: 'Clear activity, keep players.', icon: <Trash2 size={20} />, color: 'amber', confirm: 'HARD RESET', perm: 'canResetServer' as const },
    { type: 'full' as const, title: 'Full Wipe', desc: 'COMPLETE WIPE. IRREVERSIBLE.', icon: <AlertTriangle size={20} />, color: 'red', confirm: 'FULL WIPE', perm: 'canFullWipe' as const },
  ];

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div><h1 className="text-2xl font-bold text-text-primary">Server Control</h1><p className="text-sm text-text-secondary mt-1">Data management · Logged in as {username}</p></div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-emerald-500/10 flex items-center justify-center text-emerald-400"><Server size={18} /></div><div><p className="text-xs text-text-muted">Status</p><p className="text-sm font-semibold text-emerald-400">Online v{config.version}</p></div></div></Card>
        <Card><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-blue-400"><Clock size={18} /></div><div><p className="text-xs text-text-muted">Last Restart</p><p className="text-sm font-semibold text-text-primary">{new Date(config.lastRestart).toLocaleString()}</p></div></div></Card>
        <Card><div className="flex items-center gap-3"><div className="w-10 h-10 rounded-lg bg-purple-500/10 flex items-center justify-center text-purple-400"><Calendar size={18} /></div><div><p className="text-xs text-text-muted">Next Restart</p><p className="text-sm font-semibold text-text-primary">{new Date(config.nextScheduledRestart).toLocaleString()}</p></div></div></Card>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {can('canExportDB') && <Card className="cursor-pointer hover:border-brand-500/30" onClick={() => { const data = exportDB(); const blob = new Blob([data], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `bricksville-v2-${new Date().toISOString().split('T')[0]}.json`; a.click(); URL.revokeObjectURL(url); doToast('📥 Exported'); }}><div className="flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-400"><Download size={22} /></div><div><h3 className="text-sm font-semibold text-text-primary">Export Database</h3><p className="text-xs text-text-muted">Download full backup</p></div></div></Card>}
        {can('canImportDB') ? <Card className="cursor-pointer hover:border-brand-500/30" onClick={() => setShowImport(true)}><div className="flex items-center gap-3"><div className="w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-400"><Upload size={22} /></div><div><h3 className="text-sm font-semibold text-text-primary">Import Database</h3><p className="text-xs text-text-muted">Restore from backup</p></div></div></Card> : <Card className="opacity-50"><div className="flex items-center gap-3"><Lock size={18} className="text-text-muted" /><span className="text-sm text-text-muted">Import — Owner Only</span></div></Card>}
      </div>
      {can('canResetServer') && <div className="grid grid-cols-1 md:grid-cols-3 gap-4">{resets.map(r => (
        <Card key={r.type} className={cn('cursor-pointer', can(r.perm) ? 'hover:border-border-light' : 'opacity-50 cursor-not-allowed', resetType === r.type && 'ring-1 ring-brand-500/50')} onClick={() => { if (can(r.perm)) { setResetType(r.type); setConfirmReset(''); } }}>
          <div className={cn('w-12 h-12 rounded-xl flex items-center justify-center mb-3', r.color === 'blue' ? 'bg-blue-500/10 text-blue-400' : r.color === 'amber' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400')}>{r.icon}</div>
          <h3 className="text-base font-semibold text-text-primary mb-1">{r.title}</h3>
          <p className="text-xs text-text-muted">{r.desc}</p>
          {!can(r.perm) && <p className="text-[11px] text-red-400 mt-2"><Lock size={10} className="inline" /> No permission</p>}
        </Card>
      ))}</div>}
      {resetType && <Card className="animate-fade-in border-amber-500/20">
        <div className="flex items-start gap-3 mb-4"><AlertTriangle size={20} className="text-amber-400 mt-0.5" /><div><h3 className="text-base font-semibold text-text-primary">Confirm {resets.find(r => r.type === resetType)?.title}</h3><p className="text-sm text-text-muted mt-1">Type <code className="bg-surface-4 px-1.5 py-0.5 rounded text-amber-400 font-mono text-xs">{resets.find(r => r.type === resetType)?.confirm}</code> to confirm.</p></div></div>
        <div className="flex items-center gap-3"><Input value={confirmReset} onChange={setConfirmReset} placeholder="Type confirmation..." /><button onClick={() => { if (confirmReset !== resets.find(r => r.type === resetType)?.confirm) return; if (resetType === 'full') resetDB(); doToast(`✅ ${resets.find(r => r.type === resetType)?.title} done`); setResetType(null); setConfirmReset(''); }} disabled={confirmReset !== resets.find(r => r.type === resetType)?.confirm} className={cn('px-6 py-2.5 text-sm font-medium rounded-lg whitespace-nowrap', confirmReset === resets.find(r => r.type === resetType)?.confirm ? 'bg-red-600 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Execute</button><button onClick={() => setResetType(null)} className="px-4 py-2.5 text-sm bg-surface-4 text-text-secondary rounded-lg whitespace-nowrap">Cancel</button></div>
      </Card>}
      <Modal open={showImport} onClose={() => setShowImport(false)} title="Import Database" wide>
        <div className="space-y-4"><p className="text-sm text-text-secondary">Paste JSON backup. This replaces ALL data.</p><TextArea value={importData} onChange={setImportData} placeholder="Paste JSON..." rows={10} /><div className="flex justify-end gap-2"><button onClick={() => setShowImport(false)} className="px-4 py-2 bg-surface-4 text-text-secondary text-sm rounded-lg">Cancel</button><button onClick={() => { if (importDB(importData, username)) { doToast('✅ Imported'); setShowImport(false); setImportData(''); } else doToast('❌ Invalid format'); }} disabled={!importData} className={cn('px-4 py-2 text-sm font-medium rounded-lg', importData ? 'bg-emerald-600 text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}>Import</button></div></div>
      </Modal>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── SETTINGS ───
// ═══════════════════════════════════════
function SettingsPage() {
  const [config, updateConfig] = useServerConfig();
  const { can, username, account } = useAuth();
  const [toast, setToast] = useState('');
  const [motd, setMotd] = useState(config.motd);
  const [password, setPassword] = useState(config.password);
  const [maxPlayers, setMaxPlayers] = useState(String(config.maxPlayers));

  const doToast = (m: string) => { setToast(m); setTimeout(() => setToast(''), 3000); };

  return (
    <div className="space-y-6">
      <Toast msg={toast} />
      <div><h1 className="text-2xl font-bold text-text-primary">Settings</h1><p className="text-sm text-text-secondary mt-1">Server configuration</p></div>

      <Card>
        <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><User size={16} />Current Account</h3>
        <div className="flex items-center gap-4">
          <div className={cn('w-14 h-14 rounded-xl bg-gradient-to-br flex items-center justify-center text-2xl shadow-lg', account?.color)}>{account?.avatar}</div>
          <div><h4 className="text-lg font-bold text-text-primary">{account?.displayName}</h4><span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border', getRoleColor(account?.role || 'Trial Mod'))}>{getRoleIcon(account?.role || 'Trial Mod')} {account?.role}</span></div>
        </div>
        <div className="mt-4 grid grid-cols-2 md:grid-cols-3 gap-2">{Object.entries(account?.permissions || {}).map(([k, v]) => (
          <div key={k} className="flex items-center gap-2 text-xs"><div className={cn('w-3 h-3 rounded-full', v ? 'bg-emerald-400' : 'bg-red-400')} /><span className="text-text-muted">{k.replace('can', '')}</span></div>
        ))}</div>
      </Card>

      {can('canEditServerConfig') ? (
        <Card>
          <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><Settings size={16} />Server Config</h3>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Server Password"><Input value={password} onChange={setPassword} placeholder="Password" /></FormField>
              <FormField label="Max Players"><Input type="number" value={maxPlayers} onChange={setMaxPlayers} placeholder="32" /></FormField>
            </div>
            <FormField label="MOTD (Message of the Day)"><TextArea value={motd} onChange={setMotd} placeholder="Server message..." rows={3} /></FormField>
            <button onClick={() => { updateConfig({ password, maxPlayers: parseInt(maxPlayers) || 32, motd }, username); doToast('✅ Config saved'); }} className="px-4 py-2 bg-brand-600 hover:bg-brand-700 text-white text-sm font-medium rounded-lg">Save Config</button>
          </div>
        </Card>
      ) : (
        <Card><h3 className="font-semibold text-text-primary mb-2">Server Config</h3><NoPerm action="edit server config (Owner only)" /></Card>
      )}

      <Card>
        <h3 className="font-semibold text-text-primary mb-4 flex items-center gap-2"><Database size={16} />Database Info</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">{[{ l: 'Version', v: config.version }, { l: 'Server', v: config.serverName }, { l: 'Password', v: config.password }, { l: 'Max Players', v: String(config.maxPlayers) }].map(f => <div key={f.l} className="bg-surface-3 rounded-lg p-3"><p className="text-[11px] text-text-muted mb-1">{f.l}</p><p className="text-sm font-medium text-text-primary">{f.v}</p></div>)}</div>
      </Card>
    </div>
  );
}

// ═══════════════════════════════════════
// ─── MAIN APP ───
// ═══════════════════════════════════════
export function App() {
  const { isLoggedIn } = useAuth();
  if (!isLoggedIn) return <LoginScreen />;
  return <AuthenticatedApp />;
}

function AuthenticatedApp() {
  const { account, username, logout, can } = useAuth();
  const [page, setPage] = useState<Page>('dashboard');
  const [search, setSearch] = useState('');
  const [showNotif, setShowNotif] = useState(false);
  const [showDiscord, setShowDiscord] = useState(false);
  const [showSwitcher, setShowSwitcher] = useState(false);
  const [discordMsg, setDiscordMsg] = useState({ title: '', description: '' });
  const [discordSending, setDiscordSending] = useState(false);
  const activities = useActivity();
  const stats = useStats();
  const wh = useWebhookStatus();

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardPage />;
      case 'bans': return <BanPage />;
      case 'players': return <PlayerPage />;
      case 'reset': return <ResetPage />;
      case 'guidelines': return <GuidelinesPage />;
      case 'incidents': return <IncidentsPage />;
      case 'shifts': return <ShiftsPage />;
      case 'whitelist': return <WhitelistPage />;
      case 'templates': return <TemplatesPage />;
      case 'audit': return <AuditPage />;
      case 'announcements': return <AnnouncementsPage />;
      case 'departments': return <DepartmentsPage />;
      case 'settings': return <SettingsPage />;
    }
  };

  return (
    <div className="min-h-screen bg-surface">
      <Sidebar active={page} onNavigate={setPage} />
      <div className="ml-64">
        <header className="sticky top-0 z-20 bg-surface/80 backdrop-blur-xl border-b border-border">
          <div className="flex items-center justify-between px-6 py-3">
            <div className="flex items-center gap-4 flex-1">
              <div className="w-72"><SearchBar value={search} onChange={setSearch} placeholder="Quick search..." /></div>
              <div className="flex items-center gap-3 text-xs text-text-muted">
                <div className="flex items-center gap-1.5"><div className="w-1.5 h-1.5 rounded-full bg-emerald-400 pulse-glow" /><span>Live · {stats.totalPlayers} records</span></div>
                <div className="w-px h-3 bg-border" />
                <div className="flex items-center gap-1.5"><div className={cn('w-2 h-2 rounded-full', wh.status === 'success' ? 'bg-[#5865F2]' : wh.status === 'sending' ? 'bg-amber-400 animate-pulse' : 'bg-gray-500')} /><span className="text-[10px]">{wh.status === 'success' ? 'Discord ✓' : wh.status === 'sending' ? 'Sending...' : 'Discord'}</span></div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {can('canSendDiscord') && <button onClick={() => setShowDiscord(!showDiscord)} className={cn('p-2 rounded-lg transition-colors', showDiscord ? 'text-[#5865F2] bg-[#5865F2]/10' : 'text-text-muted hover:text-text-primary hover:bg-surface-3')}><MessageSquare size={18} /></button>}
              <button onClick={() => setShowNotif(!showNotif)} className="relative p-2 rounded-lg hover:bg-surface-3 text-text-muted hover:text-text-primary"><Bell size={18} />{activities.length > 0 && <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-red-500" />}</button>
              <div className="w-px h-6 bg-border" />
              <div className="relative">
                <button onClick={() => setShowSwitcher(!showSwitcher)} className="flex items-center gap-2 px-2 py-1 rounded-lg hover:bg-surface-3">
                  <div className={cn('w-8 h-8 rounded-full bg-gradient-to-br flex items-center justify-center text-lg', account?.color)}>{account?.avatar}</div>
                  <div className="text-left"><p className="text-sm font-medium text-text-primary">{account?.displayName}</p><p className="text-[10px] text-text-muted">{account?.role}</p></div>
                  <ChevronDown size={14} className="text-text-muted ml-1" />
                </button>
                {showSwitcher && <div className="absolute right-0 top-12 w-72 bg-surface-2 border border-border rounded-xl shadow-2xl animate-fade-in z-50">
                  <div className="p-3 border-b border-border"><div className="flex items-center gap-3"><div className={cn('w-10 h-10 rounded-lg bg-gradient-to-br flex items-center justify-center text-lg', account?.color)}>{account?.avatar}</div><div><p className="text-sm font-semibold text-text-primary">{account?.displayName}</p><span className={cn('inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold border', getRoleColor(account?.role || 'Trial Mod'))}>{account?.role}</span></div></div></div>
                  <div className="p-2"><p className="text-[10px] font-medium text-text-muted uppercase tracking-wider px-2 py-1">Switch Account</p>{ACCOUNTS.filter(a => a.id !== account?.id).map(acc => <button key={acc.id} onClick={() => { if (account?.role === 'Owner') auth.quickSwitch(acc.id); else logout(); setShowSwitcher(false); }} className="w-full flex items-center gap-3 px-2 py-2 rounded-lg hover:bg-surface-4"><div className={cn('w-7 h-7 rounded-md bg-gradient-to-br flex items-center justify-center text-sm', acc.color)}>{acc.avatar}</div><div className="flex-1 text-left"><p className="text-xs font-medium text-text-primary">{acc.displayName}</p><p className="text-[10px] text-text-muted">{acc.role}</p></div></button>)}</div>
                  <div className="p-2 border-t border-border"><button onClick={() => { logout(); setShowSwitcher(false); }} className="w-full flex items-center gap-2 px-2 py-2 rounded-lg text-red-400 hover:bg-red-500/10 text-xs font-medium"><LogOut size={14} />Sign Out</button></div>
                </div>}
              </div>
            </div>
          </div>

          {showDiscord && <div className="absolute right-20 top-14 w-96 bg-surface-2 border border-border rounded-xl shadow-2xl animate-fade-in z-50">
            <div className="p-4 border-b border-border flex items-center justify-between"><div className="flex items-center gap-2"><MessageSquare size={16} className="text-[#5865F2]" /><h3 className="text-sm font-semibold text-text-primary">Discord Webhook</h3></div><div className={cn('px-2 py-0.5 rounded-full text-[10px] font-semibold', wh.status === 'success' ? 'bg-[#5865F2]/15 text-[#5865F2]' : 'bg-gray-500/15 text-gray-400')}>{wh.status === 'success' ? '● Connected' : '● Idle'}</div></div>
            <div className="p-3 border-b border-border"><button onClick={() => db.sendDailySummary()} className="w-full flex items-center gap-2 px-3 py-2 bg-[#5865F2]/10 hover:bg-[#5865F2]/20 text-[#5865F2] rounded-lg text-xs font-medium"><Send size={13} />Send Daily Summary</button></div>
            <div className="p-3 border-b border-border space-y-2"><p className="text-[11px] font-medium text-text-muted uppercase">Custom Message</p>
              <input type="text" value={discordMsg.title} onChange={e => setDiscordMsg(p => ({ ...p, title: e.target.value }))} placeholder="Title" className="w-full px-3 py-1.5 bg-surface-3 border border-border rounded-lg text-xs text-text-primary placeholder:text-text-muted focus:outline-none" />
              <textarea value={discordMsg.description} onChange={e => setDiscordMsg(p => ({ ...p, description: e.target.value }))} placeholder="Message..." rows={2} className="w-full px-3 py-1.5 bg-surface-3 border border-border rounded-lg text-xs text-text-primary placeholder:text-text-muted focus:outline-none resize-none" />
              <button onClick={() => { if (!discordMsg.title || !discordMsg.description) return; setDiscordSending(true); db.sendCustomDiscord(discordMsg.title, discordMsg.description, username); setTimeout(() => { setDiscordSending(false); setDiscordMsg({ title: '', description: '' }); }, 1000); }} disabled={!discordMsg.title || !discordMsg.description || discordSending} className={cn('w-full px-3 py-2 rounded-lg text-xs font-medium', discordMsg.title && discordMsg.description && !discordSending ? 'bg-[#5865F2] text-white' : 'bg-surface-4 text-text-muted cursor-not-allowed')}><Send size={13} className="inline mr-1" />{discordSending ? 'Sending...' : `Send as ${username}`}</button>
            </div>
            <div className="p-3 max-h-48 overflow-y-auto space-y-1">{wh.log.length === 0 ? <p className="text-xs text-text-muted py-2">No activity yet.</p> : wh.log.slice(0, 10).map((e, i) => <div key={i} className="flex items-center gap-2 py-1 px-2 rounded bg-surface-3/50"><div className={cn('w-1.5 h-1.5 rounded-full', e.status === 'success' ? 'bg-[#5865F2]' : 'bg-red-400')} /><span className="text-[11px] text-text-primary flex-1 truncate">{e.action}</span><span className="text-[10px] text-text-muted">{new Date(e.time).toLocaleTimeString()}</span></div>)}</div>
            <div className="p-2 border-t border-border"><button onClick={() => setShowDiscord(false)} className="w-full text-center text-xs text-text-muted hover:text-text-primary py-1.5">Close</button></div>
          </div>}

          {showNotif && <div className="absolute right-6 top-14 w-80 bg-surface-2 border border-border rounded-xl shadow-2xl animate-fade-in z-50">
            <div className="p-3 border-b border-border"><h3 className="text-sm font-semibold text-text-primary">Recent Activity</h3></div>
            <div className="divide-y divide-border/50 max-h-64 overflow-y-auto">{activities.slice(0, 10).map((n, i) => <div key={n.id + i} className="px-3 py-2.5 flex items-center gap-3 hover:bg-surface-3/30"><div className="w-7 h-7 rounded-lg bg-surface-4 flex items-center justify-center flex-shrink-0"><Zap size={14} className="text-purple-400" /></div><div className="flex-1 min-w-0"><p className="text-xs font-medium text-text-primary truncate">{n.action}</p><p className="text-[10px] text-text-muted">{n.time}{n.actor && ` · ${n.actor}`}</p></div></div>)}{activities.length === 0 && <p className="px-3 py-4 text-xs text-text-muted text-center">No activity yet</p>}</div>
            <div className="p-2 border-t border-border"><button onClick={() => setShowNotif(false)} className="w-full text-center text-xs text-brand-400 hover:text-brand-300 py-1.5">Close</button></div>
          </div>}
        </header>
        <main className="p-6 animate-fade-in" key={page}>{renderPage()}</main>
      </div>
    </div>
  );
}
