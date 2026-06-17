import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import Anthropic from '@anthropic-ai/sdk';
import { GenerateContentDto, TranslateDto, ChatDto } from './dto/ai.dto';

@Injectable()
export class AiService {
  private client: Anthropic | null = null;

  private getClient(): Anthropic {
    if (!this.client) {
      const apiKey = process.env.ANTHROPIC_API_KEY;
      if (!apiKey) {
        throw new ServiceUnavailableException('AI service not configured');
      }
      this.client = new Anthropic({ apiKey });
    }
    return this.client;
  }

  async generateContent(dto: GenerateContentDto) {
    const keywords = dto.keywords?.join(', ') ?? '';
    const tone = dto.tone ?? 'professional';
    const language = dto.language ?? 'Vietnamese';

    const prompt = `Write a detailed article in ${language} about: "${dto.title}".
${keywords ? `Keywords to include: ${keywords}.` : ''}
Tone: ${tone}.
Include: introduction, 3-5 main sections with subheadings, and a conclusion.
Return the article in Markdown format.`;

    const response = await this.getClient().messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];
    return {
      content: content.type === 'text' ? content.text : '',
      tokens_used: response.usage.input_tokens + response.usage.output_tokens,
    };
  }

  async translate(dto: TranslateDto) {
    const from = dto.source_language ? `from ${dto.source_language} ` : '';
    const prompt = `Translate the following text ${from}to ${dto.target_language}. Return only the translated text without any explanation.\n\n${dto.text}`;

    const response = await this.getClient().messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      messages: [{ role: 'user', content: prompt }],
    });

    const content = response.content[0];
    return {
      translated: content.type === 'text' ? content.text : '',
      target_language: dto.target_language,
      tokens_used: response.usage.input_tokens + response.usage.output_tokens,
    };
  }

  async chat(dto: ChatDto) {
    const history = dto.history ?? [];

    const systemPrompt = `You are a helpful customer support assistant for CheapTop, a game top-up platform.
You help users with questions about game top-ups, orders, payments, and account issues.
Always be friendly, concise, and helpful. If you cannot answer a question, suggest contacting human support.`;

    const messages: Anthropic.MessageParam[] = [
      ...history.map((h) => ({ role: h.role, content: h.content })),
      { role: 'user', content: dto.message },
    ];

    const response = await this.getClient().messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 512,
      system: systemPrompt,
      messages,
    });

    const content = response.content[0];
    return {
      reply: content.type === 'text' ? content.text : '',
      tokens_used: response.usage.input_tokens + response.usage.output_tokens,
    };
  }
}
