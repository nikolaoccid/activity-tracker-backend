import { UserRole } from './user-role';

/** A user as the rest of the system sees them: who they are, what they may do, how they sign in. */
export interface UserAccount {
  id: number;
  email: string;
  name: string;
  role: UserRole;
  passwordHash: string;
}
