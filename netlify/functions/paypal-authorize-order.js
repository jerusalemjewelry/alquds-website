// Netlify Function: Authorize PayPal v2 Order (Pending Capture -> Accept or Void in PayPal Dashboard)
const PAYPAL_API_BASE = process.env.PAYPAL_API_BASE || 'https://api-m.paypal.com';

async function getAccessToken() {
  const clientId = process.env.PAYPAL_CLIENT_ID;
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET;
  if (!clientId || !clientSecret) {
    throw new Error('Missing PAYPAL_CLIENT_ID or PAYPAL_CLIENT_SECRET environment variables in Netlify.');
  }

  const auth = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const res = await fetch(`${PAYPAL_API_BASE}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: 'grant_type=client_credentials'
  });

  const data = await res.json();
  if (!res.ok || !data.access_token) {
    throw new Error(data.error_description || data.error || 'Failed to obtain PayPal access token.');
  }
  return data.access_token;
}

exports.handler = async (event) => {
  const headers = { 'Content-Type': 'application/json' };
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  try {
    const { orderId } = JSON.parse(event.body || '{}');
    if (!orderId) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing orderId' }) };
    }

    const accessToken = await getAccessToken();
    const res = await fetch(`${PAYPAL_API_BASE}/v2/checkout/orders/${encodeURIComponent(orderId)}/authorize`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await res.json();
    if (!res.ok) {
      console.error('PayPal authorize-order error:', JSON.stringify(data));
      return {
        statusCode: res.status,
        headers,
        body: JSON.stringify({ error: data.message || 'PayPal authorization failed', details: data })
      };
    }

    const authObj = data.purchase_units?.[0]?.payments?.authorizations?.[0];
    const authStatus = String(authObj?.status || '').toUpperCase();
    const isApproved = Boolean(authObj && (authStatus === 'CREATED' || authStatus === 'PENDING'));

    if (!isApproved) {
      const processorCode = authObj?.processor_response?.response_code || '';
      const statusReason = authObj?.status_details?.reason || '';
      console.warn('PayPal authorization declined:', JSON.stringify({ orderId, authStatus, processorCode, statusReason }));
      return {
        statusCode: 402,
        headers,
        body: JSON.stringify({
          declined: true,
          approved: false,
          id: data.id,
          authorizationId: authObj?.id || null,
          status: authStatus || 'DENIED',
          processorCode,
          statusReason,
          error: 'Your payment was declined by your bank. High-value jewelry purchases are often flagged automatically — please check your phone for a text or alert from your bank, approve it, and try again.'
        })
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        declined: false,
        approved: true,
        id: data.id,
        authorizationId: authObj.id,
        status: authStatus,
        details: data
      })
    };
  } catch (err) {
    console.error('paypal-authorize-order exception:', err);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: err.message || 'Internal Server Error' })
    };
  }
};
