import { api } from '../../lib/api';
import type { Patient } from '../../lib/types';

export interface PatientInput {
  ci?: string;
  name: string;
  lastName: string;
  birthDate?: string;
  area: string;
  phone?: string;
  isMinor: boolean;
  guardianName?: string;
  guardianCi?: string;
}

export async function listPatients(): Promise<Patient[]> {
  return api.get<Patient[]>('/patients');
}

export async function createPatient(input: PatientInput): Promise<Patient> {
  return api.post<Patient>('/patients', {
    ci: input.ci?.trim() || undefined,
    name: input.name.trim(),
    lastName: input.lastName.trim(),
    birthDate: input.birthDate || undefined,
    area: input.area,
    phone: input.phone?.trim() || undefined,
    isMinor: input.isMinor,
    guardianName: input.guardianName?.trim() || undefined,
    guardianCi: input.guardianCi?.trim() || undefined,
  });
}

export async function deletePatient(id: string): Promise<void> {
  await api.delete<void>(`/patients/${id}`);
}
