import { IsString, IsOptional, IsArray } from 'class-validator';

export class GenerateContentDto {
  @IsString()
  title: string;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keywords?: string[];

  @IsOptional()
  @IsString()
  tone?: string;

  @IsOptional()
  @IsString()
  language?: string;
}

export class TranslateDto {
  @IsString()
  text: string;

  @IsString()
  target_language: string;

  @IsOptional()
  @IsString()
  source_language?: string;
}

export class ChatDto {
  @IsString()
  message: string;

  @IsOptional()
  @IsArray()
  history?: { role: 'user' | 'assistant'; content: string }[];
}
