import express from 'express';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';
import { DEMO_MENU_ITEMS, DEMO_PROMOTIONS, DEMO_SETTINGS } from './src/data/demoData.ts';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

// Runtime-only HMAC signing key for server-verified order pricing payloads.
const SIGNING_SECRET =
  process.env.ORDER_SIGNING_SECRET && process.env.ORDER_SIGNING_SECRET.length >= 16
    ? process.env.ORDER_SIGNING_SECRET
    : crypto.randomBytes(32).toString('hex');

const MPESA_CONFIGURED = Boolean(
  process.env.MPESA_CONSUMER_KEY &&
    process.env.MPESA_CONSUMER_SECRET &&
    process.env.MPESA_PASSKEY &&
    process.env.MPESA_SHORTCODE
);

const MPESA_BASE_URL =
  process.env.MPESA_ENV === 'production'
    ? 'https://api.safaricom.co.ke'
    : 'https://sandbox.safaricom.co.ke';

// In-memory store for sandbox STK request verification state (never claims paid before confirmation)
const sandboxPayments = new Map<
  string,
  {
    checkoutRequestId: string;
    orderRef: string;
    phone: string;
    amountKes: number;
    status: 'pending' | 'awaiting_verification' | 'verified' | 'failed';
    mpesaReceipt?: string;
    createdAt: number;
  }
>();

app.use(express.json({ limit: '1mb' }));

// Catalog lookup helper backed by trusted server catalog + optional validated items override disabled
const MENU_CATALOG = new Map(DEMO_MENU_ITEMS.map((item) => [item.id, item]));
const PROMO_CATALOG = new Map(DEMO_PROMOTIONS.map((p) => [p.code.toUpperCase(), p]));

const OrderValidateSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1).max(120),
        quantity: z.number().int().min(1).max(20),
        customizationLabel: z.string().max(120).optional(),
        notes: z.string().max(240).optional(),
      })
    )
    .min(1)
    .max(30),
  fulfillmentType: z.enum(['delivery', 'collection']),
  promoCode: z.string().max(40).optional(),
  clientCatalogSnapshot: z
    .array(
      z.object({
        id: z.string(),
        name: z.string(),
        priceKes: z.number().min(0).max(500000),
        customizations: z
          .array(z.object({ label: z.string(), extraKes: z.number().min(0).max(50000) }))
          .optional(),
      })
    )
    .optional(),
});

const StkPushSchema = z.object({
  orderRef: z.string().min(4).max(40).regex(/^[A-Z0-9-]+$/),
  phone: z.string().min(9).max(20),
  amountKes: z.number().positive().max(150000),
});

const SandboxConfirmSchema = z.object({
  checkoutRequestId: z.string().min(5).max(120),
  outcome: z.enum(['confirm', 'cancel']),
});

const ReservationCheckSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  timeSlot: z.string().min(3).max(16),
  guests: z.number().int().min(1).max(24),
  existingGuestsBooked: z.number().int().min(0).max(500).default(0),
  seatingCapacity: z.number().int().min(1).max(500).default(DEMO_SETTINGS.seatingCapacity),
});

function normalizeKenyanPhone(phone: string): string | null {
  const digits = phone.replace(/[^\d]/g, '');
  if (/^254[17]\d{8}$/.test(digits)) return digits;
  if (/^0[17]\d{8}$/.test(digits)) return `254${digits.slice(1)}`;
  if (/^[17]\d{8}$/.test(digits)) return `254${digits}`;
  return null;
}

async function getDarajaAccessToken(): Promise<string> {
  const key = process.env.MPESA_CONSUMER_KEY!;
  const secret = process.env.MPESA_CONSUMER_SECRET!;
  const auth = Buffer.from(`${key}:${secret}`).toString('base64');
  const res = await fetch(`${MPESA_BASE_URL}/oauth/v1/generate?grant_type=client_credentials`, {
    headers: { Authorization: `Basic ${auth}` },
  });
  if (!res.ok) {
    throw new Error('Failed to authenticate with M-Pesa Daraja API.');
  }
  const data = (await res.json()) as { access_token?: string };
  if (!data.access_token) {
    throw new Error('Invalid OAuth response from Daraja API.');
  }
  return data.access_token;
}

function makeOrderRef(): string {
  const token = crypto.randomBytes(3).toString('hex').toUpperCase();
  const stamp = new Date().toISOString().slice(2, 10).replace(/-/g, '');
  return `TSH-${stamp}-${token}`;
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'the-savour-house-api',
    mpesaMode: MPESA_CONFIGURED ? (process.env.MPESA_ENV === 'production' ? 'live' : 'sandbox') : 'sandbox-simulation',
  });
});

