import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC = 'isPublic';

/** Opens a route without the service token. Every other route is closed by default. */
export const Public = () => SetMetadata(IS_PUBLIC, true);
