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

export function useNotifications(gymId: string | undefined) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!gymId) return;
    const { data } = await supabase
      .from('notifications')
      .select('*')
      .eq('gym_id', gymId)
      .order('created_at', { ascending: false })
      .limit(20);
    setNotifications((data ?? []).map(mapRow));
    setLoading(false);
  }, [gymId]);

  useEffect(() => {
    if (!gymId) return;
    load();

    const channel = supabase
      .channel(`notifications-${gymId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications', filter: `gym_id=eq.${gymId}` },
        payload => {
          setNotifications(prev => [mapRow(payload.new as Record<string, unknown>), ...prev].slice(0, 20));
        }
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [gymId, load]);

  const unreadCount = notifications.filter(n => !n.read).length;

  async function markAllRead() {
    if (!gymId || unreadCount === 0) return;
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    await supabase.from('notifications').update({ read: true }).eq('gym_id', gymId).eq('read', false);
  }

  return { notifications, unreadCount, loading, markAllRead };
}
