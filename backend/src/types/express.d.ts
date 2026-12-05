import { UserTokenPayload } from './api.types';

declare global {
  namespace Express {
    interface Request {
      user?: UserTokenPayload;
      rawBody?: string;
    }
  }
}

export {};
