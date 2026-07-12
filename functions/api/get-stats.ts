interface Env {
  HANGY_DB?: KVNamespace;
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
    let userData: any = null;
    let stats: any = null;

    if (context.env.HANGY_DB) {
      userData = await context.env.HANGY_DB.get(`user_${normalizedId}`, { type: 'json' });
      if (userData) {
        stats = userData.stats || userData;
      }
    }

    return new Response(
      JSON.stringify({ success: true, userId: normalizedId, stats, userData }),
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
      'Access-Control-Allow-Methods': 'GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
};
