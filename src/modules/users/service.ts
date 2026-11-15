import { api } from '../../lib/api';
import type { Role, User } from '../../lib/types';

export interface UserInput {
  ci: string;
  name: string;
  lastName: string;
  email: string;
  role: Extract<Role, 'doctor' | 'recepcion'>;
  specialty?: string;
  area?: string;
  phone?: string;
  password: string;
}

export async function listUsers(): Promise<User[]> {
  return api.get<User[]>('/users');
}

export async function listDoctors(): Promise<User[]> {
  return api.get<User[]>('/doctors');
}

export async function createUser(input: UserInput): Promise<User> {
  return api.post<User>('/users', input);
}

export async function setUserActive(
  id: string,
  active: boolean,
): Promise<void> {
  await api.patch<void>(`/users/${id}`, { active });
}
