import { supabase } from '@/integrations/supabase/client';
import type {
  RealtimeChannel,
  RealtimePostgresChangesPayload,
} from '@supabase/supabase-js';
import type { Tables } from '@/integrations/supabase/types';
import type { JobOrderRecord } from '@/types/jobOrder';

export interface JobEditAudit {
  id: string;
  job_id: string;
  job_order_number: string;
  edited_by: string;
  edited_by_name: string | null;
  edited_role: string | null;
  diff: Record<string, { old: string; new: string }>;
  created_at: string;
}

type JobOrderListener = (payload: RealtimePostgresChangesPayload<JobOrderRecord>) => void;
type SubscriptionStatusHandler = (status: string, error?: Error) => void;

let jobOrderChannel: RealtimeChannel | null = null;
let jobOrderUserId: string | null = null;
let jobOrderStatus = '';
const jobOrderListeners = new Map<JobOrderListener, SubscriptionStatusHandler | undefined>();
const notificationChannels = new Map<string, {
  channel: RealtimeChannel;
  listeners: Set<(notification: Tables<'notifications'>) => void>;
}>();

let jobOrderRetryTimer: ReturnType<typeof setTimeout> | null = null;
let jobOrderRetryAttempt = 0;

function removeJobOrderChannel(): void {
  if (jobOrderRetryTimer) { clearTimeout(jobOrderRetryTimer); jobOrderRetryTimer = null; }
  if (jobOrderChannel) void supabase.removeChannel(jobOrderChannel);
  jobOrderChannel = null;
  jobOrderUserId = null;
  jobOrderStatus = '';
}

// Rebuild the channel with backoff after a timeout/error so live updates recover on their own.
function scheduleJobOrderReconnect(userId: string): void {
  if (jobOrderRetryTimer || jobOrderListeners.size === 0) return;
  const delay = Math.min(30_000, 2_000 * 2 ** jobOrderRetryAttempt);
  jobOrderRetryAttempt += 1;
  jobOrderRetryTimer = setTimeout(async () => {
    jobOrderRetryTimer = null;
    if (jobOrderListeners.size === 0 || jobOrderUserId !== userId) return;
    try {
      const { data } = await supabase.auth.getSession();
      if (data.session) supabase.realtime.setAuth(data.session.access_token);
    } catch { /* keep retrying */ }
    const old = jobOrderChannel;
    jobOrderChannel = null;
    if (old) void supabase.removeChannel(old);
    ensureJobOrderChannel(userId);
  }, delay);
}

function ensureJobOrderChannel(userId: string): void {
  if (jobOrderChannel && jobOrderUserId === userId) return;
  if (jobOrderUserId !== userId) removeJobOrderChannel();
  jobOrderUserId = userId;
  const channel = supabase
    .channel(`job-orders-shared-${userId}`)
    .on(
      'postgres_changes',
      { event: '*', schema: 'public', table: 'job_orders' },
      (payload) => {
        for (const listener of jobOrderListeners.keys()) {
          listener(payload as RealtimePostgresChangesPayload<JobOrderRecord>);
        }
      },
    )
    .subscribe((status, error) => {
      if (jobOrderChannel !== channel) return;
      jobOrderStatus = status;
      if (status === 'SUBSCRIBED') jobOrderRetryAttempt = 0;
      if (status === 'TIMED_OUT' || status === 'CHANNEL_ERROR' || status === 'CLOSED') {
        scheduleJobOrderReconnect(userId);
      }
      for (const onStatus of jobOrderListeners.values()) {
        onStatus?.(status, error);
      }
    });
  jobOrderChannel = channel;
}

export function subscribeToJobOrderChanges(
  userId: string,
  listener: JobOrderListener,
  onStatus?: SubscriptionStatusHandler,
): () => void {
  jobOrderListeners.set(listener, onStatus);
  ensureJobOrderChannel(userId);
  if (jobOrderStatus === 'SUBSCRIBED') onStatus?.(jobOrderStatus);

  return () => {
    jobOrderListeners.delete(listener);
    if (jobOrderListeners.size === 0) removeJobOrderChannel();
  };
}

export function subscribeToNotifications(
  userId: string,
  listener: (notification: Tables<'notifications'>) => void,
): () => void {
  let entry = notificationChannels.get(userId);
  if (!entry) {
    const listeners = new Set<(notification: Tables<'notifications'>) => void>();
    const channel = supabase
      .channel(`notifications-shared-${userId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `user_id=eq.${userId}` },
        (payload) => {
          for (const onNotification of listeners) {
            onNotification(payload.new as Tables<'notifications'>);
          }
        },
      )
      .subscribe();
    entry = { channel, listeners };
    notificationChannels.set(userId, entry);
  }
  entry.listeners.add(listener);

  return () => {
    const active = notificationChannels.get(userId);
    if (!active) return;
    active.listeners.delete(listener);
    if (active.listeners.size === 0) {
      void supabase.removeChannel(active.channel);
      notificationChannels.delete(userId);
    }
  };
}

const activityListeners = new Set<(activity: Tables<'activities'>) => void>();
let activityChannel: RealtimeChannel | null = null;

export function subscribeToActivityInserts(
  listener: (activity: Tables<'activities'>) => void,
): () => void {
  activityListeners.add(listener);
  if (!activityChannel) {
    activityChannel = supabase
      .channel('activities-shared')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'activities' },
        (payload) => activityListeners.forEach((onActivity) => onActivity(payload.new as Tables<'activities'>)),
      )
      .subscribe();
  }

  return () => {
    activityListeners.delete(listener);
    if (activityListeners.size === 0 && activityChannel) {
      void supabase.removeChannel(activityChannel);
      activityChannel = null;
    }
  };
}

let editAuditSubscriptionId = 0;

export function subscribeToJobEdits(
  onEvent: (audit: JobEditAudit) => void,
  currentUserId: string,
): () => void {
  const channel = supabase
    .channel(`job-edit-audit-changes-${++editAuditSubscriptionId}`)
    .on(
      'postgres_changes',
      { event: 'INSERT', schema: 'public', table: 'job_edit_audit' },
      (payload) => {
        const audit = payload.new as JobEditAudit;
        if (audit.edited_by !== currentUserId) onEvent(audit);
      },
    )
    .subscribe((status, error) => {
      if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        console.error('Job edit realtime subscription failed:', error);
      }
    });

  return () => void supabase.removeChannel(channel);
}
