import { Module } from '@nestjs/common';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { PaymentUrlService } from './payment-url.service';
import { MailModule } from '../mail/mail.module';
import { AuditModule } from '../audit/audit.module';

@Module({
  imports:     [MailModule, AuditModule],
  controllers: [OrdersController],
  providers:   [OrdersService, PaymentUrlService],
  exports:     [OrdersService],
})
export class OrdersModule {}
