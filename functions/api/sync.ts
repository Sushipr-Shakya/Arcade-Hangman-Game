interface Env {
  HANGY_DB?: KVNamespace;
}

const DEFAULT_SCHEMA = {
  userId: "",
  lastUpdated: 0,
  stats: { totalPlayed: 0, wordsSolved: 0, winRate: 0, playTime: 0, streak: 0, wallet: 0, level: 1, xp: 0, coins: 0 },
  profile: { selectedAvatar: "default", lockerAvatarsUnlocked: ["default"], customTitle: "" },
  shop: { purchasedItems: [], equippedCosmetics: [] },
  trophies: { unlockedTrophyIds: [] },
  lists: { customWordLists: [] }
};

function deepMerge(existing: any, incoming: any): any {
  if (!existing || typeof existing !== 'object') return incoming;
  if (!incoming || typeof incoming !== 'object') return existing;

  const merged = { ...existing };

  for (const key in incoming) {
    const incomingVal = incoming[key];
    const existingVal = existing[key];

    if (incomingVal && typeof incomingVal === 'object' && !Array.isArray(incomingVal)) {
      merged[key] = deepMerge(existingVal || {}, incomingVal);
    } else if (Array.isArray(incomingVal)) {
      // Set/Union merge arrays
      merged[key] = Array.from(new Set([
        ...(Array.isArray(existingVal) ? existingVal : []),
        ...incomingVal
      ]));
    } else {
      if (typeof incomingVal === 'number' && typeof existingVal === 'number') {
        merged[key] = Math.max(existingVal, incomingVal);
      } else {
        merged[key] = incomingVal !== undefined && incomingVal !== null ? incomingVal : existingVal;
      }
    }
  }
  return merged;
}

export const onRequest: PagesFunction<Env> = async (context) => {
  try {
    const { request, env } = context;
    const url = new URL(request.url);
    const method = request.method;

    if (method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type'
        }
      });
    }

    if (method === 'GET') {
      const userId = url.searchParams.get('userId');
      if (!userId) {
        return new Response(
          JSON.stringify({ error: 'Missing userId parameter' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const normalizedId = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      let dbData: any = null;

      if (env.HANGY_DB) {
        dbData = await env.HANGY_DB.get(`user_${normalizedId}`, { type: 'json' });
      }

      const responseSchema = dbData ? deepMerge({ ...DEFAULT_SCHEMA, userId: normalizedId }, dbData) : { ...DEFAULT_SCHEMA, userId: normalizedId };

      return new Response(
        JSON.stringify({ success: true, userId: normalizedId, data: responseSchema }),
        { 
          status: 200, 
          headers: { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          } 
        }
      );
    }

    if (method === 'POST') {
      const body: any = await request.json();
      const { userId, clientState, timestamp } = body;

      if (!userId || !clientState) {
        return new Response(
          JSON.stringify({ error: 'Missing userId or clientState' }),
          { status: 400, headers: { 'Content-Type': 'application/json' } }
        );
      }

      const normalizedId = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
      let finalMerged = { ...DEFAULT_SCHEMA, userId: normalizedId };

      if (env.HANGY_DB) {
        const existing: any = await env.HANGY_DB.get(`user_${normalizedId}`, { type: 'json' });
        if (existing) {
          finalMerged = deepMerge(finalMerged, existing);
        }

        // Deep merge with incoming client state
        finalMerged = deepMerge(finalMerged, clientState);

        // Force overwrite numeric stats with higher values if clientState has them
        if (clientState.stats) {
          const existingStats = finalMerged.stats || {};
          const clientStats = clientState.stats;
          
          finalMerged.stats = {
            ...existingStats,
            ...clientStats,
            totalPlayed: Math.max(Number(existingStats.totalPlayed) || 0, Number(clientStats.totalPlayed) || 0),
            wordsSolved: Math.max(Number(existingStats.wordsSolved) || 0, Number(clientStats.wordsSolved) || 0),
            playTime: Math.max(Number(existingStats.playTime) || 0, Number(clientStats.playTime) || 0),
            streak: Math.max(Number(existingStats.streak) || 0, Number(clientStats.streak) || 0),
            wallet: Math.max(Number(existingStats.wallet) || 0, Number(clientStats.wallet) || 0),
            level: Math.max(Number(existingStats.level) || 1, Number(clientStats.level) || 1),
            xp: Math.max(Number(existingStats.xp) || 0, Number(clientStats.xp) || 0),
            coins: Math.max(Number(existingStats.coins) || 0, Number(clientStats.coins) || 0)
          };
        }

        // For profile changes (avatars, theme, title), always overwrite with clientState's choice
        if (clientState.profile) {
          finalMerged.profile = {
            ...(finalMerged.profile || {}),
            ...clientState.profile
          };
        }

        finalMerged.lastUpdated = timestamp || Date.now();
        finalMerged.userId = normalizedId;

        await env.HANGY_DB.put(`user_${normalizedId}`, JSON.stringify(finalMerged));
      } else {
        finalMerged = deepMerge(finalMerged, clientState);
        finalMerged.lastUpdated = timestamp || Date.now();
      }

      return new Response(
        JSON.stringify({ success: true, userId: normalizedId, data: finalMerged }),
        { 
          status: 200, 
          headers: { 
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*'
          } 
        }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Method not allowed' }),
      { status: 405, headers: { 'Content-Type': 'application/json' } }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};
