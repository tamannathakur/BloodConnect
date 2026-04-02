const twilio = require('twilio');

async function sendExpoPushNotifications(pushMessages) {
  if (!Array.isArray(pushMessages) || pushMessages.length === 0) {
    return { sent: 0 };
  }

  const endpoint = 'https://exp.host/--/api/v2/push/send';
  const results = [];

  // Expo endpoint accepts batches; split to keep payload reasonable.
  for (let i = 0; i < pushMessages.length; i += 100) {
    const chunk = pushMessages.slice(i, i + 100);
    try {
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-Encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(chunk),
      });
      const data = await resp.json();
      results.push(data);
    } catch (err) {
      console.error('Push notification chunk failed:', err.message);
    }
  }

  return {
    sent: pushMessages.length,
    responses: results,
  };
}

function normalizePhoneNumber(phone) {
  if (!phone) return null;
  const raw = String(phone).trim();
  if (!raw) return null;

  const compact = raw.replace(/[\s()-]/g, '');
  if (compact.startsWith('+') && /^\+[1-9]\d{7,14}$/.test(compact)) {
    return compact;
  }

  const digits = compact.replace(/\D/g, '');
  const defaultCountryCode = String(process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '').replace(/\D/g, '');
  if (!digits || !defaultCountryCode) {
    return null;
  }

  const e164 = `+${defaultCountryCode}${digits}`;
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}

function toWhatsAppAddress(phoneOrAddress) {
  if (!phoneOrAddress) return null;
  const raw = String(phoneOrAddress).trim();
  if (!raw) return null;
  return raw.startsWith('whatsapp:') ? raw : `whatsapp:${raw}`;
}

function getGreetingName(name) {
  const safeName = String(name || '').trim();
  if (!safeName) return 'Donor';
  return safeName.split(/\s+/)[0];
}

function formatUrgency(urgency) {
  const value = String(urgency || '').toLowerCase();
  if (!value) return 'Urgent';
  return `${value.charAt(0).toUpperCase()}${value.slice(1)}`;
}

function buildNearbyRequestWhatsApp(donor, request, distanceKm) {
  const to = normalizePhoneNumber(donor?.phone);
  if (!to) return null;

  const appLink = process.env.BLOODCONNECT_DEEP_LINK || process.env.BLOODCONNECT_PUBLIC_URL;
  const donorName = getGreetingName(donor?.name);
  const lines = [
    `Hi ${donorName},`,
    '',
    'Emergency Blood Request Nearby',
    '',
    `Blood Group Needed: ${request.bloodGroup}`,
    `Units Required: ${request.unitsNeeded}`,
    `Hospital: ${request.hospitalName}`,
    `Urgency: ${formatUrgency(request.urgency)}`,
    '',
    `You are within the nearby donor radius (${distanceKm.toFixed(1)} km) and eligible to donate.`,
    '',
    'Please open the BloodConnect app and respond if you can help save a life.',
  ];

  if (appLink) {
    lines.push(`Open app: ${appLink}`);
  }

  return {
    to,
    body: lines.join('\n'),
    requestId: String(request._id),
    donorId: String(donor._id),
  };
}

async function sendViaTwilio(messages) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const from = toWhatsAppAddress(
    process.env.TWILIO_WHATSAPP_FROM || process.env.TWILIO_WHATSAPP_NUMBER
  );
  if (!accountSid || !authToken || !from) {
    throw new Error('Twilio WhatsApp config missing (TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_WHATSAPP_NUMBER/TWILIO_WHATSAPP_FROM)');
  }

  const client = twilio(accountSid, authToken);

  const settled = await Promise.allSettled(
    messages.map(async (message) => {
      const to = toWhatsAppAddress(message.to);
      if (!to) {
        throw new Error('Invalid recipient phone number for WhatsApp');
      }

      return client.messages.create({
        from,
        to,
        body: message.body,
      });
    })
  );

  const sent = settled.filter((r) => r.status === 'fulfilled').length;
  const failed = settled.length - sent;
  return { provider: 'twilio', attempted: settled.length, sent, failed };
}

