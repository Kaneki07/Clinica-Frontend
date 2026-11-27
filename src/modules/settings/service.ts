import { api } from '../../lib/api';
import type { ClinicSettings } from '../../lib/types';

export interface SettingsInput {
  dailyPatientLimit?: number;
  maxAdminAccounts?: number;
}

export async function getSettings(): Promise<ClinicSettings> {
  return api.get<ClinicSettings>('/settings');
}

export async function updateSettings(
  input: SettingsInput,
): Promise<ClinicSettings> {
  return api.patch<ClinicSettings>('/settings', input);
}
