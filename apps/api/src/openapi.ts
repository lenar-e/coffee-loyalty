import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, type OpenAPIObject, SwaggerModule } from '@nestjs/swagger';
import { ApiErrorDto } from './common/errors/api-error.dto';

const error = (status: number, description: string) => ({
  status,
  description,
  type: ApiErrorDto,
});

export function createOpenApiDocument(app: INestApplication): OpenAPIObject {
  const options = new DocumentBuilder()
    .setTitle('Loyalty API')
    .setDescription(
      'Internal API for the Telegram bot. Errors always have the same shape, see ApiErrorDto. ' +
        'Send X-Request-Id (UUID) to link the logs of the bot and the API.',
    )
    .setVersion('0.0.0')
    .addBearerAuth({ type: 'http', scheme: 'bearer', description: 'SERVICE_TOKEN' }, 'service')
    .addSecurityRequirements('service')
    .addGlobalResponse(
      error(400, 'Invalid request'),
      error(401, 'Service token is missing or invalid'),
      error(500, 'Internal error'),
    )
    .build();
  return SwaggerModule.createDocument(app, options);
}
