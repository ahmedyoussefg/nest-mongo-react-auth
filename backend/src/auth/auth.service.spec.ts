import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { UserDocument } from '../users/user.schema';
import { UsersService } from '../users/users.service';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let service: AuthService;

  const mockUsersService = {
    create: jest.fn(),
    findByEmailWithPassword: jest.fn(),
  };

  const mockJwtService = {
    signAsync: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  describe('signup', () => {
    it('hashes password, creates user, and returns accessToken and safe user object', async () => {
      mockUsersService.create.mockImplementation(
        ({
          name,
          email,
          passwordHash,
        }: {
          name: string;
          email: string;
          passwordHash: string;
        }) => {
          expect(passwordHash).not.toBe('StrongP@ss1');
          expect(passwordHash.startsWith('$2')).toBe(true);
          return Promise.resolve({
            id: '507f1f77bcf86cd799439011',
            name,
            email,
            password: passwordHash,
          } as unknown as UserDocument);
        },
      );
      mockJwtService.signAsync.mockResolvedValue('signed-jwt-token');

      const result = await service.signup({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'StrongP@ss1',
      });

      expect(mockJwtService.signAsync).toHaveBeenCalledWith({
        sub: '507f1f77bcf86cd799439011',
        email: 'jane@example.com',
      });
      expect(result).toEqual({
        accessToken: 'signed-jwt-token',
        user: {
          id: '507f1f77bcf86cd799439011',
          name: 'Jane Doe',
          email: 'jane@example.com',
        },
      });
      expect(
        (result.user as unknown as Record<string, unknown>).password,
      ).toBeUndefined();
    });

    it('propagates ConflictException when email already exists', async () => {
      mockUsersService.create.mockRejectedValue(
        new ConflictException('An account with this email already exists'),
      );

      await expect(
        service.signup({
          name: 'Jane Doe',
          email: 'jane@example.com',
          password: 'StrongP@ss1',
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('signin', () => {
    it('returns accessToken and user when credentials are valid', async () => {
      const passwordHash = await bcrypt.hash('StrongP@ss1', 10);
      mockUsersService.findByEmailWithPassword.mockResolvedValue({
        id: '507f1f77bcf86cd799439011',
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: passwordHash,
      });
      mockJwtService.signAsync.mockResolvedValue('signed-jwt-token');

      const result = await service.signin({
        email: 'jane@example.com',
        password: 'StrongP@ss1',
      });

      expect(result).toEqual({
        accessToken: 'signed-jwt-token',
        user: {
          id: '507f1f77bcf86cd799439011',
          name: 'Jane Doe',
          email: 'jane@example.com',
        },
      });
    });

    it('throws generic UnauthorizedException when user is not found', async () => {
      mockUsersService.findByEmailWithPassword.mockResolvedValue(null);

      await expect(
        service.signin({
          email: 'missing@example.com',
          password: 'StrongP@ss1',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
    });

    it('throws identical generic UnauthorizedException when password is wrong', async () => {
      const passwordHash = await bcrypt.hash('StrongP@ss1', 10);
      mockUsersService.findByEmailWithPassword.mockResolvedValue({
        id: '507f1f77bcf86cd799439011',
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: passwordHash,
      });

      await expect(
        service.signin({
          email: 'jane@example.com',
          password: 'WrongPassword1!',
        }),
      ).rejects.toThrow(new UnauthorizedException('Invalid email or password'));
    });
  });
});
