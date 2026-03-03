// ═══════════════════════════════════════════════════════════
// Discord Webhook Integration for Bricksville RP Admin Panel
// Sends rich embeds to Discord for ALL admin actions
// ═══════════════════════════════════════════════════════════

const WEBHOOK_URL = 'https://discord.com/api/webhooks/1473560680291500194/WNjEvzPhlQBJw9_pCmG4ECHV7Orb06_UI6T-lOc8Rh4Bj6PXWb_oN5XF91dib7dA409q';

export interface DiscordEmbed {
  title: string;
  description?: string;
  color: number;
  fields?: { name: string; value: string; inline?: boolean }[];
  footer?: { text: string; icon_url?: string };
  timestamp?: string;
  thumbnail?: { url: string };
  author?: { name: string; icon_url?: string };
}

interface WebhookPayload {
  username: string;
  avatar_url: string;
  content?: string;
  embeds: DiscordEmbed[];
}

// Colors
const COLORS = {
  red: 0xEF4444,
  green: 0x22C55E,
  blue: 0x3B82F6,
  amber: 0xF59E0B,
  purple: 0xA855F7,
  orange: 0xF97316,
  gray: 0x6B7280,
  cyan: 0x06B6D4,
  pink: 0xEC4899,
  indigo: 0x6366F1,
  brand: 0x5C7CFA,
};

// Track webhook status
let lastWebhookStatus: 'idle' | 'sending' | 'success' | 'error' = 'idle';
let lastWebhookTime: number = 0;
let webhookLog: { time: number; action: string; status: string }[] = [];
const webhookListeners = new Set<() => void>();

export function getWebhookStatus() {
  return { status: lastWebhookStatus, lastTime: lastWebhookTime, log: webhookLog };
}

export function subscribeWebhook(fn: () => void) {
  webhookListeners.add(fn);
  return () => webhookListeners.delete(fn);
}

function notifyWebhookListeners() {
  webhookListeners.forEach(fn => fn());
}

