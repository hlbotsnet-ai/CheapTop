import { IsString, IsOptional } from 'class-validator';

export class UpsertSeoDto {
  @IsOptional()
  @IsString()
  meta_title?: string;

  @IsOptional()
  @IsString()
  meta_desc?: string;

  @IsOptional()
  @IsString()
  og_title?: string;

  @IsOptional()
  @IsString()
  og_desc?: string;

  @IsOptional()
  @IsString()
  og_image?: string;

  @IsOptional()
  @IsString()
  canonical_url?: string;

  @IsOptional()
  @IsString()
  robots?: string;
}
