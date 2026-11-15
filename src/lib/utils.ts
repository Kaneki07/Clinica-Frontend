import type {
  AppointmentStatus,
  BadgeTone,
  DoctorAvailability,
  Role,
} from './types';

export function cn(
  ...classes: Array<string | false | null | undefined>
): string {
  return classes.filter(Boolean).join(' ');
}

export function todayISO(date = new Date()): string {
  const offset = date.getTimezoneOffset();
  return new Date(date.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

export function formatDate(
  iso?: string | null,
  options: Intl.DateTimeFormatOptions = {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  },
): string {
  if (!iso) return '—';
  const parsed = new Date(
    iso.length === 10 ? `${iso}T00:00:00` : iso,
  );
  if (Number.isNaN(parsed.getTime())) return '—';
  return new Intl.DateTimeFormat('es-ES', options).format(parsed);
}

export function formatLongDate(date = new Date()): string {
  return new Intl.DateTimeFormat('es-ES', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function formatTime(time?: string): string {
  if (!time) return '—';
  const [hours, minutes] = time.split(':');
  if (hours === undefined || minutes === undefined) return time;
  const h = Number(hours);
  const suffix = h >= 12 ? 'p. m.' : 'a. m.';
  const display = h % 12 === 0 ? 12 : h % 12;
  return `${display}:${minutes} ${suffix}`;
}

export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat('es-ES', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

export function calcAge(birthDate?: string | null): number | null {
  if (!birthDate) return null;
  const birth = new Date(`${birthDate}T00:00:00`);
  if (Number.isNaN(birth.getTime())) return null;
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const monthDiff = today.getMonth() - birth.getMonth();
  if (
    monthDiff < 0 ||
    (monthDiff === 0 && today.getDate() < birth.getDate())
  ) {
    age -= 1;
  }
  return age;
}

export function initials(name: string, lastName?: string): string {
  return `${name.charAt(0)}${lastName?.charAt(0) ?? ''}`.toUpperCase();
}

export function fullName(person: { name: string; lastName: string }): string {
  return `${person.name} ${person.lastName}`.trim();
}

export function pluralize(
  count: number,
  singular: string,
  plural: string,
): string {
  return `${count} ${count === 1 ? singular : plural}`;
}

export const ROLE_META: Record<
  Role,
  { label: string; short: string; tone: BadgeTone }
> = {
  admin: { label: 'Historias Médicas', short: 'Admin', tone: 'violet' },
  doctor: { label: 'Doctor', short: 'Doctor', tone: 'sky' },
  recepcion: { label: 'Recepción', short: 'Recepción', tone: 'emerald' },
};

export const APPOINTMENT_STATUS: Record<
  AppointmentStatus,
  { label: string; tone: BadgeTone }
> = {
  pendiente: { label: 'Pendiente', tone: 'amber' },
  confirmada: { label: 'Confirmada', tone: 'sky' },
  en_sala: { label: 'En sala', tone: 'brand' },
  atendida: { label: 'Atendida', tone: 'emerald' },
  cancelada: { label: 'Cancelada', tone: 'rose' },
  no_asistio: { label: 'No asistió', tone: 'slate' },
};

export const DOCTOR_AVAILABILITY: Record<
  DoctorAvailability,
  { label: string; tone: BadgeTone; dot: string }
> = {
  disponible: {
    label: 'Disponible',
    tone: 'emerald',
    dot: 'bg-emerald-500',
  },
  en_consulta: {
    label: 'En consulta',
    tone: 'amber',
    dot: 'bg-amber-500',
  },
  ausente: { label: 'Ausente', tone: 'slate', dot: 'bg-slate-400' },
};

export const AREAS = [
  'Medicina General',
  'Pediatría',
  'Cardiología',
  'Ginecología',
  'Odontología',
  'Dermatología',
  'Laboratorio',
  'Otra',
] as const;

export const SPECIALTIES = [
  'Medicina General',
  'Pediatría',
  'Cardiología',
  'Ginecología',
  'Odontología',
  'Dermatología',
] as const;

export function isActiveStatus(status: AppointmentStatus): boolean {
  return !['atendida', 'cancelada', 'no_asistio'].includes(status);
}
