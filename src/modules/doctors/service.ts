import { api } from '../../lib/api';
import type { DoctorStatus } from '../../lib/types';

export async function listDoctorStatuses(): Promise<DoctorStatus[]> {
  return api.get<DoctorStatus[]>('/doctors/status');
}

export async function setDoctorStatus(
  doctorId: string,
  inConsultation: boolean,
): Promise<void> {
  await api.patch<void>(`/doctors/${doctorId}/status`, { inConsultation });
}
