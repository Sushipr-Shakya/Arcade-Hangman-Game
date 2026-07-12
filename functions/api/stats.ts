interface Env {
  STATS_STORE?: KVNamespace;
}

export const onRequestGet: PagesFunction<Env> = async (context) => {
  try {
    const url = new URL(context.request.url);
    const userId = url.searchParams.get('userId');

    if (!userId) {
      return new Response(
        JSON.stringify({ error: 'Missing userId parameter' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const normalizedId = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    let stats = null;

    // Check if KV is bound
    if (context.env.STATS_STORE) {
      const cached = await context.env.STATS_STORE.get(`stats_${normalizedId}`);
      if (cached) {
        stats = JSON.parse(cached);
      }
    } else {
      console.warn('STATS_STORE KV Namespace is not bound.');
    }

    return new Response(
      JSON.stringify({ success: true, userId: normalizedId, stats }),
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

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const data: any = await context.request.json();
    const { userId, stats } = data;

    if (!userId || !stats) {
      return new Response(
        JSON.stringify({ error: 'Missing userId or stats' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const normalizedId = userId.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');

    if (context.env.STATS_STORE) {
      await context.env.STATS_STORE.put(`stats_${normalizedId}`, JSON.stringify(stats));
    } else {
      console.warn('STATS_STORE KV Namespace is not bound.');
    }

    return new Response(
      JSON.stringify({ success: true, userId: normalizedId, stats }),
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
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
};
