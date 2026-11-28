import { UserAccount } from './users/domain/user-account';

declare global {
  namespace Express {
    interface Request {
      user?: UserAccount;
    }
  }
}
