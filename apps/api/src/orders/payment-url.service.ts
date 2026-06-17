import { Injectable } from '@nestjs/common';
import { createHmac } from 'crypto';

@Injectable()
export class PaymentUrlService {
  // ─── VNPay ───────────────────────────────────────────────────

  buildVnpayUrl(orderId: string, amount: number, orderInfo: string): string {
    const tmnCode    = process.env.VNPAY_TMN_CODE    ?? '';
    const hashSecret = process.env.VNPAY_HASH_SECRET ?? '';
    const vnpUrl     = process.env.VNPAY_URL         ?? 'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html';
    const returnUrl  = `${process.env.WEB_URL ?? 'http://localhost:3000'}/payment/vnpay-return`;

    const now   = new Date();
    const createDate = formatVnpDate(now);
    const expireDate = formatVnpDate(new Date(now.getTime() + 15 * 60_000));

    const params: Record<string, string> = {
      vnp_Version:    '2.1.0',
      vnp_Command:    'pay',
      vnp_TmnCode:    tmnCode,
      vnp_Amount:     String(amount * 100),   // VNPay expects amount × 100
      vnp_CurrCode:   'VND',
      vnp_TxnRef:     orderId,
      vnp_OrderInfo:  orderInfo,
      vnp_OrderType:  'other',
      vnp_Locale:     'vn',
      vnp_ReturnUrl:  returnUrl,
      vnp_IpAddr:     '127.0.0.1',
      vnp_CreateDate: createDate,
      vnp_ExpireDate: expireDate,
    };

    const sorted  = sortObject(params);
    const query   = new URLSearchParams(sorted).toString();
    const signed  = createHmac('sha512', hashSecret).update(query).digest('hex');

    return `${vnpUrl}?${query}&vnp_SecureHash=${signed}`;
  }

  // ─── MoMo ────────────────────────────────────────────────────

  async buildMomoUrl(orderId: string, amount: number, orderInfo: string): Promise<string> {
    const partnerCode = process.env.MOMO_PARTNER_CODE ?? '';
    const accessKey   = process.env.MOMO_ACCESS_KEY   ?? '';
    const secretKey   = process.env.MOMO_SECRET_KEY   ?? '';
    const momoUrl     = process.env.MOMO_URL           ?? 'https://test-payment.momo.vn/v2/gateway/api/create';
    const returnUrl   = `${process.env.WEB_URL ?? 'http://localhost:3000'}/payment/momo-return`;
    const notifyUrl   = `${process.env.API_URL ?? 'http://localhost:3001'}/api/v1/payments/webhook`;
    const requestId   = `${partnerCode}-${orderId}-${Date.now()}`;

    const rawSignature =
      `accessKey=${accessKey}` +
      `&amount=${amount}` +
      `&extraData=` +
      `&ipnUrl=${notifyUrl}` +
      `&orderId=${orderId}` +
      `&orderInfo=${orderInfo}` +
      `&partnerCode=${partnerCode}` +
      `&redirectUrl=${returnUrl}` +
      `&requestId=${requestId}` +
      `&requestType=payWithMethod`;

    const signature = createHmac('sha256', secretKey).update(rawSignature).digest('hex');

    const body = {
      partnerCode,
      accessKey,
      requestId,
      amount,
      orderId,
      orderInfo,
      redirectUrl: returnUrl,
      ipnUrl:      notifyUrl,
      extraData:   '',
      requestType: 'payWithMethod',
      signature,
      lang:        'vi',
    };

    const res = await fetch(momoUrl, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(body),
    });

    const json = await res.json() as { payUrl?: string; resultCode: number; message: string };

    if (json.resultCode !== 0 || !json.payUrl) {
      throw new Error(`MoMo error ${json.resultCode}: ${json.message}`);
    }

    return json.payUrl;
  }
}

// ─── Helpers ─────────────────────────────────────────────────

function formatVnpDate(d: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return (
    String(d.getFullYear()) +
    pad(d.getMonth() + 1) +
    pad(d.getDate()) +
    pad(d.getHours()) +
    pad(d.getMinutes()) +
    pad(d.getSeconds())
  );
}

function sortObject(obj: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)));
}
