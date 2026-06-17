import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { createHmac, timingSafeEqual } from 'crypto';

@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const provider: string = req.body?.provider ?? '';

    // Skip verification if no secret configured (dev/test)
    const secret = this.getSecret(provider);
    if (!secret) return true;

    const rawBody: Buffer = req.rawBody;
    if (!rawBody) throw new UnauthorizedException('Missing raw body');

    const signature = this.extractSignature(provider, req.headers);
    if (!signature) throw new UnauthorizedException('Missing webhook signature');

    const expected = createHmac('sha256', secret)
      .update(rawBody)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'hex');
    const expBuf = Buffer.from(expected, 'hex');

    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      throw new UnauthorizedException('Invalid webhook signature');
    }

    return true;
  }

  private getSecret(provider: string): string | undefined {
    switch (provider) {
      case 'momo':   return process.env.MOMO_WEBHOOK_SECRET;
      case 'vnpay':  return process.env.VNPAY_WEBHOOK_SECRET;
      case 'stripe': return process.env.STRIPE_WEBHOOK_SECRET;
      default:       return undefined;
    }
  }

  private extractSignature(provider: string, headers: Record<string, string>): string | undefined {
    switch (provider) {
      case 'momo':   return headers['x-momo-signature'];
      case 'vnpay':  return headers['x-vnpay-signature'];
      case 'stripe': {
        // Stripe sends "t=...,v1=..." — extract v1 value
        const sig = headers['stripe-signature'] ?? '';
        const match = sig.match(/v1=([a-f0-9]+)/);
        return match?.[1];
      }
      default: return undefined;
    }
  }
}