app.get('/api/mpesa/status', (_req, res) => {
  res.json({
    configured: MPESA_CONFIGURED,
    mode: MPESA_CONFIGURED ? (process.env.MPESA_ENV === 'production' ? 'live' : 'sandbox') : 'sandbox-simulation',
    notice: MPESA_CONFIGURED
      ? 'M-Pesa Daraja API credentials detected on server.'
      : 'Running in labeled Daraja Sandbox Verification Mode. Add MPESA_* secrets in .env to send live STK pushes.',
  });
});

// Recalculates authoritative order totals on the server and returns an HMAC signature.
app.post('/api/orders/validate-and-sign', (req, res) => {
  const parsed = OrderValidateSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid order payload.', details: parsed.error.flatten() });
    return;
  }

  const { items, fulfillmentType, promoCode } = parsed.data;
  const lineSnapshots = [];
  let subtotalKes = 0;

  for (const entry of items) {
    const catalogItem = MENU_CATALOG.get(entry.itemId);
    if (!catalogItem) {
      res.status(400).json({ error: `Unknown or unavailable menu item: ${entry.itemId}` });
      return;
    }
    if (!catalogItem.available) {
      res.status(400).json({ error: `${catalogItem.name} is currently unavailable.` });
      return;
    }

    let extraKes = 0;
    let customizationLabel: string | undefined;
    if (entry.customizationLabel && catalogItem.customizations) {
      const match = catalogItem.customizations.find((c) => c.label === entry.customizationLabel);
      if (match) {
        extraKes = match.extraKes;
        customizationLabel = match.label;
      }
    }

    const unitTotal = catalogItem.priceKes + extraKes;
    const lineTotalKes = unitTotal * entry.quantity;
    subtotalKes += lineTotalKes;

    lineSnapshots.push({
      itemId: catalogItem.id,
      name: catalogItem.name,
      unitPriceKes: catalogItem.priceKes,
      quantity: entry.quantity,
      ...(customizationLabel ? { customizationLabel, customizationExtraKes: extraKes } : {}),
      lineTotalKes,
      ...(entry.notes ? { notes: entry.notes.slice(0, 240) } : {}),
    });
  }

  let discountKes = 0;
  let appliedPromoCode: string | undefined;
  if (promoCode && promoCode.trim().length > 0) {
    const normalized = promoCode.trim().toUpperCase();
    const promo = PROMO_CATALOG.get(normalized);
    if (promo && promo.active && subtotalKes >= promo.minOrderKes) {
      const today = new Date().toISOString().slice(0, 10);
      if (promo.expiresAt >= today) {
        discountKes =
          promo.discountType === 'percent'
            ? Math.round((subtotalKes * promo.discountValue) / 100)
            : Math.min(promo.discountValue, subtotalKes);
        appliedPromoCode = promo.code;
      }
    }
  }

  const deliveryFeeKes =
    fulfillmentType === 'delivery'
      ? subtotalKes >= DEMO_SETTINGS.freeDeliveryThresholdKes
        ? 0
        : DEMO_SETTINGS.deliveryFeeKes
      : 0;

  const totalKes = Math.max(0, subtotalKes - discountKes + deliveryFeeKes);
  const orderRef = makeOrderRef();

  const signingPayload = JSON.stringify({
    orderRef,
    subtotalKes,
    deliveryFeeKes,
    discountKes,
    totalKes,
    fulfillmentType,
    itemCount: lineSnapshots.length,
  });

  const pricingSignature = crypto
    .createHmac('sha256', SIGNING_SECRET)
    .update(signingPayload)
    .digest('hex');

  res.json({
    orderRef,
    items: lineSnapshots,
    subtotalKes,
    deliveryFeeKes,
    discountKes,
    totalKes,
    appliedPromoCode: appliedPromoCode ?? null,
    pricingSignature,
  });
});

