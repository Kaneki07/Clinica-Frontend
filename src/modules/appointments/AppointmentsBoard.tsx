import { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  CalendarPlus,
  Check,
  ChevronRight,
  Clock,
  Pencil,
  Repeat,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Field,
  Input,
  Modal,
  SearchInput,
  Select,
  Textarea,
} from '../../components/ui';
import {
  APPOINTMENT_STATUS,
  cn,
  formatDate,
  formatTime,
  hasPermission,
  isActiveStatus,
  pluralize,
  recurrenceLabel,
  todayISO,
} from '../../lib/utils';
import type {
  Appointment,
  AppointmentStatus,
  Patient,
  User,
} from '../../lib/types';
import { hasRole, useSession } from '../auth/session';
import { listPatients } from '../patients/service';
import { listDoctors } from '../users/service';
import {
  deleteAppointment,
  listAppointments,
  rescheduleAppointment,
  updateAppointmentStatus,
} from './service';
import AppointmentForm from './AppointmentForm';

type Notice = { tone: 'success' | 'danger'; message: string } | null;

export default function AppointmentsBoard() {
  const { user } = useSession();
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const [formOpen, setFormOpen] = useState(false);

  const [date, setDate] = useState('');
  const [status, setStatus] = useState<'todos' | AppointmentStatus>('todos');
  const [doctorId, setDoctorId] = useState('todos');
  const [query, setQuery] = useState('');
  const [editTarget, setEditTarget] = useState<Appointment | null>(null);
  const [editDate, setEditDate] = useState('');
  const [editTime, setEditTime] = useState('');
  const [editNote, setEditNote] = useState('');
  const [editSeries, setEditSeries] = useState(false);

  const canCreate = hasPermission(user, 'appointments.create');
  const canAdjust = user?.role === 'admin';
  const canConfirm = hasRole(user, ['admin', 'recepcion']);
  const canAttend = hasRole(user, ['admin', 'recepcion', 'doctor']);
  const canCancel = hasRole(user, ['admin', 'recepcion']);
  const canDelete = hasPermission(user, 'appointments.delete');

  async function refresh() {
    const [nextAppointments, nextPatients, nextDoctors] = await Promise.all([
      listAppointments(),
      listPatients(),
      listDoctors(),
    ]);
    setAppointments(nextAppointments);
    setPatients(nextPatients);
    setDoctors(nextDoctors);
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    refresh()
      .catch(() => {
        if (active) {
          setNotice({
            tone: 'danger',
            message: 'No se pudieron cargar las citas.',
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
    setDate(todayISO());
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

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

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return appointments
      .filter((appointment) => {
        if (date && appointment.date !== date) return false;
        if (status !== 'todos' && appointment.status !== status) return false;
        if (doctorId !== 'todos' && appointment.doctorId !== doctorId) {
          return false;
        }
        if (normalized) {
          const patient = patientById.get(appointment.patientId);
          const haystack = `${patient?.name ?? ''} ${
            patient?.lastName ?? ''
          } ${patient?.ci ?? ''} ${appointment.note ?? ''}`.toLowerCase();
          if (!haystack.includes(normalized)) return false;
        }
        return true;
      })
      .sort((a, b) => a.time.localeCompare(b.time));
  }, [appointments, date, status, doctorId, query, patientById]);

  const pendingCount = filtered.filter(
    (appointment) => appointment.status === 'pendiente',
  ).length;
  const waitingCount = filtered.filter(
    (appointment) => appointment.status === 'en_sala',
  ).length;

  async function changeStatus(
    appointment: Appointment,
    nextStatus: AppointmentStatus,
  ) {
    setBusyId(appointment.id);
    try {
      await updateAppointmentStatus(appointment.id, nextStatus);
      setAppointments((current) =>
        current.map((item) =>
          item.id === appointment.id
            ? { ...item, status: nextStatus, updatedAt: new Date().toISOString() }
            : item,
        ),
      );
      setNotice({
        tone: 'success',
        message: `Cita actualizada a "${APPOINTMENT_STATUS[nextStatus].label}".`,
      });
    } catch {
      setNotice({
        tone: 'danger',
        message: 'No se pudo actualizar el estado de la cita.',
      });
    } finally {
      setBusyId(null);
    }
  }

  async function removeAppointment(appointment: Appointment) {
    const patient = patientById.get(appointment.patientId);
    const label = patient
      ? `${patient.name} ${patient.lastName}`
      : 'esta cita';
    if (!window.confirm(`¿Eliminar definitivamente la cita de ${label}?`)) {
      return;
    }

    setBusyId(appointment.id);
    try {
      await deleteAppointment(appointment.id);
      setAppointments((current) =>
        current.filter((item) => item.id !== appointment.id),
      );
      setNotice({ tone: 'success', message: 'Cita eliminada.' });
    } catch {
      setNotice({ tone: 'danger', message: 'No se pudo eliminar la cita.' });
    } finally {
      setBusyId(null);
    }
  }

  function openEdit(appointment: Appointment) {
    setEditTarget(appointment);
    setEditDate(appointment.date);
    setEditTime(appointment.time);
    setEditNote(appointment.note ?? '');
    setEditSeries(false);
  }

  async function saveEdit() {
    if (!editTarget) return;
    setBusyId(editTarget.id);
    try {
      await rescheduleAppointment(editTarget.id, {
        date: editDate,
        time: editTime,
        note: editNote,
        ...(editSeries ? { applyToSeries: true } : {}),
      });
      await refresh();
      setNotice({
        tone: 'success',
        message: 'Cita ajustada correctamente.',
      });
      setEditTarget(null);
    } catch (error) {
      setNotice({
        tone: 'danger',
        message:
          error instanceof Error
            ? error.message
            : 'No se pudo ajustar la cita.',
      });
    } finally {
      setBusyId(null);
    }
  }

  function nextAction(appointment: Appointment) {
    if (appointment.status === 'pendiente' && canConfirm) {
      return { label: 'Confirmar', status: 'confirmada' as const };
    }
    if (appointment.status === 'confirmada' && canConfirm) {
      return { label: 'En sala', status: 'en_sala' as const };
    }
    if (appointment.status === 'en_sala' && canAttend) {
      return { label: 'Atendida', status: 'atendida' as const };
    }
    return null;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
            Agenda médica
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold text-slate-900">
            Gestión de citas
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {pluralize(filtered.length, 'cita', 'citas')} ·{' '}
            {pluralize(pendingCount, 'pendiente', 'pendientes')} ·{' '}
            {pluralize(waitingCount, 'en sala', 'en sala')}
          </p>
        </div>
        {canCreate ? (
          <Button onClick={() => setFormOpen(true)}>
            <CalendarPlus className="h-4 w-4" />
            Registrar cita
          </Button>
        ) : null}
      </div>

      {notice ? <Alert tone={notice.tone}>{notice.message}</Alert> : null}

      <Card>
        <CardHeader
          title="Citas del día"
          description={
            date
              ? formatDate(date, {
                  weekday: 'long',
                  day: 'numeric',
                  month: 'long',
                })
              : 'Mostrando todas las fechas'
          }
          icon={<CalendarDays className="h-4 w-4" />}
          action={
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:flex-wrap">
              <Input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
                aria-label="Filtrar por fecha"
                className="sm:w-40"
              />
              <Select
                value={status}
                onChange={(event) =>
                  setStatus(event.target.value as 'todos' | AppointmentStatus)
                }
                aria-label="Filtrar por estado"
                className="sm:w-40"
              >
                <option value="todos">Todos los estados</option>
                {Object.entries(APPOINTMENT_STATUS).map(([value, meta]) => (
                  <option key={value} value={value}>
                    {meta.label}
                  </option>
                ))}
              </Select>
              <Select
                value={doctorId}
                onChange={(event) => setDoctorId(event.target.value)}
                aria-label="Filtrar por doctor"
                className="sm:w-48"
              >
                <option value="todos">Todos los doctores</option>
                {doctors.map((doctor) => (
                  <option key={doctor.id} value={doctor.id}>
                    Dr(a). {doctor.lastName}
                  </option>
                ))}
              </Select>
              <SearchInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Paciente o nota..."
                className="sm:w-52"
              />
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setDate('');
                  setStatus('todos');
                  setDoctorId('todos');
                  setQuery('');
                }}
                className="self-stretch sm:self-auto"
              >
                Limpiar
              </Button>
            </div>
          }
        />

        {loading ? (
          <div className="px-6 py-12 text-center text-sm text-slate-400">
            Cargando agenda...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="No hay citas para mostrar"
            description="Prueba con otro filtro o registra una nueva cita para este día."
            action={
              canCreate ? (
                <Button size="sm" onClick={() => setFormOpen(true)}>
                  <CalendarPlus className="h-4 w-4" />
                  Registrar cita
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="px-5 py-3 sm:px-6">Hora</th>
                  <th className="px-4 py-3">Paciente</th>
                  <th className="px-4 py-3">Doctor / Especialidad</th>
                  <th className="px-4 py-3">Nota</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-5 py-3 text-right sm:px-6">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((appointment) => {
                  const patient = patientById.get(appointment.patientId);
                  const doctor = doctorById.get(appointment.doctorId);
                  const action = nextAction(appointment);
                  const meta = APPOINTMENT_STATUS[appointment.status];

                  return (
                    <tr
                      key={appointment.id}
                      className={cn(
                        'transition hover:bg-slate-50/70',
                        busyId === appointment.id && 'opacity-60',
                      )}
                    >
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-2">
                          <Clock className="h-3.5 w-3.5 text-brand-600" />
                          <div>
                            <p className="font-semibold text-slate-800">
                              {formatTime(appointment.time)}
                            </p>
                            <p className="text-[10px] text-slate-400">
                              Turno #{appointment.order}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="font-semibold text-slate-800">
                          {patient
                            ? `${patient.name} ${patient.lastName}`
                            : 'Paciente eliminado'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {patient?.ci ?? 'Sin cédula'}
                          {patient?.isMinor ? ' · Menor' : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3.5">
                        <p className="text-sm font-medium text-slate-700">
                          {doctor
                            ? `Dr(a). ${doctor.name} ${doctor.lastName}`
                            : 'Sin doctor'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {appointment.specialty}
                        </p>
                        {appointment.recurrence !== 'none' ? (
                          <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700 ring-1 ring-violet-600/15 ring-inset">
                            <Repeat className="h-3 w-3" />
                            {recurrenceLabel(appointment.recurrence)}
                          </span>
                        ) : null}
                      </td>
                      <td className="max-w-56 px-4 py-3.5">
                        <p className="truncate text-xs text-slate-500">
                          {appointment.note || 'Sin nota'}
                        </p>
                        {appointment.createdByName ? (
                          <p className="truncate text-[10px] text-slate-400">
                            Registró: {appointment.createdByName}
                          </p>
                        ) : null}
                      </td>
                      <td className="px-4 py-3.5">
                        <Badge tone={meta.tone} dot>
                          {meta.label}
                        </Badge>
                      </td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center justify-end gap-1.5">
                          {action ? (
                            <Button
                              size="sm"
                              variant="soft"
                              onClick={() =>
                                void changeStatus(appointment, action.status)
                              }
                              disabled={busyId === appointment.id}
                            >
                              <Check className="h-3.5 w-3.5" />
                              {action.label}
                              <ChevronRight className="h-3.5 w-3.5 opacity-50" />
                            </Button>
                          ) : null}

                          {canAdjust ? (
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Ajustar cita"
                              aria-label="Ajustar cita"
                              onClick={() => openEdit(appointment)}
                              disabled={busyId === appointment.id}
                            >
                              <Pencil className="h-4 w-4 text-slate-500" />
                            </Button>
                          ) : null}

                          {isActiveStatus(appointment.status) && canCancel ? (
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Cancelar cita"
                              aria-label="Cancelar cita"
                              onClick={() =>
                                void changeStatus(appointment, 'cancelada')
                              }
                              disabled={busyId === appointment.id}
                            >
                              <X className="h-4 w-4 text-slate-400" />
                            </Button>
                          ) : null}

                          {canDelete ? (
                            <Button
                              size="icon"
                              variant="ghost"
                              title="Eliminar cita"
                              aria-label="Eliminar cita"
                              onClick={() => void removeAppointment(appointment)}
                              disabled={busyId === appointment.id}
                            >
                              <Trash2 className="h-4 w-4 text-rose-500" />
                            </Button>
                          ) : null}

                          {!action &&
                          !canDelete &&
                          !(isActiveStatus(appointment.status) && canCancel) ? (
                            <span className="text-xs text-slate-300">—</span>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">
          <span>
            Mostrando {filtered.length} de{' '}
            {pluralize(appointments.length, 'cita', 'citas')}
          </span>
          <span>Los turnos se ordenan por hora de atención</span>
        </div>
      </Card>

      <Modal
        open={!!editTarget}
        onClose={() => setEditTarget(null)}
        title="Ajustar cita"
        description="Puedes reprogramar la cita o corregir la nota."
        footer={
          <>
            <Button variant="secondary" onClick={() => setEditTarget(null)}>
              Cancelar
            </Button>
            <Button
              onClick={() => void saveEdit()}
              loading={busyId === editTarget?.id}
            >
              Guardar cambios
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Fecha" htmlFor="edit-date" required>
              <Input
                id="edit-date"
                type="date"
                value={editDate}
                onChange={(event) => setEditDate(event.target.value)}
              />
            </Field>
            <Field label="Hora" htmlFor="edit-time" required>
              <Input
                id="edit-time"
                type="time"
                value={editTime}
                onChange={(event) => setEditTime(event.target.value)}
              />
            </Field>
          </div>

          <Field label="Nota" htmlFor="edit-note">
            <Textarea
              id="edit-note"
              value={editNote}
              onChange={(event) => setEditNote(event.target.value)}
              placeholder="Motivo de la consulta o indicaciones."
            />
          </Field>

          {editTarget?.seriesId ? (
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
              <input
                type="checkbox"
                checked={editSeries}
                onChange={(event) => setEditSeries(event.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-700">
                  Aplicar a toda la serie
                </span>
                <span className="block text-xs text-slate-500">
                  Desplaza todas las citas periódicas la misma cantidad de días y
                  actualiza la hora.
                </span>
              </span>
            </label>
          ) : null}

          <Alert tone="info">
            Los pacientes del día están limitados por la configuración de la
            clínica.
          </Alert>
        </div>
      </Modal>

      <AppointmentForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onCreated={() => {
          void refresh();
          setNotice({
            tone: 'success',
            message: 'Cita registrada correctamente.',
          });
        }}
        patients={patients}
        doctors={doctors}
      />
    </div>
  );
}
