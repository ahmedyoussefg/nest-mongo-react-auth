import { ConflictException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from './user.schema';

export interface CreateUserInput {
  name: string;
  email: string;
  passwordHash: string;
}

interface MongoServerErrorLike {
  code?: number;
  keyPattern?: Record<string, unknown>;
}

function isDuplicateEmailError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false;
  }
  const mongoErr = error as MongoServerErrorLike;
  if (mongoErr.code !== 11000) {
    return false;
  }
  return !mongoErr.keyPattern || 'email' in mongoErr.keyPattern;
}

@Injectable()
export class UsersService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
  ) {}

  async create(input: CreateUserInput): Promise<UserDocument> {
    try {
      return await this.userModel.create({
        name: input.name.trim(),
        email: input.email.trim().toLowerCase(),
        password: input.passwordHash,
      });
    } catch (error: unknown) {
      if (isDuplicateEmailError(error)) {
        throw new ConflictException(
          'An account with this email already exists',
        );
      }
      throw error;
    }
  }

  async findByEmailWithPassword(email: string): Promise<UserDocument | null> {
    return this.userModel
      .findOne({ email: email.trim().toLowerCase() })
      .select('+password')
      .exec();
  }

  async findById(id: string): Promise<UserDocument | null> {
    return this.userModel.findById(id).exec();
  }
}