// Initiates M-Pesa STK Push (live Daraja when configured, transparent sandbox verification otherwise)
app.post('/api/mpesa/stk-push', async (req, res) => {
  const parsed = StkPushSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Please provide a valid order reference, phone number, and amount.' });
    return;
  }

  const normalizedPhone = normalizeKenyanPhone(parsed.data.phone);
  if (!normalizedPhone) {
    res.status(400).json({ error: 'Enter a valid Kenyan M-Pesa phone number (e.g. 0712345678 or 254712345678).' });
    return;
  }

  const { orderRef, amountKes } = parsed.data;

  if (!MPESA_CONFIGURED) {
    const checkoutRequestId = `SANDBOX-STK-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    sandboxPayments.set(checkoutRequestId, {
      checkoutRequestId,
      orderRef,
      phone: normalizedPhone,
      amountKes: Math.round(amountKes),
      status: 'awaiting_verification',
      createdAt: Date.now(),
    });

    res.json({
      mode: 'sandbox-simulation',
      checkoutRequestId,
      status: 'awaiting_verification',
      message:
        'Sandbox verification request created. Confirm or cancel the test prompt below to simulate a verified Daraja callback.',
    });
    return;
  }

  try {
    const token = await getDarajaAccessToken();
    const shortcode = process.env.MPESA_SHORTCODE!;
    const passkey = process.env.MPESA_PASSKEY!;
    const now = new Date();
    const timestamp = now
      .toISOString()
      .replace(/[-:T.Z]/g, '')
      .slice(0, 14);
    const password = Buffer.from(`${shortcode}${passkey}${timestamp}`).toString('base64');
    const callbackUrl =
      process.env.MPESA_CALLBACK_URL ||
      `${process.env.APP_URL || 'http://localhost:3000'}/api/mpesa/callback`;

    const stkRes = await fetch(`${MPESA_BASE_URL}/mpesa/stkpush/v1/processrequest`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        BusinessShortCode: shortcode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: 'CustomerPayBillOnline',
        Amount: Math.round(amountKes),
        PartyA: normalizedPhone,
        PartyB: shortcode,
        PhoneNumber: normalizedPhone,
        CallBackURL: callbackUrl,
        AccountReference: orderRef,
        TransactionDesc: `The Savour House Order ${orderRef}`,
      }),
    });

    const payload = (await stkRes.json()) as {
      CheckoutRequestID?: string;
      ResponseCode?: string;
      CustomerMessage?: string;
      errorMessage?: string;
    };

    if (!stkRes.ok || payload.ResponseCode !== '0') {
      res.status(502).json({
        error: payload.errorMessage || 'M-Pesa Daraja could not initiate the payment prompt.',
      });
      return;
    }

    res.json({
      mode: process.env.MPESA_ENV === 'production' ? 'live' : 'sandbox',
      checkoutRequestId: payload.CheckoutRequestID,
      status: 'awaiting_verification',
      message: payload.CustomerMessage || 'Check your phone to complete the M-Pesa prompt.',
    });
  } catch (err) {
    console.error('M-Pesa STK error:', err);
    res.status(502).json({ error: 'Unable to reach M-Pesa Daraja API right now.' });
  }
});

// Explicit user-driven sandbox test verification (never claims paid automatically)
app.post('/api/mpesa/sandbox-confirm', (req, res) => {
  const parsed = SandboxConfirmSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid sandbox verification payload.' });
    return;
  }
  const record = sandboxPayments.get(parsed.data.checkoutRequestId);
  if (!record) {
    res.status(404).json({ error: 'Sandbox payment request not found or expired.' });
    return;
  }
  if (parsed.data.outcome === 'confirm') {
    const receipt = `SBX${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
    record.status = 'verified';
    record.mpesaReceipt = receipt;
    res.json({
      status: 'awaiting_verification',
      verifiedInSandbox: true,
      mpesaReceipt: receipt,
      message:
        'Sandbox callback simulated successfully. Payment remains flagged for staff verification in production.',
    });
  } else {
    record.status = 'failed';
    res.json({
      status: 'failed',
      verifiedInSandbox: false,
      message: 'Sandbox payment prompt was cancelled.',
    });
  }
});

app.post('/api/mpesa/callback', (req, res) => {
  const body = req.body as { Body?: { stkCallback?: { ResultCode?: number; CheckoutRequestID?: string } } };
  const cb = body?.Body?.stkCallback;
  if (cb?.CheckoutRequestID) {
    const record = sandboxPayments.get(cb.CheckoutRequestID);
    if (record) {
      record.status = cb.ResultCode === 0 ? 'verified' : 'failed';
    }
  }
  res.json({ ResultCode: 0, ResultDesc: 'Accepted' });
});

app.post('/api/reservations/check-availability', (req, res) => {
  const parsed = ReservationCheckSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: 'Invalid reservation request.' });
    return;
  }
  const { date, timeSlot, guests, existingGuestsBooked, seatingCapacity } = parsed.data;
  const remaining = Math.max(0, seatingCapacity - existingGuestsBooked);
  const available = guests <= remaining;

  const today = new Date().toISOString().slice(0, 10);
  if (date < today) {
    res.status(400).json({ error: 'Reservation date cannot be in the past.', available: false });
    return;
  }

  const bookingRef = available
    ? `RES-${date.replace(/-/g, '').slice(2)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
    : null;

  res.json({
    available,
    date,
    timeSlot,
    guests,
    remainingSeats: remaining,
    seatingCapacity,
    bookingRef,
    message: available
      ? `${remaining} seats available for ${timeSlot}.`
      : `Only ${remaining} seat(s) left for ${timeSlot}. Please pick another time slot.`,
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`The Savour House server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
