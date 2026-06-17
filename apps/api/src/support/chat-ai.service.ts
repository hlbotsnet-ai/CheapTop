import { Injectable, Logger } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';

@Injectable()
export class ChatAiService {
  private readonly logger = new Logger(ChatAiService.name);
  private client: Anthropic | null = null;

  private getClient(): Anthropic | null {
    if (!process.env.ANTHROPIC_API_KEY) return null;
    if (!this.client) this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    return this.client;
  }

  async suggestReply(messages: { sender_role: string; content: string }[]): Promise<string | null> {
    const client = this.getClient();
    if (!client) return null;

    const history = messages
      .filter((m) => m.sender_role !== 'system')
      .slice(-8) // last 8 messages for context
      .map((m) => `[${m.sender_role === 'user' ? 'Khách hàng' : 'Agent'}]: ${m.content}`)
      .join('\n');

    try {
      const response = await client.messages.create({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 300,
        system: `Bạn là trợ lý hỗ trợ cho nền tảng nạp game CheapTop. Dựa trên lịch sử chat, hãy gợi ý một câu trả lời ngắn gọn, chuyên nghiệp, thân thiện cho agent. Chỉ trả về nội dung câu trả lời gợi ý, không giải thích thêm. Dùng ngôn ngữ phù hợp với khách hàng (tiếng Việt hoặc tiếng Anh tùy theo ngôn ngữ họ dùng).`,
        messages: [
          {
            role: 'user',
            content: `Lịch sử hội thoại:\n${history}\n\nHãy gợi ý câu trả lời cho agent:`,
          },
        ],
      });

      const text = response.content[0];
      return text.type === 'text' ? text.text.trim() : null;
    } catch (err) {
      this.logger.warn(`AI suggestion error: ${err.message}`);
      return null;
    }
  }
}
