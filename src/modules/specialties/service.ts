import { api } from '../../lib/api';
import type { Specialty } from '../../lib/types';

export async function listSpecialties(): Promise<Specialty[]> {
  return api.get<Specialty[]>('/specialties');
}

export async function createSpecialty(name: string): Promise<Specialty> {
  return api.post<Specialty>('/specialties', { name });
}

export async function updateSpecialty(
  id: string,
  name: string,
): Promise<Specialty> {
  return api.patch<Specialty>(`/specialties/${id}`, { name });
}

export async function deleteSpecialty(id: string): Promise<void> {
  await api.delete<void>(`/specialties/${id}`);
}
