import { HashService } from '../common/security/hash.service';
import { UserRole } from '../users/domain/user-role';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';
import { InvalidCredentialsError } from './domain/auth-errors';
import { TokenService } from './token.service';

describe('AuthService', () => {
  const user = {
    id: 1,
    email: 'ana@example.com',
    name: 'Ana',
    role: UserRole.Admin,
    passwordHash: 'stored-hash',
  };

  let usersService: { findAccountByEmail: jest.Mock };
  let hashService: { isMatch: jest.Mock; unusableHash: string };
  let tokenService: { sign: jest.Mock };
  let service: AuthService;

  beforeEach(() => {
    usersService = { findAccountByEmail: jest.fn() };
    hashService = { isMatch: jest.fn(), unusableHash: 'unusable-hash' };
    tokenService = { sign: jest.fn().mockReturnValue('signed-token') };
    service = new AuthService(
      usersService as unknown as UsersService,
      hashService as unknown as HashService,
      tokenService as unknown as TokenService,
    );
  });

  describe('getUserByLoginCredentials', () => {
    it('returns the user when the password matches', async () => {
      usersService.findAccountByEmail.mockResolvedValue(user);
      hashService.isMatch.mockResolvedValue(true);

      await expect(
        service.getUserByLoginCredentials({ email: user.email, password: 'right' }),
      ).resolves.toBe(user);
      expect(hashService.isMatch).toHaveBeenCalledWith('right', 'stored-hash');
    });

    it('returns undefined when the password is wrong', async () => {
      usersService.findAccountByEmail.mockResolvedValue(user);
      hashService.isMatch.mockResolvedValue(false);

      await expect(
        service.getUserByLoginCredentials({ email: user.email, password: 'wrong' }),
      ).resolves.toBeUndefined();
    });

    it('spends the same hashing work on an unknown email so timing does not reveal it', async () => {
      usersService.findAccountByEmail.mockResolvedValue(null);

      await expect(
        service.getUserByLoginCredentials({ email: 'nobody@example.com', password: 'x' }),
      ).resolves.toBeUndefined();
      expect(hashService.isMatch).toHaveBeenCalledWith('x', 'unusable-hash');
    });
  });

  describe('login', () => {
    it('issues a token for valid credentials', async () => {
      usersService.findAccountByEmail.mockResolvedValue(user);
      hashService.isMatch.mockResolvedValue(true);

      await expect(service.login({ email: user.email, password: 'right' })).resolves.toEqual({
        token: 'signed-token',
      });
      expect(tokenService.sign).toHaveBeenCalledWith(user);
    });

    it('rejects invalid credentials with a domain error', async () => {
      usersService.findAccountByEmail.mockResolvedValue(user);
      hashService.isMatch.mockResolvedValue(false);

      await expect(service.login({ email: user.email, password: 'wrong' })).rejects.toBeInstanceOf(
        InvalidCredentialsError,
      );
      expect(tokenService.sign).not.toHaveBeenCalled();
    });
  });
});
