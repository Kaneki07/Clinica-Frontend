import { useEffect, useMemo, useState } from 'react';
import {
  BadgeCheck,
  Phone,
  Plus,
  Search,
  ShieldAlert,
  UserRound,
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
  SearchInput,
  Select,
} from '../../components/ui';
import { AREAS, calcAge, formatDate, pluralize } from '../../lib/utils';
import type { Patient } from '../../lib/types';
import { hasRole, useSession } from '../auth/session';
import { listPatients } from './service';
import PatientForm from './PatientForm';

export default function PatientsManager() {
  const { user } = useSession();
  const canRegister = hasRole(user, ['admin', 'recepcion']);

  const [patients, setPatients] = useState<Patient[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('todas');
  const [formOpen, setFormOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  async function refresh() {
    setLoading(true);
    try {
      setPatients(await listPatients());
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void refresh();
  }, []);

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return patients.filter((patient) => {
      const matchesQuery =
        !normalized ||
        `${patient.name} ${patient.lastName}`
          .toLowerCase()
          .includes(normalized) ||
        (patient.ci ?? '').toLowerCase().includes(normalized) ||
        (patient.guardianName ?? '').toLowerCase().includes(normalized);
      const matchesArea = area === 'todas' || patient.area === area;
      return matchesQuery && matchesArea;
    });
  }, [patients, query, area]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold tracking-wide text-brand-700 uppercase">
            Historias Médicas
          </p>
          <h2 className="font-display mt-1 text-xl font-semibold text-slate-900">
            Registro de pacientes
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {pluralize(patients.length, 'paciente registrado', 'pacientes registrados')} en el sistema.
          </p>
        </div>
        {canRegister ? (
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="h-4 w-4" />
            Registrar paciente
          </Button>
        ) : null}
      </div>

      {notice ? <Alert tone="success">{notice}</Alert> : null}

      {!canRegister ? (
        <Alert tone="info">
          Tu rol es de solo lectura en este módulo. La recepción o Historias
          Médicas pueden registrar nuevos pacientes.
        </Alert>
      ) : null}

      <Card>
        <CardHeader
          title="Pacientes"
          description="Cédula, área y datos de contacto."
          icon={<Users className="h-4 w-4" />}
          action={
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <SearchInput
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Buscar por nombre o cédula..."
                className="sm:w-64"
              />
              <Select
                value={area}
                onChange={(event) => setArea(event.target.value)}
                className="sm:w-48"
                aria-label="Filtrar por área"
              >
                <option value="todas">Todas las áreas</option>
                {AREAS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </Select>
            </div>
          }
        />

        {loading ? (
          <div className="px-6 py-12 text-center text-sm text-slate-400">
            Cargando pacientes...
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={<Search className="h-5 w-5" />}
            title="Sin resultados"
            description={
              patients.length === 0
                ? 'Aún no hay pacientes registrados. Registra el primero para comenzar.'
                : 'No encontramos pacientes con ese criterio de búsqueda.'
            }
            action={
              canRegister && patients.length === 0 ? (
                <Button size="sm" onClick={() => setFormOpen(true)}>
                  <Plus className="h-4 w-4" />
                  Registrar paciente
                </Button>
              ) : undefined
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead>
                <tr className="border-b border-slate-100 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <th className="px-5 py-3 sm:px-6">Paciente</th>
                  <th className="px-4 py-3">Cédula</th>
                  <th className="px-4 py-3">Área</th>
                  <th className="px-4 py-3">Edad</th>
                  <th className="px-4 py-3">Contacto</th>
                  <th className="px-5 py-3 sm:px-6">Registro</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {filtered.map((patient) => {
                  const age = calcAge(patient.birthDate);
                  return (
                    <tr
                      key={patient.id}
                      className="transition hover:bg-slate-50/70"
                    >
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-3">
                          <Avatar
                            name={patient.name}
                            lastName={patient.lastName}
                            size="sm"
                            tone={patient.isMinor ? 'violet' : 'brand'}
                          />
                          <div className="min-w-0">
                            <p className="flex items-center gap-1.5 font-semibold text-slate-800">
                              {patient.name} {patient.lastName}
                              {patient.isMinor ? (
                                <Badge tone="violet">Menor</Badge>
                              ) : null}
                            </p>
                            <p className="text-xs text-slate-500">
                              {patient.isMinor && patient.guardianName
                                ? `Representante: ${patient.guardianName}`
                                : patient.birthDate
                                  ? `Nacimiento: ${formatDate(patient.birthDate)}`
                                  : 'Sin fecha de nacimiento'}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        {patient.ci ? (
                          <span className="font-mono text-xs text-slate-700">
                            {patient.ci}
                          </span>
                        ) : (
                          <Badge tone="amber" dot>
                            Sin cédula
                          </Badge>
                        )}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs font-medium text-slate-600">
                          {patient.area}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="text-xs text-slate-600">
                          {age !== null ? `${age} años` : '—'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        {patient.phone ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
                            <Phone className="h-3.5 w-3.5 text-slate-400" />
                            {patient.phone}
                          </span>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 sm:px-6">
                        <div className="flex items-center gap-2">
                          {patient.ci ? (
                            <BadgeCheck className="h-3.5 w-3.5 text-brand-600" />
                          ) : (
                            <ShieldAlert className="h-3.5 w-3.5 text-amber-500" />
                          )}
                          <span className="text-xs text-slate-500">
                            {formatDate(patient.createdAt)}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-3 text-xs text-slate-400 sm:px-6">
          <span>
            Mostrando {filtered.length} de {pluralize(patients.length, 'paciente', 'pacientes')}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <UserRound className="h-3.5 w-3.5" />
            Datos internos de Historias Médicas
          </span>
        </div>
      </Card>

      <PatientForm
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onCreated={(patient) => {
          setPatients((current) => [patient, ...current]);
          setNotice(
            `Paciente ${patient.name} ${patient.lastName} registrado correctamente.`,
          );
        }}
      />
    </div>
  );
}
