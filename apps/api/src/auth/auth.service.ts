import {
  Injectable,
  UnauthorizedException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as argon2 from 'argon2';
import { createHash, randomUUID } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';
import { LoginDto, RegisterDto, ChangePasswordDto } from './dto/auth.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

const WEB_URL = process.env.WEB_URL ?? 'http://localhost:3000';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly mail: MailService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: { roles: { include: { role: true } } },
    });

    if (!user || !user.is_active) throw new UnauthorizedException('Invalid credentials');

    const valid = await argon2.verify(user.password_hash, dto.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user);
  }

  async register(dto: RegisterDto) {
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email } });
    if (exists) throw new ConflictException('Email already in use');

    const hash = await argon2.hash(dto.password);
    const customerRole = await this.prisma.role.findUnique({ where: { name: 'customer' } });

    const user = await this.prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: { email: dto.email, password_hash: hash, full_name: dto.full_name, is_active: true },
      });
      if (customerRole) {
        await tx.userRole.create({ data: { user_id: created.id, role_id: customerRole.id } });
      }
      return tx.user.findUnique({
        where: { id: created.id },
        include: { roles: { include: { role: true } } },
      });
    });

    const result = await this.issueTokens(user);

    // Send verification email asynchronously — don't block registration
    this.sendVerificationEmail(user!.id).catch(() => {});

    return result;
  }

  async refresh(token: string) {
    const tokenHash = createHash('sha256').update(token).digest('hex');
    const stored = await this.prisma.refreshToken.findUnique({
      where: { token_hash: tokenHash },
      include: { user: { include: { roles: { include: { role: true } } } } },
    });

    if (!stored || stored.revoked || stored.expires_at < new Date()) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.prisma.refreshToken.update({ where: { id: stored.id }, data: { revoked: true } });
    return this.issueTokens(stored.user);
  }

  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new UnauthorizedException();

    const valid = await argon2.verify(user.password_hash, dto.current_password);
    if (!valid) throw new BadRequestException('Current password is incorrect');

    const hash = await argon2.hash(dto.new_password);
    await this.prisma.user.update({ where: { id: userId }, data: { password_hash: hash } });
    await this.prisma.refreshToken.updateMany({
      where: { user_id: userId, revoked: false },
      data: { revoked: true },
    });
  }

  async logout(refreshToken: string) {
    const tokenHash = createHash('sha256').update(refreshToken).digest('hex');
    await this.prisma.refreshToken.updateMany({
      where: { token_hash: tokenHash },
      data: { revoked: true },
    });
  }

  // ─── Forgot / Reset password ─────────────────────────────────

  async forgotPassword(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    // Always return 204 to prevent email enumeration
    if (!user || !user.is_active) return;

    // Invalidate existing tokens
    await this.prisma.passwordResetToken.updateMany({
      where: { user_id: user.id, used: false },
      data: { used: true },
    });

    const rawToken = randomUUID();
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour

    await this.prisma.passwordResetToken.create({
      data: { user_id: user.id, token_hash: tokenHash, expires_at: expires },
    });

    const resetUrl = `${WEB_URL}/reset-password?token=${rawToken}`;
    await this.mail.sendPasswordReset({ to: user.email, name: user.full_name ?? 'Bạn', resetUrl });
  }

  async resetPassword(rawToken: string, newPassword: string) {
    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException('Password must be at least 8 characters');
    }

    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const record = await this.prisma.passwordResetToken.findUnique({ where: { token_hash: tokenHash } });

    if (!record || record.used || record.expires_at < new Date()) {
      throw new BadRequestException('Invalid or expired reset token');
    }

    const hash = await argon2.hash(newPassword);

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.user_id }, data: { password_hash: hash } }),
      this.prisma.passwordResetToken.update({ where: { id: record.id }, data: { used: true } }),
      this.prisma.refreshToken.updateMany({
        where: { user_id: record.user_id, revoked: false },
        data: { revoked: true },
      }),
    ]);
  }

  // ─── Email verification ──────────────────────────────────────

  async sendVerificationEmail(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.is_email_verified) return;

    // Invalidate existing
    await this.prisma.emailVerificationToken.updateMany({
      where: { user_id: userId, used: false },
      data: { used: true },
    });

    const rawToken = randomUUID();
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000); // 24 hours

    await this.prisma.emailVerificationToken.create({
      data: { user_id: userId, token_hash: tokenHash, expires_at: expires },
    });

    const verifyUrl = `${WEB_URL}/verify-email?token=${rawToken}`;
    await this.mail.sendEmailVerification({ to: user.email, name: user.full_name ?? 'Bạn', verifyUrl });
  }

  async verifyEmail(rawToken: string) {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const record = await this.prisma.emailVerificationToken.findUnique({ where: { token_hash: tokenHash } });

    if (!record || record.used || record.expires_at < new Date()) {
      throw new BadRequestException('Invalid or expired verification token');
    }

    await this.prisma.$transaction([
      this.prisma.user.update({ where: { id: record.user_id }, data: { is_email_verified: true } }),
      this.prisma.emailVerificationToken.update({ where: { id: record.id }, data: { used: true } }),
    ]);
  }

  // ─── Internal ────────────────────────────────────────────────

  private async issueTokens(user: any) {
    const roles = user.roles?.map((ur: any) => ur.role.name) ?? [];
    const payload: JwtPayload = { sub: user.id, email: user.email, roles };
    const access_token = this.jwt.sign(payload);

    const refreshExpiry = new Date();
    refreshExpiry.setSeconds(
      refreshExpiry.getSeconds() + parseInt(process.env.JWT_REFRESH_TTL ?? '604800', 10),
    );

    const rawToken = randomUUID();
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    await this.prisma.refreshToken.create({
      data: { user_id: user.id, token_hash: tokenHash, expires_at: refreshExpiry },
    });

    const { password_hash: _, totp_secret: __, ...safeUser } = user;

    return {
      access_token,
      refresh_token: rawToken,
      token_type: 'Bearer',
      expires_in: parseInt(process.env.JWT_ACCESS_TTL ?? '900', 10),
      user: safeUser,
    };
  }
}
