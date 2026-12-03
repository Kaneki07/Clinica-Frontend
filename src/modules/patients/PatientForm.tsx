import { useState, type SyntheticEvent } from 'react';
import { Alert, Button, Field, Input, Modal, Select } from '../../components/ui';
import {
  AREAS,
  CI_TYPES,
  SPECIALTIES,
  calcAge,
  isMinorCiType,
  todayISO,
} from '../../lib/utils';
import type { CiType, Patient } from '../../lib/types';
import { createPatient } from './service';

interface Props {
  open: boolean;
  onClose: () => void;
  onCreated: (patient: Patient) => void;
  specialties?: string[];
}

const emptyForm = {
  ci: '',
  ciType: 'V' as CiType,
  name: '',
  lastName: '',
  birthDate: '',
  area: 'Medicina General',
  phone: '',
  isMinor: false,
  guardianName: '',
  guardianCi: '',
  childNumber: '1',
};

export default function PatientForm({
  open,
  onClose,
  onCreated,
  specialties,
}: Props) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const areaOptions =
    specialties && specialties.length > 0 ? specialties : [...SPECIALTIES, ...AREAS.slice(SPECIALTIES.length)];
  const uniqueAreas = [...new Set(areaOptions)];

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

    const minorType = isMinorCiType(form.ciType);
    if (form.ciType === 'V' || form.ciType === 'E') {
      if (!form.ci.trim()) nextErrors.ci = 'Ingresa el número de cédula.';
    }
    if (minorType) {
      if (!form.guardianCi.trim()) {
        nextErrors.guardianCi = 'Indica la cédula del representante.';
      }
      if (!form.guardianName.trim()) {
        nextErrors.guardianName = 'Indica el nombre del representante.';
      }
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
        ci:
          form.ciType === 'SC' || minorType ? undefined : form.ci,
        ciType: form.ciType,
        name: form.name,
        lastName: form.lastName,
        birthDate: form.birthDate || undefined,
        area: form.area,
        phone: form.phone || undefined,
        isMinor: minorType || form.isMinor,
        guardianName: form.guardianName || undefined,
        guardianCi: form.guardianCi || undefined,
        childNumber:
          minorType ? Math.max(Number(form.childNumber) || 1, 1) : undefined,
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
        <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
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
            label="Tipo de cédula"
            htmlFor="patient-ci-type"
            required
            hint="Selecciona el documento que presenta el paciente."
          >
            <Select
              id="patient-ci-type"
              value={form.ciType}
              onChange={(event) => {
                const nextType = event.target.value as CiType;
                update('ciType', nextType);
                if (nextType === 'M' || nextType === 'N') {
                  update('isMinor', true);
                  update('ci', '');
                }
                if (nextType === 'SC') update('ci', '');
              }}
            >
              {CI_TYPES.map((type) => (
                <option key={type.value} value={type.value}>
                  {type.short} — {type.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field
            label="Número de cédula"
            htmlFor="patient-ci"
            required={form.ciType === 'V' || form.ciType === 'E'}
            error={errors.ci}
            hint={
              form.ciType === 'SC'
                ? 'Al guardar se generará un código único para identificar al paciente.'
                : isMinorCiType(form.ciType)
                  ? 'Se construye con la cédula del representante y el número de hijo.'
                  : 'Solo números, sin puntos ni guiones.'
            }
          >
            <Input
              id="patient-ci"
              value={form.ci}
              onChange={(event) => update('ci', event.target.value)}
              placeholder={
                form.ciType === 'SC'
                  ? 'Se genera automáticamente'
                  : isMinorCiType(form.ciType)
                    ? 'Se genera con el representante'
                    : '12345678'
              }
              inputMode="numeric"
              disabled={form.ciType === 'SC' || isMinorCiType(form.ciType)}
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
              {uniqueAreas.map((area) => (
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

        {form.isMinor || isMinorCiType(form.ciType) ? (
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
              required={isMinorCiType(form.ciType)}
              error={errors.guardianCi}
              hint="Ej. V-11111111"
            >
              <Input
                id="patient-guardian-ci"
                value={form.guardianCi}
                onChange={(event) => update('guardianCi', event.target.value)}
                placeholder="V-12345678"
                invalid={!!errors.guardianCi}
              />
            </Field>
            <Field
              label="Número de hijo"
              htmlFor="patient-child-number"
              hint="1 para el primer hijo, 2 para el segundo, etc."
            >
              <Input
                id="patient-child-number"
                type="number"
                min={1}
                max={50}
                value={form.childNumber}
                onChange={(event) => update('childNumber', event.target.value)}
                disabled={!isMinorCiType(form.ciType)}
              />
            </Field>
            {isMinorCiType(form.ciType) && form.guardianCi.trim() ? (
              <p className="rounded-lg bg-white px-3 py-2 text-xs text-slate-600 ring-1 ring-slate-200 ring-inset sm:col-span-2">
                Identificador del menor:{' '}
                <strong>
                  {form.ciType}-
                  {form.guardianCi.replace(/^[A-Za-z]-?/, '')}
                  {Number(form.childNumber) > 1
                    ? `-${Number(form.childNumber)}`
                    : ''}
                </strong>
              </p>
            ) : null}
          </div>
        ) : null}

        {submitError ? <Alert tone="danger">{submitError}</Alert> : null}
      </form>
    </Modal>
  );
}
