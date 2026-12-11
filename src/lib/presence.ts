import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = 'https://' + 'diyefjeldikxojujyutk' + '.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_Ct7YLAdq0loBQUPL9i79Zw_9L5k_Lih';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export function subscribeOnlineCount(onCountChange: (count: number) => void): () => void {
  const sessionId =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

  const channel = supabase.channel('kinoarchive_online', {
    config: {
      presence: {
        key: sessionId,
      },
    },
  });

  channel
    .on('presence', { event: 'sync' }, () => {
      const state = channel.presenceState();
      const uniqueUsers = Object.keys(state).length;
      onCountChange(Math.max(1, uniqueUsers));
    })
    .subscribe(async (status) => {
      if (status === 'SUBSCRIBED') {
        await channel.track({ online_at: new Date().toISOString() });
      }
    });

  return () => {
    void channel.untrack();
    void supabase.removeChannel(channel);
  };
}
