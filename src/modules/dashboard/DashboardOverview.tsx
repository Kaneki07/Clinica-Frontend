import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  ClipboardList,
  Clock,
  Stethoscope,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  StatCard,
} from '../../components/ui';
import {
  APPOINTMENT_STATUS,
  ROLE_META,
  formatDateTime,
  formatTime,
  pluralize,
  todayISO,
} from '../../lib/utils';
import type {
  Appointment,
  ClinicSettings,
  Notification,
  Patient,
  User,
} from '../../lib/types';
import { getSession, useSession } from '../auth/session';
import { listAppointments } from '../appointments/service';
import { listPatients } from '../patients/service';
import { listNotifications } from '../reception/service';
import { getSettings } from '../settings/service';
import { listSpecialties } from '../specialties/service';
import { listDoctors } from '../users/service';

export default function DashboardOverview() {
  const { user } = useSession();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [settings, setSettings] = useState<ClinicSettings | null>(null);
  const [specialties, setSpecialties] = useState<string[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [dateLabel, setDateLabel] = useState('');

  const role = user?.role ?? getSession()?.user.role;
  const isReception = role === 'recepcion';

  useEffect(() => {
    setDateLabel(
      new Intl.DateTimeFormat('es-ES', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
      }).format(new Date()),
    );
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const sessionRole = getSession()?.user.role;
    const includePatients = sessionRole !== 'recepcion';
    Promise.all([
      listAppointments(),
      includePatients ? listPatients() : Promise.resolve([]),
      listDoctors(),
      listNotifications(),
      getSettings().catch(() => null),
      listSpecialties().catch(() => []),
    ])
      .then(
        ([
          nextAppointments,
          nextPatients,
          nextDoctors,
          nextNotifications,
          nextSettings,
          nextSpecialties,
        ]) => {
          if (!active) return;
          setAppointments(nextAppointments);
          setPatients(nextPatients);
          setDoctors(nextDoctors);
          setNotifications(nextNotifications);
          setSettings(nextSettings);
          setSpecialties(nextSpecialties.map((item) => item.name));
        },
      )
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const today = todayISO();

  const patientById = useMemo(() => {
    const map = new Map<string, Patient>();
    patients.forEach((patient) => map.set(patient.id, patient));
    return map;
  }, [patients]);

  const doctorById = useMemo(() => {
    const map = new Map<string, User>();
    doctors.forEach((candidate) => map.set(candidate.id, candidate));
    return map;
  }, [doctors]);

  const todayAppointments = useMemo(
    () =>
      appointments
        .filter((appointment) => appointment.date === today)
        .sort((a, b) => a.time.localeCompare(b.time)),
    [appointments, today],
  );

  const pending = todayAppointments.filter(
    (appointment) => appointment.status === 'pendiente',
  ).length;
  const assisted = todayAppointments.filter(
    (appointment) => appointment.status === 'asistio',
  ).length;
  const unread = notifications.filter(
    (notification) => !notification.read,
  ).length;

  const dailyLimit = settings?.dailyPatientLimit ?? 0;

  const specialtyCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const name of specialties) counts.set(name, 0);
    for (const appointment of todayAppointments) {
      counts.set(
        appointment.specialty,
        (counts.get(appointment.specialty) ?? 0) + 1,
      );
    }
    return [...counts.entries()]
      .filter(([, count]) => count > 0 || specialties.length <= 6)
      .sort((a, b) => b[1] - a[1]);
  }, [specialties, todayAppointments]);

  const quickActions =
    user?.role === 'jefe'
      ? [
          {
            href: '/admin/usuarios',
            label: 'Cuentas del departamento',
            description: 'Permisos, cupos y credenciales',
            icon: Users,
          },
          {
            href: '/citas',
            label: 'Registrar cita',
            description: 'Agenda un paciente',
            icon: CalendarPlus,
          },
          {
            href: '/pacientes',
            label: 'Registrar paciente',
            description: 'Abre una historia',
            icon: UserPlus,
          },
        ]
      : user?.role === 'admin'
      ? [
          {
            href: '/citas',
            label: 'Registrar cita',
            description: 'Agenda un paciente',
            icon: CalendarPlus,
          },
          {
            href: '/pacientes',
            label: 'Registrar paciente',
            description: 'Abre una historia',
            icon: UserPlus,
          },
          {
            href: '/admin/usuarios',
            label: 'Cuentas',
            description: 'Doctores y recepción',
            icon: Users,
          },
        ]
      : user?.role === 'doctor'
        ? [
            {
              href: '/doctores',
              label: 'Mis pacientes de hoy',
              description: 'Cola del día',
              icon: Stethoscope,
            },
            {
              href: '/pacientes',
              label: 'Pacientes',
              description: 'Consulta historias',
              icon: Users,
            },
            {
              href: '/citas',
              label: 'Mi agenda',
              description: 'Citas de hoy',
              icon: CalendarDays,
            },
          ]
        : [
            {
              href: '/recepcion',
              label: 'Marcar asistencia',
              description: 'Buscar por cédula o código',
              icon: Check,
            },
            {
              href: '/recepcion',
              label: 'Notificaciones',
              description: 'Avisos de doctores',
              icon: BellRing,
            },
          ];

  return (
    <div className="space-y-5">
      <Card className="relative overflow-hidden border-0 bg-gradient-to-br from-ink-950 via-brand-900 to-brand-700 text-white">
        <div className="bg-grid absolute inset-0 opacity-40" />
        <div className="absolute -top-24 -right-16 h-56 w-56 rounded-full bg-brand-400/20 blur-3xl" />
        <div className="relative flex flex-col gap-5 p-6 sm:p-7 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-brand-100 ring-1 ring-white/15 ring-inset">
                {user ? ROLE_META[user.role].label : 'Bienvenido'}
              </span>
              <span className="text-[11px] text-brand-200/80">{dateLabel}</span>
            </div>
            <h2 className="font-display mt-3 text-2xl font-semibold sm:text-3xl">
              Hola, {user?.name ?? 'bienvenido'}
            </h2>
            <p className="mt-2 max-w-xl text-sm text-brand-100/80">
              {user?.role === 'jefe'
                ? 'Supervisa la agenda, las cuentas del departamento y sus credenciales sin restricciones.'
                : user?.role === 'doctor'
                ? 'Revisa únicamente tus citas del día.'
                : user?.role === 'recepcion'
                  ? 'Confirma la llegada de los pacientes buscando su cédula o código.'
                  : 'Organiza la agenda, registra pacientes y administra las cuentas del personal.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {quickActions.map((action) => {
              const Icon = action.icon;
              return (
                <a
                  key={`${action.href}-${action.label}`}
                  href={action.href}
                  className="group flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm transition hover:bg-white/15"
                >
                  <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/10 text-brand-100">
                    <Icon className="h-4 w-4" />
                  </span>
                  <span className="text-left">
                    <span className="block text-xs font-semibold text-white">
                      {action.label}
                    </span>
                    <span className="block text-[10px] text-brand-100/70">
                      {action.description}
                    </span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-brand-200/60 transition group-hover:translate-x-0.5" />
                </a>
              );
            })}
          </div>
        </div>
      </Card>

      {error ? (
        <Alert tone="danger">
          No se pudo cargar la información del panel. Recarga la página.
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Citas de hoy"
          value={loading ? '—' : todayAppointments.length}
          hint={`${pluralize(
            pending,
            'pendiente por confirmar',
            'pendientes por confirmar',
          )} · cupo ${todayAppointments.length}/${dailyLimit || '—'}`}
          icon={<CalendarDays className="h-5 w-5" />}
          tone="brand"
        />
        <StatCard
          label="Pacientes"
          value={loading ? '—' : patients.length}
          hint="Historias registradas"
          icon={<Users className="h-5 w-5" />}
          tone="violet"
        />
        <StatCard
          label="Asistieron hoy"
          value={loading ? '—' : assisted}
          hint="Pacientes confirmados por recepción"
          icon={<Clock className="h-5 w-5" />}
          tone="amber"
        />
        <StatCard
          label="Doctores"
          value={loading ? '—' : doctors.length}
          hint={pluralize(
            unread,
            'notificación sin leer',
            'notificaciones sin leer',
          )}
          icon={<Stethoscope className="h-5 w-5" />}
          tone="sky"
        />
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
        {!isReception ? (
        <Card>
          <CardHeader
            title="Agenda de hoy"
            description={pluralize(
              todayAppointments.length,
              'cita programada',
              'citas programadas',
            )}
            icon={<ClipboardList className="h-4 w-4" />}
            action={
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  window.location.href = '/citas';
                }}
              >
                Ver todas
                <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            }
          />

          {loading ? (
            <div className="px-6 py-12 text-center text-sm text-slate-400">
              Cargando agenda...
            </div>
          ) : todayAppointments.length === 0 ? (
            <EmptyState
              icon={<CalendarDays className="h-5 w-5" />}
              title="Sin citas para hoy"
              description="La agenda del día está libre. Puedes registrar una nueva cita desde el módulo de citas."
            />
          ) : (
            <ul className="divide-y divide-slate-100">
              {todayAppointments.slice(0, 6).map((appointment) => {
                const patient = patientById.get(appointment.patientId);
                const doctor = doctorById.get(appointment.doctorId);
                const meta = APPOINTMENT_STATUS[appointment.status];
                return (
                  <li
                    key={appointment.id}
                    className="flex items-center gap-3 px-5 py-3.5 sm:px-6"
                  >
                    <div className="w-16 shrink-0">
                      <p className="text-sm font-semibold text-slate-800">
                        {formatTime(appointment.time)}
                      </p>
                      <p className="text-[10px] text-slate-400">
                        Turno #{appointment.order}
                      </p>
                    </div>
                    <Avatar
                      name={patient?.name ?? 'P'}
                      lastName={patient?.lastName}
                      size="sm"
                      tone={patient?.isMinor ? 'violet' : 'brand'}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-800">
                        {patient
                          ? `${patient.name} ${patient.lastName}`
                          : 'Paciente eliminado'}
                      </p>
                      <p className="truncate text-xs text-slate-500">
                        {doctor
                          ? `Dr(a). ${doctor.name} ${doctor.lastName}`
                          : 'Sin doctor'}{' '}
                        · {appointment.specialty}
                      </p>
                    </div>
                    <Badge tone={meta.tone} dot>
                      {meta.label}
                    </Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
        ) : null}

        <div className="space-y-5">
          <Card>
            <CardHeader
              title="Doctores"
              description="Especialistas de la clínica"
              icon={<Stethoscope className="h-4 w-4" />}
            />
            <ul className="divide-y divide-slate-100">
              {doctors.map((doctor) => (
                <li
                  key={doctor.id}
                  className="flex items-center gap-3 px-5 py-3 sm:px-6"
                >
                  <Avatar
                    name={doctor.name}
                    lastName={doctor.lastName}
                    size="sm"
                    tone="sky"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-slate-800">
                      Dr(a). {doctor.lastName}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {doctor.specialty}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>

          <Card>
            <CardHeader
              title="Especialidades del día"
              description="Pacientes programados por especialidad."
              icon={<ClipboardList className="h-4 w-4" />}
            />
            {specialtyCounts.length === 0 ? (
              <EmptyState
                icon={<ClipboardList className="h-5 w-5" />}
                title="Sin especialidades"
                description="Registra especialidades desde Administración."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {specialtyCounts.map(([name, count]) => (
                  <li
                    key={name}
                    className="flex items-center justify-between gap-3 px-5 py-3 sm:px-6"
                  >
                    <span className="truncate text-sm text-slate-700">{name}</span>
                    <Badge tone="brand">{count}</Badge>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader
              title="Avisos recientes"
              description="Notificaciones de doctores"
              icon={<BellRing className="h-4 w-4" />}
              action={
                unread > 0 ? (
                  <Badge tone="rose">
                    {pluralize(unread, 'nueva', 'nuevas')}
                  </Badge>
                ) : undefined
              }
            />
            {notifications.length === 0 ? (
              <EmptyState
                icon={<BellRing className="h-5 w-5" />}
                title="Sin avisos"
                description="No hay notificaciones por ahora."
              />
            ) : (
              <ul className="divide-y divide-slate-100">
                {notifications.slice(0, 3).map((notification) => {
                  const doctor = doctorById.get(notification.doctorId);
                  return (
                    <li key={notification.id} className="px-5 py-3 sm:px-6">
                      <p className="text-xs font-semibold text-slate-700">
                        {doctor
                          ? `Dr(a). ${doctor.name} ${doctor.lastName}`
                          : 'Doctor'}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                        {notification.message}
                      </p>
                      <p className="mt-1 text-[10px] text-slate-400">
                        {formatDateTime(notification.createdAt)}
                      </p>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
