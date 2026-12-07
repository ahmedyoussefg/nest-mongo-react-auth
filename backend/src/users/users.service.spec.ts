import { ConflictException } from '@nestjs/common';
import { getModelToken } from '@nestjs/mongoose';
import { Test, TestingModule } from '@nestjs/testing';
import { User } from './user.schema';
import { UsersService } from './users.service';

describe('UsersService', () => {
  let service: UsersService;

  const mockUserModel = {
    create: jest.fn(),
    findOne: jest.fn(),
    findById: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getModelToken(User.name),
          useValue: mockUserModel,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('normalizes email and trims name on create', async () => {
    const createdDoc = {
      id: 'user-id-1',
      name: 'Jane Doe',
      email: 'jane@example.com',
    };
    mockUserModel.create.mockResolvedValue(createdDoc);

    const result = await service.create({
      name: '  Jane Doe  ',
      email: '  JANE@Example.com ',
      passwordHash: 'hashed-pw',
    });

    expect(mockUserModel.create).toHaveBeenCalledWith({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'hashed-pw',
    });
    expect(result).toBe(createdDoc);
  });

  it('throws ConflictException on MongoDB duplicate key error (11000)', async () => {
    mockUserModel.create.mockRejectedValue({
      code: 11000,
      keyPattern: { email: 1 },
    });

    await expect(
      service.create({
        name: 'Jane Doe',
        email: 'jane@example.com',
        passwordHash: 'hashed-pw',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rethrows unexpected database errors', async () => {
    mockUserModel.create.mockRejectedValue(new Error('DB connection lost'));

    await expect(
      service.create({
        name: 'Jane Doe',
        email: 'jane@example.com',
        passwordHash: 'hashed-pw',
      }),
    ).rejects.toThrow('DB connection lost');
  });

  it('selects +password when finding user by email for signin', async () => {
    const exec = jest.fn().mockResolvedValue(null);
    const select = jest.fn().mockReturnValue({ exec });
    mockUserModel.findOne.mockReturnValue({ select });

    await service.findByEmailWithPassword('  JANE@Example.COM ');

    expect(mockUserModel.findOne).toHaveBeenCalledWith({
      email: 'jane@example.com',
    });
    expect(select).toHaveBeenCalledWith('+password');
    expect(exec).toHaveBeenCalled();
  });
});
