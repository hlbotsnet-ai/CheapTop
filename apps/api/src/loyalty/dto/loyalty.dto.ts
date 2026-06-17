import { IsString, IsInt, IsOptional, IsIn, Min } from 'class-validator';

export class EarnPointsDto {
  @IsString()
  user_id: string;

  @IsInt()
  @Min(1)
  amount: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  reference?: string;
}

export class RedeemPointsDto {
  @IsInt()
  @Min(1)
  amount: number;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  reference?: string;
}
