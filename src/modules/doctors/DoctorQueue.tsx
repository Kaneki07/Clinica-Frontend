import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import {
  BellRing,
  Check,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  MessageSquarePlus,
  Stethoscope,
  UserRound,
} from 'lucide-react';
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Modal,
  Select,
  Textarea,
} from '../../components/ui';
import {
  APPOINTMENT_STATUS,
  DOCTOR_STATUS_META,
  cn,
  doctorStatusMeta,
  formatTime,
  hasPermission,
  isActiveStatus,
  pluralize,
  todayISO,
} from '../../lib/utils';
import type {
  Appointment,
  DoctorStatus,
  NotificationType,
  Patient,
  User,
} from '../../lib/types';
import { useSession } from '../auth/session';
import { listPatients } from '../patients/service';
import { listDoctors } from '../users/service';
import {
  listAppointments,
  moveAppointment,
  updateAppointmentStatus,
} from '../appointments/service';
import { createNotification } from '../reception/service';
import { listDoctorStatuses, setDoctorStatus } from './service';

type Notice = { tone: 'success' | 'danger'; message: string } | null;

export default function DoctorQueue() {
  const { user } = useSession();
  const canOperate = hasPermission(user, 'appointments.manage');
  const canManageStatus = hasPermission(user, 'doctors.manage');

  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [statuses, setStatuses] = useState<DoctorStatus[]>([]);
  const [doctorId, setDoctorId] = useState('');
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [notifyTarget, setNotifyTarget] = useState<Appointment | null>(null);
  const [notifyMessage, setNotifyMessage] = useState('');
  const [notifyType, setNotifyType] = useState<NotificationType>('general');
  const [sending, setSending] = useState(false);

  async function refresh() {
    const [nextAppointments, nextPatients, nextDoctors, nextStatuses] =
      await Promise.all([
        listAppointments(),
        listPatients(),
        listDoctors(),
        listDoctorStatuses(),
      ]);
    setAppointments(nextAppointments);
    setPatients(nextPatients);
    setDoctors(nextDoctors);
    setStatuses(nextStatuses);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    refresh()
      .catch(() => {
        if (active) {
          setNotice({
            tone: 'danger',
            message: 'No se pudo cargar la sala del doctor.',
          });
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (user?.role === 'doctor') setDoctorId(user.id);
  }, [user]);

  useEffect(() => {
    if (user?.role === 'admin' && !doctorId && doctors.length > 0) {
      setDoctorId(doctors[0].id);
    }
  }, [user, doctors, doctorId]);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const doctor = doctors.find((candidate) => candidate.id === doctorId);
  const inConsultation =
    statuses.find((item) => item.doctorId === doctorId)?.inConsultation ??
    false;
  const currentMeta = doctorStatusMeta(inConsultation);

  const patientById = useMemo(() => {
    const map = new Map<string, Patient>();
    patients.forEach((patient) => map.set(patient.id, patient));
    return map;
  }, [patients]);

  const queue = useMemo(
    () =>
      appointments
        .filter(
          (appointment) =>
            appointment.doctorId === doctorId &&
            appointment.date === todayISO(),
        )
        .sort((a, b) => a.order - b.order),
    [appointments, doctorId],
  );

  const activeQueue = queue.filter((appointment) =>
    isActiveStatus(appointment.status),
  );
  const attended = queue.filter(
    (appointment) => appointment.status === 'atendida',
  ).length;
  const pending = queue.filter(
    (appointment) => appointment.status === 'pendiente',
  ).length;

  async function updateAvailability(nextInConsultation: boolean) {
    if (!doctorId) return;
    try {
      await setDoctorStatus(doctorId, nextInConsultation);
      setStatuses((current) => {
        const exists = current.some((item) => item.doctorId === doctorId);
        if (exists) {
          return current.map((item) =>
            item.doctorId === doctorId
              ? { ...item, inConsultation: nextInConsultation }
              : item,
          );
        }
        return [
          ...current,
          {
            doctorId,
            inConsultation: nextInConsultation,
            updatedAt: new Date().toISOString(),
          },
        ];
      });
      setNotice({
        tone: 'success',
        message: `Estado actualizado a "${doctorStatusMeta(nextInConsultation).label}".`,
      });
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo actualizar la disponibilidad.',
      });
    }
  }

  async function reorder(appointment: Appointment, direction: 'up' | 'down') {
    setBusyId(appointment.id);
    try {
      await moveAppointment(appointment.id, direction);
      setAppointments(await listAppointments());
    } catch {
      setNotice({ tone: 'danger', message: 'No se pudo cambiar el orden.' });
    } finally {
      setBusyId(null);
    }
  }

  async function markAttended(appointment: Appointment) {
    setBusyId(appointment.id);
    try {
      await updateAppointmentStatus(appointment.id, 'atendida');
      setAppointments((current) =>
        current.map((item) =>
          item.id === appointment.id
            ? { ...item, status: 'atendida', updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      setNotice({ tone: 'success', message: 'Paciente marcado como atendido.' });
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo actualizar la atención.',
      });
    } finally {
      setBusyId(null);
    }
  }

  function openNotify(appointment: Appointment) {
    const patient = patientById.get(appointment.patientId);
    setNotifyTarget(appointment);
    setNotifyType('general');
    setNotifyMessage(
      patient
        ? `Mensaje sobre ${patient.name} ${patient.lastName} para recepción.`
        : 'Mensaje para recepción.',
    );
  }

  async function sendNotification(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !notifyMessage.trim()) return;

    setSending(true);
    try {
      await createNotification({
        doctorId: user.role === 'doctor' ? user.id : doctorId,
        appointmentId: notifyTarget?.id,
        message: notifyMessage,
        type: notifyType,
      });
      setNotice({
        tone: 'success',
        message: 'Notificación enviada a recepción.',
      });
      setNotifyTarget(null);
      setNotifyMessage('');
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo enviar la notificación.',
      });
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
            Consulta
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold text-slate-900">
            Sala del doctor
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Organiza el orden de atención y comunícate con recepción.
          </p>
        </div>
        {user?.role === 'admin' ? (
          <Select
            value={doctorId}
            onChange={(event) => setDoctorId(event.target.value)}
            className="w-full sm:w-64"
            aria-label="Seleccionar doctor"
          >
            {doctors.map((candidate) => (
              <option key={candidate.id} value={candidate.id}>
                Dr(a). {candidate.name} {candidate.lastName} ·{' '}
                {candidate.specialty}
              </option>
            ))}
          </Select>
        ) : null}
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      <Card className="overflow-hidden">
        <div className="grid gap-4 p-5 sm:p-6 lg:grid-cols-[1.4fr_1fr]">
          <div className="flex items-start gap-4">
            <Avatar
              name={doctor?.name ?? 'Doctor'}
              lastName={doctor?.lastName}
              size="lg"
              tone="sky"
            />
            <div className="min-w-0">
              <h3 className="font-display text-lg font-semibold text-slate-900">
                {doctor
                  ? `Dr(a). ${doctor.name} ${doctor.lastName}`
                  : 'Selecciona un doctor'}
              </h3>
              <p className="text-sm text-slate-500">
                {doctor?.specialty ?? 'Sin especialidad'}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Badge tone={currentMeta.tone} dot>
                  {currentMeta.label}
                </Badge>
                <span className="text-xs text-slate-400">
                  {pluralize(queue.length, 'cita hoy', 'citas hoy')} ·{' '}
                  {pluralize(pending, 'pendiente', 'pendientes')} ·{' '}
                  {pluralize(attended, 'atendida', 'atendidas')}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <p className="mb-2 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
              Estado de consulta
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                { value: false, meta: DOCTOR_STATUS_META.available },
                { value: true, meta: DOCTOR_STATUS_META.consultation },
              ].map((option) => {
                const selected = inConsultation === option.value;
                return (
                  <button
                    key={String(option.value)}
                    type="button"
                    disabled={!canManageStatus || !doctorId}
                    onClick={() => void updateAvailability(option.value)}
                    className={cn(
                      'flex flex-col items-center gap-1.5 rounded-lg border px-2 py-2 text-[11px] font-semibold transition',
                      selected
                        ? 'border-brand-500 bg-white text-slate-800 shadow-sm'
                        : 'border-transparent text-slate-500 hover:bg-white/70',
                      !canManageStatus && 'cursor-not-allowed opacity-60',
                    )}
                  >
                    <span className={cn('h-2 w-2 rounded-full', option.meta.dot)} />
                    {option.meta.label}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-[10px] leading-relaxed text-slate-400">
              Marca «En consulta» mientras atiendes a un paciente. Recepción verá
              este estado en tiempo real.
            </p>
          </div>
        </div>
      </Card>

      <Card>
        <CardHeader
          title="Cola de pacientes"
          description="Arrastra el orden con las flechas. Recepción confirma la llegada."
          icon={<ClipboardList className="h-4 w-4" />}
          action={
            <Badge tone="brand" dot>
              {activeQueue.length} en cola
            </Badge>
          }
        />

        {loading ? (
          <div className="px-6 py-12 text-center text-sm text-slate-400">
            Cargando cola de pacientes...
          </div>
        ) : queue.length === 0 ? (
          <EmptyState
            icon={<Stethoscope className="h-5 w-5" />}
            title="Sin pacientes en cola"
            description="No hay citas registradas para este doctor en el día de hoy."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {queue.map((appointment) => {
              const patient = patientById.get(appointment.patientId);
              const meta = APPOINTMENT_STATUS[appointment.status];
              const active = isActiveStatus(appointment.status);
              const activeIndex = activeQueue.findIndex(
                (item) => item.id === appointment.id,
              );

              return (
                <li
                  key={appointment.id}
                  className={cn(
                    'flex flex-col gap-3 px-5 py-4 transition sm:flex-row sm:items-center sm:px-6',
                    active ? 'hover:bg-slate-50/70' : 'bg-slate-50/40 opacity-75',
                    busyId === appointment.id && 'opacity-50',
                  )}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-3">
                    <span
                      className={cn(
                        'grid h-10 w-10 shrink-0 place-items-center rounded-xl text-sm font-bold',
                        active
                          ? 'bg-brand-600 text-white'
                          : 'bg-slate-200 text-slate-500',
                      )}
                    >
                      {appointment.order}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-800">
                          {patient
                            ? `${patient.name} ${patient.lastName}`
                            : 'Paciente eliminado'}
                        </p>
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                        {patient?.isMinor ? (
                          <Badge tone="violet">Menor</Badge>
                        ) : null}
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatTime(appointment.time)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <UserRound className="h-3 w-3" />
                          {patient?.ci ?? 'Sin cédula'}
                        </span>
                        {patient?.guardianName ? (
                          <span>Representante: {patient.guardianName}</span>
                        ) : null}
                      </p>
                      {appointment.note ? (
                        <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                          {appointment.note}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5 sm:justify-end">
                    {active ? (
                      <div className="flex items-center rounded-lg border border-slate-200 bg-white">
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Subir en la cola"
                          aria-label="Subir en la cola"
                          disabled={!canOperate || activeIndex <= 0}
                          onClick={() => void reorder(appointment, 'up')}
                        >
                          <ChevronUp className="h-4 w-4" />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          title="Bajar en la cola"
                          aria-label="Bajar en la cola"
                          disabled={
                            !canOperate ||
                            activeIndex === -1 ||
                            activeIndex >= activeQueue.length - 1
                          }
                          onClick={() => void reorder(appointment, 'down')}
                        >
                          <ChevronDown className="h-4 w-4" />
                        </Button>
                      </div>
                    ) : null}

                    {active ? (
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => openNotify(appointment)}
                        disabled={!canOperate}
                      >
                        <BellRing className="h-3.5 w-3.5" />
                        Notificar
                      </Button>
                    ) : null}

                    {appointment.status === 'en_sala' ? (
                      <Button
                        size="sm"
                        variant="primary"
                        onClick={() => void markAttended(appointment)}
                        disabled={!canOperate}
                      >
                        <Check className="h-3.5 w-3.5" />
                        Atendida
                      </Button>
                    ) : null}

                    {!active ? (
                      <span className="text-xs text-slate-400">
                        {meta.label}
                      </span>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Modal
        open={!!notifyTarget}
        onClose={() => setNotifyTarget(null)}
        title="Notificar a recepción"
        description="El mensaje aparecerá en el panel de recepción al instante."
        footer={
          <>
            <Button variant="secondary" onClick={() => setNotifyTarget(null)}>
              Cancelar
            </Button>
            <Button
              type="submit"
              form="notify-form"
              loading={sending}
              disabled={!notifyMessage.trim()}
            >
              <MessageSquarePlus className="h-4 w-4" />
              Enviar notificación
            </Button>
          </>
        }
      >
        <form id="notify-form" onSubmit={sendNotification} className="space-y-4">
          <Field label="Tipo de notificación" htmlFor="notify-type">
            <Select
              id="notify-type"
              value={notifyType}
              onChange={(event) =>
                setNotifyType(event.target.value as NotificationType)
              }
            >
              <option value="cambio_orden">Cambio de orden</option>
              <option value="general">Mensaje general</option>
            </Select>
          </Field>

          <Field label="Mensaje" htmlFor="notify-message" required>
            <Textarea
              id="notify-message"
              value={notifyMessage}
              onChange={(event) => setNotifyMessage(event.target.value)}
              placeholder="Escribe el mensaje para recepción..."
            />
          </Field>
        </form>
      </Modal>
    </div>
  );
}
