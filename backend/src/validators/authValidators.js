import { z } from 'zod';

const MAX_USERNAME_LENGTH = 64;
const MAX_PASSWORD_LENGTH = 128;
export const MIN_NEW_PASSWORD_LENGTH = 12;
export const MAX_BCRYPT_PASSWORD_BYTES = 72;

export const adminAccessBodySchema = z.object({
  accessCode: z.string().min(1).max(MAX_PASSWORD_LENGTH),
});

export const loginBodySchema = z.object({
  username: z
    .string({ required_error: 'Username is required', invalid_type_error: 'Username must be text' })
    .trim()
    .min(1, 'Username is required')
    .max(MAX_USERNAME_LENGTH, `Username must be at most ${MAX_USERNAME_LENGTH} characters`),
  password: z
    .string({ required_error: 'Password is required', invalid_type_error: 'Password must be text' })
    .min(1, 'Password is required')
    .max(MAX_PASSWORD_LENGTH, `Password must be at most ${MAX_PASSWORD_LENGTH} characters`),
});

export const changePasswordBodySchema = z.object({
  currentPassword: loginBodySchema.shape.password,
  newPassword: z.string()
    .min(MIN_NEW_PASSWORD_LENGTH, `Use at least ${MIN_NEW_PASSWORD_LENGTH} characters.`)
    .max(MAX_BCRYPT_PASSWORD_BYTES)
    .refine((password) => Buffer.byteLength(password, 'utf8') <= MAX_BCRYPT_PASSWORD_BYTES, {
      message: `Use at most ${MAX_BCRYPT_PASSWORD_BYTES} UTF-8 bytes.`,
    }),
});
