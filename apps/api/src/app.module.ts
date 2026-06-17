import 'dotenv/config';
import { Module } from '@nestjs/common';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { APP_GUARD } from '@nestjs/core';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { HealthModule } from './health/health.module';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { PagesModule } from './pages/pages.module';
import { MediaModule } from './media/media.module';
import { MenusModule } from './menus/menus.module';
import { SettingsModule } from './settings/settings.module';
import { BannersModule } from './banners/banners.module';
import { AuditModule } from './audit/audit.module';
import { SeoModule } from './seo/seo.module';
import { UsersModule } from './users/users.module';
import { NotificationsModule } from './notifications/notifications.module';
import { GamesModule } from './games/games.module';
import { OrdersModule } from './orders/orders.module';
import { CouponsModule } from './coupons/coupons.module';
import { LoyaltyModule } from './loyalty/loyalty.module';
import { BuilderModule } from './builder/builder.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { SupportModule } from './support/support.module';
import { AiModule } from './ai/ai.module';
import { SearchModule } from './search/search.module';
import { MailModule } from './mail/mail.module';

@Module({
  imports: [
    ThrottlerModule.forRoot([
      { name: 'short', ttl: 1000, limit: 10 },
      { name: 'medium', ttl: 60_000, limit: 200 },
    ]),
    PrismaModule, AuditModule, HealthModule, AuthModule,
    PagesModule, MediaModule, MenusModule, SettingsModule, BannersModule,
    SeoModule, BuilderModule, AnalyticsModule,
    UsersModule, NotificationsModule, SupportModule,
    GamesModule, OrdersModule, CouponsModule, LoyaltyModule,
    AiModule, SearchModule, MailModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
  ],
})
export class AppModule {}
