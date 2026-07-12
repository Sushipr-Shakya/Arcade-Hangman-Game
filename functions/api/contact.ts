interface Env {
  CONTACT_MESSAGES?: KVNamespace;
}

export const onRequestPost: PagesFunction<Env> = async (context) => {
  try {
    const data: any = await context.request.json();
    const { name, email, subject, message } = data;

    if (!name || !email || !message) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const timestamp = new Date().toISOString();
    const payload = {
      id: crypto.randomUUID(),
      name,
      email,
      subject: subject || 'No Subject',
      message,
      createdAt: timestamp
    };

    // If KV namespace is bound, save the message
    if (context.env.CONTACT_MESSAGES) {
      await context.env.CONTACT_MESSAGES.put(
        `msg_${payload.id}`,
        JSON.stringify(payload)
      );
    } else {
      console.warn('CONTACT_MESSAGES KV Namespace is not bound. Message not saved.');
    }

    return new Response(
      JSON.stringify({ success: true, message: 'Message sent successfully!' }),
      { 
        status: 201, 
        headers: { 
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        } 
      }
    );
  } catch (err: any) {
    return new Response(
      JSON.stringify({ error: err.message || 'Server error' }),
      { 
        status: 500, 
        headers: { 
          'Content-Type': 'application/json',
          'Access-Control-Allow-Origin': '*'
        } 
      }
    );
  }
};

// Handle Preflight OPTIONS request for CORS if needed
export const onRequestOptions: PagesFunction = async () => {
  return new Response(null, {
    status: 204,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    }
  });
};
