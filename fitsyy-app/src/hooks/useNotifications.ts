import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { AppNotification } from '../types';

function mapRow(r: Record<string, unknown>): AppNotification {
  return {
    id: r.id as string,
    type: r.type as AppNotification['type'],
    title: r.title as string,
    message: (r.message as string | null) ?? null,
    read: r.read as boolean,
    createdAt: r.created_at as string,
  };
}

interface NotificationPrefs {
  notifyMemberJoin: boolean;
  notifyPayment: boolean;
}

export function useNotifications(gymId: string | undefined, prefs?: NotificationPrefs) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const notifyMemberJoin = prefs?.notifyMemberJoin !== false;
  const notifyPayment = prefs?.notifyPayment !== false;

  const load = useCallback(async () => {
    if (!gymId) return;
    const allowedTypes: AppNotification['type'][] = [
      ...(notifyMemberJoin ? (['member_join'] as const) : []),
      ...(notifyPayment ? (['payment'] as const) : []),
    ];
    if (allowedTypes.length === 0) { setNotifications([]); setLoading(false); return; }
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('gym_id', gymId)
      .in('type', allowedTypes)
      .order('created_at', { ascending: false })
      .limit(20);
    setNotifications((data ?? []).map(mapRow));
    setLoading(false);
  }, [gymId, notifyMemberJoin, notifyPayment]);

  useEffect(() => {
    if (!gymId) return;
    load();

    const channel = supabase
      .channel(`notifications-${gymId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `gym_id=eq.${gymId}` },
        payload => {
          const row = mapRow(payload.new as Record<string, unknown>);
          if (row.type === 'member_join' && !notifyMemberJoin) return;
          if (row.type === 'payment' && !notifyPayment) return;
          setNotifications(prev => [row, ...prev].slice(0, 20));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [gymId, load, notifyMemberJoin, notifyPayment]);

  const unreadCount = notifications.filter(n => !n.read).length;

  async function markAllRead() {
    if (!gymId || unreadCount === 0) return;
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    await supabase.from('notifications').update({ read: true }).eq('gym_id', gymId).eq('read', false);
  }

  return { notifications, unreadCount, loading, markAllRead };
}
