import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument } from 'mongoose';

export type UserDocument = HydratedDocument<User>;

export interface PublicUser {
  id: string;
  name: string;
  email: string;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function sanitizeUserTransform(_doc: unknown, ret: Record<string, unknown>) {
  const rawId = ret._id as string | { toString(): string } | undefined;
  if (rawId !== undefined) {
    ret.id = typeof rawId === 'string' ? rawId : rawId.toString();
  }
  delete ret._id;
  delete ret.__v;
  delete ret.password;
  return ret;
}

@Schema({
  timestamps: true,
  toJSON: {
    virtuals: true,
    transform: sanitizeUserTransform,
  },
  toObject: {
    virtuals: true,
    transform: sanitizeUserTransform,
  },
})
export class User {
  @Prop({
    type: String,
    required: true,
    trim: true,
    minlength: 3,
  })
  name: string;

  @Prop({
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    match: EMAIL_REGEX,
  })
  email: string;

  @Prop({
    type: String,
    required: true,
    select: false,
  })
  password: string;
}

export const UserSchema = SchemaFactory.createForClass(User);

/**
 * Projects a UserDocument into the safe public shape returned by API endpoints.
 */
export function toPublicUser(user: UserDocument): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}