async function sendWebhook(payload: WebhookPayload): Promise<boolean> {
  lastWebhookStatus = 'sending';
  notifyWebhookListeners();

  try {
    const response = await fetch(WEBHOOK_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (response.ok || response.status === 204) {
      lastWebhookStatus = 'success';
      lastWebhookTime = Date.now();
      webhookLog.unshift({ time: Date.now(), action: payload.embeds[0]?.title || 'Unknown', status: 'success' });
      if (webhookLog.length > 50) webhookLog = webhookLog.slice(0, 50);
      notifyWebhookListeners();
      return true;
    } else {
      lastWebhookStatus = 'error';
      webhookLog.unshift({ time: Date.now(), action: payload.embeds[0]?.title || 'Unknown', status: `error: ${response.status}` });
      notifyWebhookListeners();
      return false;
    }
  } catch (err) {
    lastWebhookStatus = 'error';
    webhookLog.unshift({ time: Date.now(), action: payload.embeds[0]?.title || 'Unknown', status: `error: ${err}` });
    notifyWebhookListeners();
    return false;
  }
}

function makePayload(embeds: DiscordEmbed[]): WebhookPayload {
  return {
    username: '🏙️ Bricksville RP Admin',
    avatar_url: 'https://cdn.discordapp.com/embed/avatars/0.png',
    embeds: embeds.map(e => ({
      ...e,
      timestamp: e.timestamp || new Date().toISOString(),
      footer: e.footer || { text: 'Bricksville RP Admin Panel • Live Data' },
    })),
  };
}

// ═══════════════════════════════════════
// Public API — Call these from the DB layer
// ═══════════════════════════════════════

export const discord = {
  // ─── BAN ACTIONS ───
  async banIssued(data: { playerName: string; steamId: string; reason: string; issuedBy: string; type: string; duration: string }) {
    return sendWebhook(makePayload([{
      title: '⛔ Ban Issued',
      description: `**${data.playerName}** has been banned from Bricksville RP.`,
      color: COLORS.red,
      fields: [
        { name: '👤 Player', value: data.playerName, inline: true },
        { name: '🔑 Steam ID', value: `\`${data.steamId}\``, inline: true },
        { name: '👮 Issued By', value: data.issuedBy, inline: true },
        { name: '⏱️ Type', value: `${data.type.toUpperCase()} — ${data.duration}`, inline: true },
        { name: '📋 Reason', value: data.reason.length > 1024 ? data.reason.substring(0, 1020) + '...' : data.reason },
      ],
      author: { name: '🚨 Ban Management' },
    }]));
  },

  async banRevoked(data: { playerName: string; steamId: string; revokedBy?: string }) {
    return sendWebhook(makePayload([{
      title: '✅ Ban Revoked',
      description: `**${data.playerName}**'s ban has been revoked.`,
      color: COLORS.green,
      fields: [
        { name: '👤 Player', value: data.playerName, inline: true },
        { name: '🔑 Steam ID', value: `\`${data.steamId}\``, inline: true },
        { name: '👮 Revoked By', value: data.revokedBy || 'Admin', inline: true },
      ],
      author: { name: '🚨 Ban Management' },
    }]));
  },

  async banReduced(data: { playerName: string; newDuration: string; reducedBy?: string }) {
    return sendWebhook(makePayload([{
      title: '🔄 Ban Reduced',
      description: `**${data.playerName}**'s ban has been reduced.`,
      color: COLORS.amber,
      fields: [
        { name: '👤 Player', value: data.playerName, inline: true },
        { name: '⏱️ New Duration', value: data.newDuration, inline: true },
        { name: '👮 Reduced By', value: data.reducedBy || 'Admin', inline: true },
      ],
      author: { name: '🚨 Ban Management' },
    }]));
  },

  // ─── PLAYER ACTIONS ───
  async playerAdded(data: { name: string; role: string; steamId: string }) {
    return sendWebhook(makePayload([{
      title: '👤 Player Added',
      description: `**${data.name}** has been added to Bricksville RP records.`,
      color: COLORS.blue,
      fields: [
        { name: '👤 Name', value: data.name, inline: true },
        { name: '🎭 Role', value: data.role, inline: true },
        { name: '🔑 Steam ID', value: `\`${data.steamId}\``, inline: true },
      ],
      author: { name: '📋 Player Records' },
    }]));
  },

  async playerWarned(data: { name: string; reason: string; totalWarnings: number; warnedBy?: string }) {
    return sendWebhook(makePayload([{
      title: '⚠️ Warning Issued',
      description: `**${data.name}** has received a warning.`,
      color: COLORS.amber,
      fields: [
        { name: '👤 Player', value: data.name, inline: true },
        { name: '⚠️ Total Warnings', value: String(data.totalWarnings), inline: true },
        { name: '👮 Warned By', value: data.warnedBy || 'Admin', inline: true },
        { name: '📋 Reason', value: data.reason },
      ],
      author: { name: '📋 Player Records' },
    }]));
  },

  async playerUpdated(data: { name: string; changes: string }) {
    return sendWebhook(makePayload([{
      title: '📝 Player Updated',
      description: `**${data.name}**'s record has been updated.`,
      color: COLORS.gray,
      fields: [
        { name: '👤 Player', value: data.name, inline: true },
        { name: '📋 Changes', value: data.changes },
      ],
      author: { name: '📋 Player Records' },
    }]));
  },

  async playerRemoved(data: { name: string }) {
    return sendWebhook(makePayload([{
      title: '🗑️ Player Removed',
      description: `**${data.name}** has been removed from records.`,
      color: COLORS.red,
      fields: [
        { name: '👤 Player', value: data.name, inline: true },
      ],
      author: { name: '📋 Player Records' },
    }]));
  },

  // ─── INCIDENT ACTIONS ───
  async incidentCreated(data: { id: string; title: string; severity: string; category: string; reportedBy: string; involvedPlayers: string[]; description: string }) {
    const severityColors: Record<string, number> = { low: COLORS.blue, medium: COLORS.amber, high: COLORS.orange, critical: COLORS.red };
    return sendWebhook(makePayload([{
      title: `🚨 Incident Reported — ${data.id}`,
      description: data.description.length > 2048 ? data.description.substring(0, 2044) + '...' : data.description,
      color: severityColors[data.severity] || COLORS.amber,
      fields: [
        { name: '📋 Title', value: data.title },
        { name: '🔴 Severity', value: data.severity.toUpperCase(), inline: true },
        { name: '📁 Category', value: data.category, inline: true },
        { name: '👮 Reported By', value: data.reportedBy, inline: true },
        { name: '👥 Involved', value: data.involvedPlayers.join(', ') || 'None' },
      ],
      author: { name: '⚡ Incident Reports' },
    }]));
  },

  async incidentUpdated(data: { id: string; title: string; newStatus: string; updatedBy?: string }) {
    const statusColors: Record<string, number> = { open: COLORS.amber, investigating: COLORS.blue, resolved: COLORS.green, closed: COLORS.gray };
    return sendWebhook(makePayload([{
      title: `📝 Incident Updated — ${data.id}`,
      description: `**${data.title}** status changed to **${data.newStatus.toUpperCase()}**`,
      color: statusColors[data.newStatus] || COLORS.gray,
      fields: [
        { name: '📋 Incident', value: data.title, inline: true },
        { name: '📊 New Status', value: data.newStatus.toUpperCase(), inline: true },
        { name: '👮 Updated By', value: data.updatedBy || 'Admin', inline: true },
      ],
      author: { name: '⚡ Incident Reports' },
    }]));
  },

  // ─── WHITELIST ACTIONS ───
  async whitelistSubmitted(data: { playerName: string; discordTag: string; age: number }) {
    return sendWebhook(makePayload([{
      title: '📋 Whitelist Application Submitted',
      description: `**${data.playerName}** has submitted a whitelist application.`,
      color: COLORS.cyan,
      fields: [
        { name: '👤 Player', value: data.playerName, inline: true },
        { name: '💬 Discord', value: data.discordTag, inline: true },
        { name: '🎂 Age', value: String(data.age), inline: true },
      ],
      author: { name: '📝 Whitelist Applications' },
    }]));
  },

  async whitelistApproved(data: { playerName: string; reviewedBy: string }) {
    return sendWebhook(makePayload([{
      title: '✅ Whitelist Approved',
      description: `**${data.playerName}** has been approved for Bricksville RP! Welcome to the community! 🎉`,
      color: COLORS.green,
      fields: [
        { name: '👤 Player', value: data.playerName, inline: true },
        { name: '👮 Reviewed By', value: data.reviewedBy, inline: true },
        { name: '📌 Status', value: 'APPROVED ✅', inline: true },
      ],
      author: { name: '📝 Whitelist Applications' },
    }]));
  },

  async whitelistDenied(data: { playerName: string; reviewedBy: string }) {
    return sendWebhook(makePayload([{
      title: '❌ Whitelist Denied',
      description: `**${data.playerName}**'s application has been denied.`,
      color: COLORS.red,
      fields: [
        { name: '👤 Player', value: data.playerName, inline: true },
        { name: '👮 Reviewed By', value: data.reviewedBy, inline: true },
        { name: '📌 Status', value: 'DENIED ❌', inline: true },
      ],
      author: { name: '📝 Whitelist Applications' },
    }]));
  },

  async whitelistInterview(data: { playerName: string; reviewedBy: string }) {
    return sendWebhook(makePayload([{
      title: '🎤 Interview Scheduled',
      description: `**${data.playerName}** has been scheduled for a whitelist interview.`,
      color: COLORS.purple,
      fields: [
        { name: '👤 Player', value: data.playerName, inline: true },
        { name: '👮 Scheduled By', value: data.reviewedBy, inline: true },
        { name: '📌 Status', value: 'INTERVIEW 🎤', inline: true },
      ],
      author: { name: '📝 Whitelist Applications' },
    }]));
  },

  // ─── SHIFT ACTIONS ───
  async shiftLogged(data: { admin: string; date: string; duration: string; startTime: string; endTime: string; status: string; notes: string }) {
    return sendWebhook(makePayload([{
      title: '🕐 Admin Shift Logged',
      description: `**${data.admin}** logged a shift for ${data.date}.`,
      color: COLORS.indigo,
      fields: [
        { name: '👮 Admin', value: data.admin, inline: true },
        { name: '📅 Date', value: data.date, inline: true },
        { name: '⏱️ Duration', value: data.duration, inline: true },
        { name: '🕐 Time', value: `${data.startTime} — ${data.endTime}`, inline: true },
        { name: '📊 Status', value: data.status.toUpperCase(), inline: true },
        ...(data.notes ? [{ name: '📝 Notes', value: data.notes }] : []),
      ],
      author: { name: '⏰ Admin Shifts' },
    }]));
  },

  // ─── TEMPLATE ACTIONS ───
  async templateCreated(data: { name: string; category: string }) {
    return sendWebhook(makePayload([{
      title: '📄 Template Created',
      description: `New template **${data.name}** created in category **${data.category}**.`,
      color: COLORS.blue,
      fields: [
        { name: '📄 Name', value: data.name, inline: true },
        { name: '📁 Category', value: data.category, inline: true },
      ],
      author: { name: '📝 Templates' },
    }]));
  },

  async templateDeleted(data: { name: string }) {
    return sendWebhook(makePayload([{
      title: '🗑️ Template Deleted',
      description: `Template **${data.name}** has been deleted.`,
      color: COLORS.red,
      fields: [{ name: '📄 Name', value: data.name, inline: true }],
      author: { name: '📝 Templates' },
    }]));
  },

  // ─── SERVER ACTIONS ───
  async serverReset(data: { type: string; performedBy?: string }) {
    return sendWebhook(makePayload([{
      title: '🔄 Server Reset',
      description: `A **${data.type}** has been performed on Bricksville RP.`,
      color: data.type === 'Full Database Wipe' ? COLORS.red : data.type === 'Hard Reset' ? COLORS.amber : COLORS.blue,
      fields: [
        { name: '🔄 Type', value: data.type, inline: true },
        { name: '👮 Performed By', value: data.performedBy || 'Admin', inline: true },
      ],
      author: { name: '⚙️ Server Management' },
    }]));
  },

  async serverConfigUpdated(data: { changes: string }) {
    return sendWebhook(makePayload([{
      title: '⚙️ Server Config Updated',
      description: `Server configuration has been updated.`,
      color: COLORS.purple,
      fields: [{ name: '📋 Changes', value: data.changes }],
      author: { name: '⚙️ Server Management' },
    }]));
  },

  async databaseExported() {
    return sendWebhook(makePayload([{
      title: '📥 Database Exported',
      description: 'A full database backup has been exported.',
      color: COLORS.blue,
      author: { name: '⚙️ Server Management' },
    }]));
  },

  async databaseImported() {
    return sendWebhook(makePayload([{
      title: '📤 Database Imported',
      description: 'A database backup has been imported. All data replaced.',
      color: COLORS.green,
      author: { name: '⚙️ Server Management' },
    }]));
  },

  // ─── GENERIC / CUSTOM ───
  async custom(title: string, description: string, color: keyof typeof COLORS = 'brand', fields?: { name: string; value: string; inline?: boolean }[]) {
    return sendWebhook(makePayload([{
      title,
      description,
      color: COLORS[color],
      fields,
    }]));
  },

  // ─── DAILY SUMMARY ───
  async dailySummary(data: {
    totalPlayers: number; onlineNow: number; activeBans: number;
    openIncidents: number; whitelistPending: number; shiftsToday: number;
    warningsToday: number;
  }) {
    return sendWebhook(makePayload([{
      title: '📊 Bricksville RP — Daily Summary',
      description: 'Here\'s the current state of the server:',
      color: COLORS.brand,
      fields: [
        { name: '👥 Total Players', value: String(data.totalPlayers), inline: true },
        { name: '🟢 Online Now', value: String(data.onlineNow), inline: true },
        { name: '🔨 Active Bans', value: String(data.activeBans), inline: true },
        { name: '🚨 Open Incidents', value: String(data.openIncidents), inline: true },
        { name: '📋 Pending Whitelist', value: String(data.whitelistPending), inline: true },
        { name: '⏰ Shifts Today', value: String(data.shiftsToday), inline: true },
        { name: '⚠️ Warnings Today', value: String(data.warningsToday), inline: true },
      ],
      author: { name: '🏙️ Bricksville RP Admin Panel' },
    }]));
  },
};
