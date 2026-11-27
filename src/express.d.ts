import { UserAccount } from './users/domain/user-account';

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace -- the only way to extend Express's Request
  namespace Express {
    interface Request {
      user?: UserAccount;
    }
  }
}
