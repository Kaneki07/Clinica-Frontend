import { api } from '../../lib/api';
import type {
  RecoveryRequest,
  Role,
  Session,
  SetupAccountInput,
  SetupResult,
  SetupStatus,
  User,
} from '../../lib/types';

export interface LoginInput {
  email: string;
  password: string;
  role?: Role;
}

export async function login(
  input: LoginInput,
): Promise<{ user: User; token: string }> {
  return api.post<{ user: User; token: string }>('/auth/login', input);
}

export async function getSetupStatus(): Promise<SetupStatus> {
  return api.get<SetupStatus>('/auth/setup/status');
}

export async function createInitialAccounts(input: {
  jefe: SetupAccountInput;
  admin?: SetupAccountInput;
}): Promise<SetupResult> {
  return api.post<SetupResult>('/auth/setup', input);
}

export async function recoverPassword(input: {
  email: string;
  recoveryCode: string;
  newPassword: string;
}): Promise<{ message: string; recoveryCode: string }> {
  return api.post<{ message: string; recoveryCode: string }>(
    '/auth/recover',
    input,
  );
}

export async function requestPasswordRecovery(
  email: string,
): Promise<{ message: string }> {
  return api.post<{ message: string }>('/auth/recovery-requests', { email });
}

export async function listRecoveryRequests(): Promise<RecoveryRequest[]> {
  return api.get<RecoveryRequest[]>('/auth/recovery-requests');
}

export async function resolveRecoveryRequest(
  id: string,
  input: { action: 'approve' | 'reject'; newPassword?: string; note?: string },
): Promise<{
  message: string;
  temporaryPassword?: string;
  recoveryCode?: string;
}> {
  return api.patch(`/auth/recovery-requests/${id}`, input);
}

export async function changePassword(input: {
  currentPassword: string;
  newPassword: string;
}): Promise<{ user: User; token: string }> {
  return api.post<{ user: User; token: string }>(
    '/auth/change-password',
    input,
  );
}

export type { Session };
