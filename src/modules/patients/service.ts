import { api } from '../../lib/api';
import type { CiType, Patient } from '../../lib/types';

export interface PatientInput {
  ci?: string;
  ciType: CiType;
  name: string;
  lastName: string;
  birthDate?: string;
  area: string;
  phone?: string;
  isMinor: boolean;
  guardianName?: string;
  guardianCi?: string;
  childNumber?: number;
}

export async function listPatients(): Promise<Patient[]> {
  return api.get<Patient[]>('/patients');
}

export async function createPatient(input: PatientInput): Promise<Patient> {
  return api.post<Patient>('/patients', {
    ci:
      input.ciType === 'SC' || input.ciType === 'M' || input.ciType === 'N'
        ? undefined
        : input.ci?.trim() || undefined,
    ciType: input.ciType,
    name: input.name.trim(),
    lastName: input.lastName.trim(),
    birthDate: input.birthDate || undefined,
    area: input.area,
    phone: input.phone?.trim() || undefined,
    isMinor: input.isMinor,
    guardianName: input.guardianName?.trim() || undefined,
    guardianCi: input.guardianCi?.trim() || undefined,
    childNumber: input.childNumber,
  });
}

export async function deletePatient(id: string): Promise<void> {
  await api.delete<void>(`/patients/${id}`);
}
