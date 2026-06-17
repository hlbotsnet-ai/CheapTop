import { IsString, IsOptional, IsIn, MinLength, ValidateNested, IsArray, IsInt } from 'class-validator';
import { Type } from 'class-transformer';

// ─── Chat Conversations ───────────────────────────────────────

export class CreateConversationDto {
  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  game_slug?: string;

  @IsOptional()
  @IsString()
  game_name?: string;
}

export class UpdateConversationDto {
  @IsOptional()
  @IsIn(['open', 'pending', 'resolved', 'closed'])
  status?: string;

  @IsOptional()
  @IsIn(['low', 'normal', 'high', 'urgent'])
  priority?: string;

  @IsOptional()
  @IsString()
  assigned_to?: string;
}

export class AttachmentDto {
  @IsString() url: string;
  @IsString() name: string;
  @IsInt()    size: number;
  @IsString() type: string;
}

export class SendMessageDto {
  @IsString()
  @IsOptional()
  content?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AttachmentDto)
  attachments?: AttachmentDto[];
}
