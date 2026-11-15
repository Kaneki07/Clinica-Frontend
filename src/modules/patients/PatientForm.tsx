import { useState, type SyntheticEvent } from 'react';
import { Alert, Button, Field, Input, Modal, Select } from '../../components/ui';
import { AREAS, calcAge, todayISO } from '../../lib/utils';
import type { Patient } from '../../lib/types';
import { createPatient } from './service';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (patient: Patient) => void;
}

const emptyForm = {
  ci: '',
  name: '',
  lastName: '',
  birthDate: '',
  area: 'Medicina General',
  phone: '',
  isMinor: false,
  hasNoCi: false,
  guardianName: '',
  guardianCi: '',
};

export default function PatientForm({ open, onClose, onCreated }: Props) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function update<K extends keyof typeof form>(
    key: K,
    value: (typeof form)[K],
  ) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: '' }));
  }

  function handleBirthDate(value: string) {
    const age = calcAge(value);
    setForm((current) => ({
      ...current,
      birthDate: value,
      isMinor: age !== null ? age < 18 : current.isMinor,
    }));
  }

  function reset() {
    setForm(emptyForm);
    setErrors({});
    setSubmitError(null);
  }

  async function handleSubmit(event: SyntheticEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const nextErrors: Record<string, string> = {};
    if (!form.name.trim()) nextErrors.name = 'El nombre es obligatorio.';
    if (!form.lastName.trim())
      nextErrors.lastName = 'El apellido es obligatorio.';
    if (!form.area) nextErrors.area = 'Selecciona un área.';
    if (!form.hasNoCi && !form.ci.trim()) {
      nextErrors.ci = 'La cédula es obligatoria. Marca "Sin cédula" si aplica.';
    }
    if (form.isMinor && !form.guardianName.trim()) {
      nextErrors.guardianName = 'Indica el nombre del representante.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSaving(true);
    try {
      const patient = await createPatient({
        ci: form.hasNoCi ? undefined : form.ci,
        name: form.name,
        lastName: form.lastName,
        birthDate: form.birthDate || undefined,
        area: form.area,
        phone: form.phone || undefined,
        isMinor: form.isMinor,
        guardianName: form.guardianName || undefined,
        guardianCi: form.guardianCi || undefined,
      });
      onCreated(patient);
      reset();
      onClose();
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : 'No se pudo registrar el paciente.',
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset();
        onClose();
      }}
      title="Registrar paciente"
      description="Completa los datos para abrir la historia en el sistema."
      footer={
        <>
          <Button
            variant="secondary"
            onClick={() => {
              reset();
              onClose();
            }}
          >
            Cancelar
          </Button>
          <Button type="submit" form="patient-form" loading={saving}>
            Registrar paciente
          </Button>
        </>
      }
    >
      <form id="patient-form" onSubmit={handleSubmit} className="space-y-4">
        <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2">
          <label className="flex cursor-pointer items-start gap-3 rounded-lg p-1">
            <input
              type="checkbox"
              checked={form.hasNoCi}
              onChange={(event) => update('hasNoCi', event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-700">
                Paciente sin cédula
              </span>
              <span className="block text-xs text-slate-500">
                Casos especiales o historias sin documento. La cédula queda
                opcional.
              </span>
            </span>
          </label>
          <label className="flex cursor-pointer items-start gap-3 rounded-lg p-1">
            <input
              type="checkbox"
              checked={form.isMinor}
              onChange={(event) => update('isMinor', event.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-700">
                Menor de edad
              </span>
              <span className="block text-xs text-slate-500">
                Se registran los datos del representante.
              </span>
            </span>
          </label>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Nombre" htmlFor="patient-name" required error={errors.name}>
            <Input
              id="patient-name"
              value={form.name}
              onChange={(event) => update('name', event.target.value)}
              placeholder="Ej. María"
              invalid={!!errors.name}
            />
          </Field>

          <Field
            label="Apellido"
            htmlFor="patient-lastname"
            required
            error={errors.lastName}
          >
            <Input
              id="patient-lastname"
              value={form.lastName}
              onChange={(event) => update('lastName', event.target.value)}
              placeholder="Ej. Rodríguez"
              invalid={!!errors.lastName}
            />
          </Field>

          <Field
            label="Cédula"
            htmlFor="patient-ci"
            required={!form.hasNoCi}
            error={errors.ci}
            hint={
              form.hasNoCi
                ? 'Paciente registrado sin documento de identidad.'
                : undefined
            }
          >
            <Input
              id="patient-ci"
              value={form.ci}
              onChange={(event) => update('ci', event.target.value)}
              placeholder="V-12345678"
              inputMode="numeric"
              invalid={!!errors.ci}
            />
          </Field>

          <Field
            label="Fecha de nacimiento"
            htmlFor="patient-birthdate"
            hint="Permite calcular la edad automáticamente."
          >
            <Input
              id="patient-birthdate"
              type="date"
              max={todayISO()}
              value={form.birthDate}
              onChange={(event) => handleBirthDate(event.target.value)}
            />
          </Field>

          <Field label="Área" htmlFor="patient-area" required error={errors.area}>
            <Select
              id="patient-area"
              value={form.area}
              onChange={(event) => update('area', event.target.value)}
              invalid={!!errors.area}
            >
              {AREAS.map((area) => (
                <option key={area} value={area}>
                  {area}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="Teléfono" htmlFor="patient-phone">
            <Input
              id="patient-phone"
              value={form.phone}
              onChange={(event) => update('phone', event.target.value)}
              placeholder="0414-0000000"
            />
          </Field>
        </div>

        {form.isMinor ? (
          <div className="grid gap-4 rounded-xl border border-brand-100 bg-brand-50/50 p-4 sm:grid-cols-2">
            <Field
              label="Nombre del representante"
              htmlFor="patient-guardian"
              required
              error={errors.guardianName}
              className="sm:col-span-2"
            >
              <Input
                id="patient-guardian"
                value={form.guardianName}
                onChange={(event) => update('guardianName', event.target.value)}
                placeholder="Nombre y apellido del representante"
                invalid={!!errors.guardianName}
              />
            </Field>
            <Field
              label="Cédula del representante"
              htmlFor="patient-guardian-ci"
              className="sm:col-span-2"
            >
              <Input
                id="patient-guardian-ci"
                value={form.guardianCi}
                onChange={(event) => update('guardianCi', event.target.value)}
                placeholder="V-12345678"
              />
            </Field>
          </div>
        ) : null}

        {submitError ? <Alert tone="danger">{submitError}</Alert> : null}
      </form>
    </Modal>
  );
}
