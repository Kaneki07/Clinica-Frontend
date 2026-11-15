import { api } from '../../lib/api';
import type { User } from '../../lib/types';

export interface LoginInput {
  email: string;
  password: string;
}

export async function login(input: LoginInput): Promise<User> {
  const response = await api.post<{ user: User; token: string }>(
    '/auth/login',
    input,
  );
  return response.user;
}
