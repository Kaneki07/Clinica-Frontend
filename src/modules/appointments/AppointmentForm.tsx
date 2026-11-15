import { useEffect, useMemo, useState, type SyntheticEvent } from 'react';
import { Alert, Button, Field, Input, Modal, Select, Textarea } from '../../components/ui';
import { calcAge, todayISO } from '../../lib/utils';
import type { Patient, User } from '../../lib/types';
import { createAppointment } from './service';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: () => void;
  patients: Patient[];
  doctors: User[];
}

export default function AppointmentForm({
  open,
  onClose,
  onCreated,
  patients,
  doctors,
}: Props) {
  const [patientId, setPatientId] = useState('');
  const [doctorId, setDoctorId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('09:00');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const selectedPatient = useMemo(
    () => patients.find((patient) => patient.id === patientId),
    [patients, patientId],
  );
  const selectedDoctor = useMemo(
    () => doctors.find((doctor) => doctor.id === doctorId),
    [doctors, doctorId],
  );

  useEffect(() => {
    if (!open) return;
    setDate(todayISO());
    setPatientId('');
    setDoctorId('');
    setTime('09:00');
    setNote('');
    setErrors({});
    setSubmitError(null);
  }, [open]);

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: Record<string, string> = {};
    if (!patientId) nextErrors.patientId = 'Selecciona un paciente.';
    if (!doctorId) nextErrors.doctorId = 'Selecciona un doctor.';
    if (!date) nextErrors.date = 'Selecciona una fecha.';
    if (!time) nextErrors.time = 'Selecciona una hora.';

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      await createAppointment({
        patientId,
        doctorId,
        specialty: selectedDoctor?.specialty ?? 'Medicina General',
        date,
        time,
        note,
      });
      onCreated();
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'No se pudo registrar la cita.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar cita"
      description="Agenda al paciente con el especialista y la fecha seleccionada."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancelar
          </Button>
          <Button type="submit" form="appointment-form" loading={saving}>
            Guardar cita
          </Button>
        </>
      }
    >
      <form id="appointment-form" onSubmit={handleSubmit} className="space-y-4">
        <Field
          label="Paciente"
          htmlFor="appointment-patient"
          required
          error={errors.patientId}
          hint={
            selectedPatient
              ? `${selectedPatient.ci ?? 'Sin cédula'}${
                  calcAge(selectedPatient.birthDate) !== null
                    ? ` · ${calcAge(selectedPatient.birthDate)} años`
                    : ''
                } · ${selectedPatient.area}`
              : undefined
          }
        >
          <Select
            id="appointment-patient"
            value={patientId}
            onChange={(event) => {
              setPatientId(event.target.value);
              setErrors((current) => ({ ...current, patientId: '' }));
            }}
            invalid={!!errors.patientId}
          >
            <option value="">Selecciona un paciente</option>
            {patients.map((patient) => (
              <option key={patient.id} value={patient.id}>
                {patient.name} {patient.lastName}
                {patient.ci ? ` · ${patient.ci}` : ' · Sin cédula'}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Doctor"
            htmlFor="appointment-doctor"
            required
            error={errors.doctorId}
            hint={selectedDoctor?.specialty}
          >
            <Select
              id="appointment-doctor"
              value={doctorId}
              onChange={(event) => {
                setDoctorId(event.target.value);
                setErrors((current) => ({ ...current, doctorId: '' }));
              }}
              invalid={!!errors.doctorId}
            >
              <option value="">Selecciona un doctor</option>
              {doctors.map((doctor) => (
                <option key={doctor.id} value={doctor.id}>
                  Dr(a). {doctor.name} {doctor.lastName} · {doctor.specialty}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Especialidad" htmlFor="appointment-specialty">
            <Input
              id="appointment-specialty"
              value={selectedDoctor?.specialty ?? ''}
              placeholder="Se completa con el doctor"
              readOnly
              className="bg-slate-50"
            />
          </Field>

          <Field label="Fecha" htmlFor="appointment-date" required error={errors.date}>
            <Input
              id="appointment-date"
              type="date"
              min={todayISO()}
              value={date}
              onChange={(event) => setDate(event.target.value)}
              invalid={!!errors.date}
            />
          </Field>

          <Field label="Hora" htmlFor="appointment-time" required error={errors.time}>
            <Input
              id="appointment-time"
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
              invalid={!!errors.time}
            />
          </Field>
        </div>

        <Field
          label="Descripción / nota"
          htmlFor="appointment-note"
          hint="Motivo de la consulta o indicaciones para recepción."
        >
          <Textarea
            id="appointment-note"
            value={note}
            onChange={(event) => setNote(event.target.value)}
            placeholder="Ej. Control de presión arterial, revisión de resultados..."
          />
        </Field>

        {submitError ? <Alert tone="danger">{submitError}</Alert> : null}
      </form>
    </Modal>
  );
}
