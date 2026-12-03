import type {
  AppointmentStatus,
  BadgeTone,
  CiType,
  Permission,
  Recurrence,
  Role,
  User,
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
  jefe: { label: 'Jefe del departamento', short: 'Jefe', tone: 'rose' },
  admin: { label: 'Departamento', short: 'Departamento', tone: 'violet' },
  doctor: { label: 'Doctor', short: 'Doctor', tone: 'sky' },
  recepcion: { label: 'Recepción', short: 'Recepción', tone: 'emerald' },
};

export const APPOINTMENT_STATUS: Record<
  AppointmentStatus,
  { label: string; tone: BadgeTone }
> = {
  pendiente: { label: 'Pendiente', tone: 'amber' },
  asistio: { label: 'Asistió', tone: 'emerald' },
  no_asistio: { label: 'No asistió', tone: 'slate' },
};

export const DOCTOR_STATUS_META = {
  available: { label: 'Disponible', tone: 'emerald' as BadgeTone, dot: 'bg-emerald-500' },
  consultation: { label: 'En consulta', tone: 'amber' as BadgeTone, dot: 'bg-amber-500' },
};

export function doctorStatusMeta(inConsultation: boolean) {
  return inConsultation ? DOCTOR_STATUS_META.consultation : DOCTOR_STATUS_META.available;
}

export const CI_TYPES: ReadonlyArray<{
  value: CiType;
  short: string;
  label: string;
  description: string;
}> = [
  {
    value: 'V',
    short: 'V',
    label: 'Venezolano',
    description: 'Cédula de identidad venezolana',
  },
  {
    value: 'E',
    short: 'E',
    label: 'Extranjero',
    description: 'Cédula de extranjero residente',
  },
  {
    value: 'M',
    short: 'M',
    label: 'Menor de edad',
    description: 'Usa la cédula del representante',
  },
  {
    value: 'N',
    short: 'N',
    label: 'Menor (hijo n)',
    description: 'Representante con número de hijo',
  },
  {
    value: 'SC',
    short: 'SC',
    label: 'Sin cédula',
    description: 'Se genera un código para identificar al paciente',
  },
];

export function isMinorCiType(value?: CiType | null): boolean {
  return value === 'M' || value === 'N';
}

export function ciTypeLabel(value?: CiType | null): string {
  return CI_TYPES.find((type) => type.value === value)?.label ?? 'Venezolano';
}

export function formatCi(
  ciType: CiType | null | undefined,
  ci: string | null | undefined,
): string {
  if (!ci) return ciType === 'SC' ? 'SC — Sin cédula' : '—';
  const clean = ci.trim();
  if (/^[A-Za-z]{1,2}-/.test(clean)) return clean.toUpperCase();
  if (ciType === 'SC') return clean.toUpperCase();
  return `${ciType ?? 'V'}-${clean}`;
}

export const RECURRENCE_OPTIONS: ReadonlyArray<{
  value: Recurrence;
  label: string;
}> = [
  { value: 'none', label: 'Cita única' },
  { value: 'daily', label: 'Diaria' },
  { value: 'weekly', label: 'Semanal' },
  { value: 'biweekly', label: 'Quincenal' },
  { value: 'monthly', label: 'Mensual' },
];

export function recurrenceLabel(value?: Recurrence | null): string {
  return (
    RECURRENCE_OPTIONS.find((option) => option.value === value)?.label ??
    'Cita única'
  );
}

export const PERMISSIONS: ReadonlyArray<{
  value: Permission;
  label: string;
  description: string;
}> = [
  {
    value: 'patients.create',
    label: 'Registrar pacientes',
    description: 'Crear nuevas historias en el sistema.',
  },
  {
    value: 'patients.viewAll',
    label: 'Ver todos los pacientes',
    description: 'Consultar historias de cualquier fecha.',
  },
  {
    value: 'patients.delete',
    label: 'Eliminar pacientes',
    description: 'Borrar historias definitivamente.',
  },
  {
    value: 'appointments.create',
    label: 'Registrar citas',
    description: 'Agendar citas y series periódicas.',
  },
  {
    value: 'appointments.manage',
    label: 'Gestionar citas',
    description: 'Cambiar estado y orden de la cola.',
  },
  {
    value: 'appointments.delete',
    label: 'Eliminar citas',
    description: 'Borrar citas de la agenda.',
  },
  {
    value: 'appointments.saturday',
    label: 'Agendar los sábados',
    description: 'Habilitar citas los sábados fuera de la jornada habitual.',
  },
  {
    value: 'users.manage',
    label: 'Administrar cuentas',
    description: 'Crear y editar cuentas del personal.',
  },
  {
    value: 'settings.manage',
    label: 'Configuración',
    description: 'Cambiar límites y especialidades.',
  },
  {
    value: 'reception.checkin',
    label: 'Confirmar llegada',
    description: 'Buscar por cédula y marcar presente.',
  },
  {
    value: 'doctors.manage',
    label: 'Disponibilidad médica',
    description: 'Cambiar el estado de consulta.',
  },
];

export function permissionLabel(value: Permission): string {
  return PERMISSIONS.find((item) => item.value === value)?.label ?? value;
}

export function hasPermission(
  user: User | null,
  permission: Permission,
): boolean {
  if (!user) return false;
  if (user.role === 'jefe') return true;
  return user.permissions?.includes(permission) ?? false;
}

export function isPrivileged(user: User | null): boolean {
  return user?.role === 'jefe';
}

export const WORK_DAYS: ReadonlyArray<{ value: string; label: string }> = [
  { value: 'mon', label: 'Lunes' },
  { value: 'tue', label: 'Martes' },
  { value: 'wed', label: 'Miércoles' },
  { value: 'thu', label: 'Jueves' },
  { value: 'fri', label: 'Viernes' },
  { value: 'sat', label: 'Sábado' },
  { value: 'sun', label: 'Domingo' },
];

export function workDayKey(dateISO: string): string | null {
  const parsed = new Date(`${dateISO}T00:00:00Z`);
  if (Number.isNaN(parsed.getTime())) return null;
  return WORK_DAYS[(parsed.getUTCDay() + 6) % 7]?.value ?? null;
}

export function formatWorkDays(days?: string[] | null): string {
  if (!days || days.length === 0) return 'Todos los días';
  return WORK_DAYS.filter((day) => days.includes(day.value))
    .map((day) => day.label)
    .join(', ');
}

export const AREAS = [
  'Medicina General',
  'Pediatría',
  'Cardiología',
  'Ginecología',
  'Odontología',
  'Dermatología',
  'Oftalmología',
  'Traumatología',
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
  'Oftalmología',
  'Traumatología',
  'Laboratorio',
] as const;

export function isActiveStatus(status: AppointmentStatus): boolean {
  return status !== 'no_asistio';
}
