interface Env {
  HANGY_DB?: KVNamespace;
}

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
      // Merge arrays and de-duplicate
      merged[key] = Array.from(new Set([
        ...(Array.isArray(existingVal) ? existingVal : []),
        ...incomingVal
      ]));
    } else {
      // Handle primitive values safely
      if (typeof incomingVal === 'number' && typeof existingVal === 'number') {
        const monotonicFields = ['playTime', 'totalPlayed', 'wordsSolved', 'xp', 'level', 'totalPlayTime', 'highestStreak'];
        if (monotonicFields.includes(key)) {
          // Keep the highest number for cumulative stats
          merged[key] = Math.max(existingVal, incomingVal);
        } else if (incomingVal === 0 && existingVal > 0) {
          // Protect wallet or streak counts from resetting to 0 from unhydrated state
          merged[key] = existingVal;
        } else {
          merged[key] = incomingVal;
        }
      } else {
        merged[key] = incomingVal !== undefined ? incomingVal : existingVal;
      }
    }
  }
  return merged;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const data: any = await context.request.json();
    const { userId, stats, userData } = data;

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'Missing userId parameter' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const normalizedId = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    let finalUserData = null;

    if (context.env.HANGY_DB) {
      // Fetch existing user data from KV
      const existing: any = await context.env.HANGY_DB.get(`user_${normalizedId}`, { type: 'json' }) || {};

      if (userData) {
        // Deep merge full user profile updates
        finalUserData = deepMerge(existing, userData);
      } else if (stats) {
        // Fallback/Legacy merge stats block
        finalUserData = { ...existing };
        finalUserData.stats = deepMerge(existing.stats || {}, stats);
      }

      if (finalUserData) {
        finalUserData.userId = normalizedId;
        await context.env.HANGY_DB.put(`user_${normalizedId}`, JSON.stringify(finalUserData));
      }
    }

    return new Response(
      JSON.stringify({ success: true, userId: normalizedId, userData: finalUserData || userData || stats }),
      { 
        status: 200, 
        headers: { 
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        } 
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || 'Server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
};

export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
};
