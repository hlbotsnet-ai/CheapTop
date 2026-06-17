import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatAiService } from './chat-ai.service';
import { JwtModule } from '@nestjs/jwt';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? 'fallback_secret',
      signOptions: { expiresIn: 900 },
    }),
  ],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, ChatAiService],
  exports: [ChatService, ChatGateway],
})
export class SupportModule {}
