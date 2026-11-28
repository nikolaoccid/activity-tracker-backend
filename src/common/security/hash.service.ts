import { Injectable } from '@nestjs/common';
import { compare, hash, hashSync } from 'bcrypt';

const SALT_ROUNDS = 10;

@Injectable()
export class HashService {
  /** A valid hash nobody has the password for, to compare against when there is no real one. */
  readonly unusableHash = hashSync('no-account', SALT_ROUNDS);

  hashPassword(password: string): Promise<string> {
    return hash(password, SALT_ROUNDS);
  }

  isMatch(password: string, passwordHash: string): Promise<boolean> {
    return compare(password, passwordHash);
  }
}
