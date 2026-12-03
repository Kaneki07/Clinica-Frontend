import { api } from '../../lib/api';
import type { Permission, Role, User } from '../../lib/types';

export interface UserInput {
  ci: string;
  name: string;
  lastName: string;
  email: string;
  role: Extract<Role, 'admin' | 'doctor' | 'recepcion'>;
  specialty?: string;
  area?: string;
  phone?: string;
  password: string;
  permissions?: Permission[];
  patientLimit?: number | null;
  workDays?: string[];
}

export interface UserUpdateInput {
  active?: boolean;
  permissions?: Permission[];
  patientLimit?: number | null;
  workDays?: string[];
  specialty?: string;
  phone?: string;
  name?: string;
  lastName?: string;
  email?: string;
  ci?: string;
  password?: string;
}

export async function listUsers(): Promise<User[]> {
  return api.get<User[]>('/users');
}

export async function listDoctors(): Promise<User[]> {
  return api.get<User[]>('/doctors');
}

export async function createUser(
  input: UserInput,
): Promise<User & { recoveryCode: string }> {
  return api.post<User & { recoveryCode: string }>('/users', input);
}

export async function setUserActive(
  id: string,
  active: boolean,
): Promise<void> {
  await api.patch<void>(`/users/${id}`, { active });
}

export async function updateUser(
  id: string,
  input: UserUpdateInput,
): Promise<{ recoveryCode?: string }> {
  const response = await api.patch<
    { recoveryCode?: string } | undefined
  >(`/users/${id}`, input);
  return response ?? {};
}