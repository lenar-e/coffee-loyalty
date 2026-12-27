import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { API_ERRORS, type ApiErrorCode } from './api.exception';

export class ApiErrorDto {
  @ApiProperty({ enum: Object.keys(API_ERRORS), example: 'VALIDATION_FAILED' })
  code!: ApiErrorCode;

  @ApiProperty({ description: 'For developers, not for showing to the client' })
  message!: string;

  @ApiProperty({ description: 'Finds the request in the logs' })
  requestId!: string;

  @ApiPropertyOptional({ type: [String], description: 'Broken validation rules' })
  details?: string[];
}
