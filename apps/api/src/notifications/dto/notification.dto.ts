import { IsString, IsOptional, IsObject } from 'class-validator';

export class CreateNotificationDto {
  @IsOptional()
  @IsString()
  user_id?: string;

  @IsString()
  type: string;

  @IsString()
  title: string;

  @IsOptional()
  @IsString()
  body?: string;

  @IsOptional()
  @IsObject()
  data?: Record<string, any>;
}