async function sendViaMetaCloud(messages) {
  const token = process.env.WHATSAPP_CLOUD_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!token || !phoneNumberId) {
    throw new Error('Meta WhatsApp Cloud config missing');
  }

  const endpoint = `https://graph.facebook.com/v20.0/${phoneNumberId}/messages`;
  const settled = await Promise.allSettled(
    messages.map(async (message) => {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: message.to.replace('+', ''),
          type: 'text',
          text: { body: message.body },
        }),
      });

      if (!response.ok) {
        const txt = await response.text();
        throw new Error(`Meta API error ${response.status}: ${txt}`);
      }

      return response.json();
    })
  );

  const sent = settled.filter((r) => r.status === 'fulfilled').length;
  const failed = settled.length - sent;
  return { provider: 'meta', attempted: settled.length, sent, failed };
}

async function sendWhatsAppNotifications(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    return { provider: 'none', attempted: 0, sent: 0, skipped: 0 };
  }

  const uniqueByDonorAndRequest = Array.from(
    new Map(messages.map((msg) => [`${msg.requestId}:${msg.donorId}`, msg])).values()
  );
  const skipped = messages.length - uniqueByDonorAndRequest.length;
  const provider = String(process.env.WHATSAPP_PROVIDER || 'auto').trim().toLowerCase();
  const hasTwilioConfig = Boolean(
    process.env.TWILIO_ACCOUNT_SID
    && process.env.TWILIO_AUTH_TOKEN
    && (process.env.TWILIO_WHATSAPP_FROM || process.env.TWILIO_WHATSAPP_NUMBER)
  );
  const hasMetaConfig = Boolean(process.env.WHATSAPP_CLOUD_TOKEN && process.env.WHATSAPP_PHONE_NUMBER_ID);

  try {
    if (provider === 'twilio') {
      if (!hasTwilioConfig) {
        return {
          provider: 'twilio',
          attempted: uniqueByDonorAndRequest.length,
          sent: 0,
          skipped,
          reason: 'Twilio provider selected but required Twilio config is missing',
        };
      }
      const twilioResult = await sendViaTwilio(uniqueByDonorAndRequest);
      return { ...twilioResult, skipped };
    }

    if (provider === 'meta' || provider === 'whatsapp_cloud') {
      if (!hasMetaConfig) {
        return {
          provider: 'meta',
          attempted: uniqueByDonorAndRequest.length,
          sent: 0,
          skipped,
          reason: 'Meta provider selected but required Meta config is missing',
        };
      }
      const metaResult = await sendViaMetaCloud(uniqueByDonorAndRequest);
      return { ...metaResult, skipped };
    }

    if (provider === 'auto') {
      if (hasTwilioConfig) {
        const twilioResult = await sendViaTwilio(uniqueByDonorAndRequest);
        return { ...twilioResult, skipped };
      }

      if (hasMetaConfig) {
        const metaResult = await sendViaMetaCloud(uniqueByDonorAndRequest);
        return { ...metaResult, skipped };
      }
    }

    return {
      provider: 'none',
      attempted: uniqueByDonorAndRequest.length,
      sent: 0,
      skipped,
      reason: provider === 'auto'
        ? 'No WhatsApp provider configuration found'
        : `Unsupported WhatsApp provider: ${provider}`,
    };
  } catch (err) {
    console.error('WhatsApp notification send failed:', err.message);
    return {
      provider: 'error',
      attempted: uniqueByDonorAndRequest.length,
      sent: 0,
      skipped,
      error: err.message,
    };
  }
}

function buildNearbyRequestPush(donor, request, distanceKm) {
  if (!donor?.pushToken) return null;
  return {
    to: donor.pushToken,
    sound: 'default',
    title: `${request.bloodGroup} blood needed nearby`,
    body: `${request.hospitalName} needs ${request.unitsNeeded} unit(s) (${distanceKm.toFixed(1)} km away).`,
    data: {
      requestId: String(request._id),
      type: 'nearby_request',
    },
    priority: 'high',
  };
}

module.exports = {
  sendExpoPushNotifications,
  sendWhatsAppNotifications,
  buildNearbyRequestPush,
  buildNearbyRequestWhatsApp,
  normalizePhoneNumber,
};
