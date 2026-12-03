import { api } from '../../lib/api';
import type { User } from '../../lib/types';

export interface LoginInput {
  email: string;
  password: string;
}

export async function login(
  input: LoginInput,
): Promise<{ user: User; token: string }> {
  return api.post<{ user: User; token: string }>('/auth/login', input);
}
