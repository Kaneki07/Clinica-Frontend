# Documento base para la redacción del Capítulo I

## Proyecto: Sistema Web de Gestión de Citas Médicas de la Clínica Dr. Francisco Hidalgo

> **Uso de este documento:** este archivo reúne la información técnica y funcional real del proyecto (`Clinica-Frontend` + `Clinica-Backend`) para que un asistente de redacción (Gemini) pueda elaborar el Capítulo I de un Proyecto de Servicio Comunitario. Los textos de cada sección son borradores base: deben ajustarse al formato, normas APA y reglamento de la institución. Todo lo marcado como `[COMPLETAR]` o `[VERIFICAR]` debe ser confirmado por el estudiante antes de entregarlo.

---

## 0. Ficha técnica del proyecto

| Elemento | Información |
| --- | --- |
| Nombre del sistema | Sistema Web de Gestión de Citas Médicas |
| Organización beneficiaria | Clínica Dr. Francisco Hidalgo |
| Área usuaria principal | Departamento de Historias Médicas |
| Tipo de solución | Sistema web interno cliente-servidor (API REST + panel web) |
| Alcance funcional | Registro de pacientes, agenda de citas, cola de atención, disponibilidad médica, notificaciones internas y administración de cuentas por rol |
| Usuarios del sistema | Administrador (Historias Médicas), Doctor y Recepción |
| Frontend | Astro + React + Tailwind CSS + TypeScript |
| Backend | Node.js + TypeScript + Fastify 5 |
| Base de datos | SQLite mediante Prisma ORM 6.19.3 (migrable a PostgreSQL) |
| Seguridad | Autenticación JWT en cookie `httpOnly`, hash de contraseñas con bcryptjs, control de acceso por roles, Helmet, CORS y rate limit |
| Año del proyecto | 2026 |
| Autor(es) | `[COMPLETAR: nombres y apellidos, cédula]` |
| Tutor(a) académico(a) | `[COMPLETAR]` |
| Tutor(a) comunitario(a) | `[COMPLETAR]` |
| Institución / carrera | `[COMPLETAR: universidad, carrera, mención]` |
| Comunidad / sector | `[COMPLETAR: ciudad, municipio, estado]` |
| Lapso académico | `[COMPLETAR]` |

### Descripción breve

La Clínica Dr. Francisco Hidalgo requiere coordinar diariamente el registro de pacientes, la asignación de citas por doctor y el flujo de atención entre el departamento de Historias Médicas, la recepción y los consultorios. El proyecto consiste en un sistema web interno que centraliza esa operación: permite registrar pacientes, programar citas, ordenar la cola de atención, confirmar la llegada del paciente, marcar su paso a sala, registrar la atención, gestionar la disponibilidad de los doctores y enviar avisos entre el consultorio y la recepción, todo bajo autenticación y permisos diferenciados por rol.

> **Precisión de alcance:** aunque el rol administrador se denomina "Historias Médicas", el sistema **no almacena el contenido clínico de la historia médica** (diagnósticos, tratamientos, antecedentes). Gestiona el registro administrativo del paciente y la agenda de citas. Esta delimitación es importante para el planteamiento y la justificación.

---

## 1. Cómo usar este documento con Gemini

Se recomienda enviar el siguiente prompt junto con este archivo:

```text
Actúa como metodólogo de proyectos de Servicio Comunitario.
Con la información técnica y funcional de este documento, redacta el Capítulo I
"El Problema" con las secciones: Origen del Estudio, Planteamiento del Problema,
Líneas de Investigación, Objetivos de la Investigación (general y específicos),
Justificación y Finalidad. Usa un estilo académico en español, en tercera persona,
con párrafos de 5 a 8 líneas y normas APA 7. No inventes datos institucionales:
mantén los campos [COMPLETAR] visibles. Coherentiza todas las secciones con el
alcance real del sistema descrito en el apartado 0 y 7.
```

---

## 2. CAPÍTULO I: EL PROBLEMA

### 2.1. Origen del Estudio

> **Borrador base:**

El presente estudio surge de la necesidad observada en la Clínica Dr. Francisco Hidalgo, específicamente en el departamento de Historias Médicas, donde la gestión de citas y el control de la atención diaria representan una actividad operativa de alta demanda. La institución atiende a pacientes de distintas especialidades y debe coordinar, en una misma jornada, el registro de nuevos pacientes, la programación de consultas, la confirmación de llegada en recepción, el paso del paciente a sala y el cierre de la atención por parte del médico.

Cuando esta coordinación se realiza con instrumentos aislados —libros de registro, hojas de cálculo, mensajes informales o llamadas telefónicas—, la información se fragmenta entre el área administrativa, la recepción y los consultorios. Como consecuencia, se dificulta conocer en tiempo real la agenda del día, el orden de atención, la disponibilidad de cada doctor y las novedades que ocurren durante la jornada. A esto se suman riesgos propios del manejo manual: duplicidad de citas, pérdida de datos, errores de transcripción, poca trazabilidad de los cambios y dificultad para consultar el historial administrativo del paciente.

El origen del estudio se enmarca, además, en el cumplimiento del Servicio Comunitario del estudiante de educación superior, cuyo propósito es vincular la formación académica con la solución de problemas reales de una comunidad. En este caso, la comunidad está conformada por el personal de la clínica y, de manera indirecta, por los pacientes que reciben el servicio. El estudiante aporta sus conocimientos en desarrollo de software y tecnologías de la información para construir una herramienta adaptada a la operación concreta de la institución, en lugar de imponer una solución genérica.

`[COMPLETAR: describir con datos propios cómo se realizaba el proceso antes del sistema, cuántas personas laboran en el área, cuántas citas se atienden aproximadamente por día y cómo surgió el contacto con la clínica. Si existe un diagnóstico inicial o entrevista con el personal, mencionarlo aquí.]`

**Nota para redacción:** el "origen" debe narrar el contexto y la motivación, no los objetivos. Evitar adelantar la solución técnica; basta con señalar que se identificó la necesidad de un sistema web de gestión.

---

### 2.2. Planteamiento del Problema

> **Borrador base:**

La Clínica Dr. Francisco Hidalgo desarrolla su actividad asistencial con un flujo de atención que involucra tres actores principales: el departamento de Historias Médicas, que administra el registro de pacientes y la programación de citas; la recepción, que recibe al paciente y controla su llegada; y el cuerpo médico, que atiende a los pacientes según la agenda y el orden establecido. La eficiencia de ese flujo depende de que los tres actores compartan información oportuna y confiable.

Sin embargo, cuando la información se gestiona de forma manual o dispersa, aparecen situaciones que afectan la operación: un paciente puede ser registrado dos veces o con datos incompletos; una cita puede coincidir en fecha y hora con otra del mismo doctor; la recepción puede no saber con certeza qué pacientes están confirmados o en sala; el médico puede desconocer cambios de último momento; y el personal administrativo puede carecer de una visión consolidada de la jornada. Estas situaciones generan demoras, reprocesos, inconformidad en el paciente y desgaste en el personal.

A ello se agrega la necesidad de resguardar la información y de restringir el acceso según las responsabilidades de cada cargo. En un registro manual o compartido sin controles, cualquier persona con acceso al archivo físico o digital podría consultar o modificar datos sin que quede constancia de quién lo hizo. Igualmente, la ausencia de validaciones facilita errores en fechas, horas, edades y datos de contacto, lo que repercute en la calidad del servicio.

El proyecto propone atender esta situación mediante un sistema web que centralice el registro de pacientes, la agenda de citas y la coordinación operativa entre recepción y consulta, con acceso diferenciado por rol y validaciones que reduzcan los errores. No obstante, antes de formular la solución debe precisarse el problema en términos de investigación.

**Formulación del problema (pregunta principal):**

> ¿Cómo contribuir a la organización del registro de pacientes y de la agenda de citas, así como a la coordinación entre recepción y consulta, en la Clínica Dr. Francisco Hidalgo mediante el desarrollo de un sistema web de gestión de citas médicas?

**Preguntas secundarias sugeridas:**

1. ¿Cómo se realiza actualmente el registro de pacientes, la programación de citas y el control de la atención en la clínica?
2. ¿Qué requerimientos funcionales y no funcionales debe cumplir un sistema web ajustado a la operación de la institución?
3. ¿Qué arquitectura, modelo de datos y mecanismos de seguridad resultan adecuados para gestionar pacientes, citas, disponibilidad médica y notificaciones?
4. ¿Cómo validar que el sistema cumple con los requerimientos y que los roles acceden únicamente a las funciones que les corresponden?

`[COMPLETAR: si la institución facilitó cifras, incluir datos cuantificados (citas diarias, pacientes registrados, tiempo promedio de espera, cantidad de personal). Si no existen cifras, indicar que el diagnóstico se basa en observación directa y entrevistas, y describir la muestra.]`

---

### 2.3. Líneas de Investigación

> **Borrador base:**

El proyecto se inscribe en la línea de investigación institucional relacionada con las **Tecnologías de la Información y la Comunicación (TIC) aplicadas al desarrollo social y organizacional**, y de manera específica en la sublínea de **desarrollo de sistemas de información y software**, por cuanto implica el análisis, diseño, implementación y validación de una solución informática que responde a una necesidad concreta de una organización de salud.

Asimismo, el estudio articula el área de **salud y bienestar** con el área de **innovación tecnológica**, al emplear herramientas de software libre y estándares abiertos para mejorar un proceso administrativo sin intervenir el acto médico. La vinculación entre ambas áreas permite que el conocimiento académico se traduzca en un bien social tangible para la comunidad atendida por la clínica.

`[COMPLETAR: sustituir los nombres anteriores por la línea y sublínea exactas del catálogo de la universidad. Indicar también la línea del programa de Servicio Comunitario y el área de conocimiento según la clasificación institucional.]`

**Nota para redacción:** la línea de investigación no se inventa; debe coincidir textualmente con la aprobada por la institución. Si la universidad maneja una sola línea general, mencionarla y explicar la relación del proyecto con ella.

---

### 2.4. Objetivos de la Investigación

#### 2.4.1. Objetivo General

> **Borrador base:**

Desarrollar un sistema web para la gestión de citas médicas de la Clínica Dr. Francisco Hidalgo que centralice el registro de pacientes, la agenda de consultas y la coordinación entre recepción y consulta, mediante autenticación y control de acceso por roles.

#### 2.4.2. Objetivos Específicos

> **Borrador base:**

1. Diagnosticar el proceso actual de registro de pacientes, programación de citas y control de la atención en la clínica, a fin de identificar necesidades, actores y puntos críticos.
2. Determinar los requerimientos funcionales y no funcionales del sistema a partir del diagnóstico y de las entrevistas con el personal de Historias Médicas, recepción y cuerpo médico.
3. Diseñar la arquitectura del sistema, el modelo de datos y las interfaces de usuario, considerando los roles de administrador, doctor y recepción.
4. Implementar una API REST segura que gestione autenticación, usuarios, pacientes, citas, disponibilidad médica y notificaciones, con validación de permisos en el servidor.
5. Implementar el panel web con los módulos de inicio de sesión, tablero general, citas, pacientes, cola del doctor, recepción y administración de cuentas.
6. Validar el funcionamiento del sistema mediante pruebas funcionales, de roles y de flujo de atención, con la participación del personal de la institución.

`[COMPLETAR / AJUSTAR: la cantidad de objetivos específicos debe reflejar la metodología declarada. Si el proyecto se desarrolla con una metodología específica (cascada, Scrum, prototipado), conviene que los objetivos sigan sus fases. Evitar objetivos que no se puedan verificar.]`

---

### 2.5. Justificación de la Investigación

> **Borrador base:**

La presente investigación se justifica por su aporte **institucional**, **social**, **técnico**, **económico** y **metodológico**.

**Institucional.** La clínica obtiene una herramienta ajustada a su operación que ordena el registro de pacientes y la agenda de citas, reduce la dependencia de registros manuales y facilita la coordinación entre sus áreas. El sistema permite consultar la jornada, conocer la disponibilidad de los doctores y mantener un registro consistente de la atención.

**Social.** Los pacientes se benefician de un servicio más ordenado: citas mejor controladas, menor probabilidad de duplicidad o pérdida de información y una atención más predecible. Al mejorar la coordinación interna, se contribuye a reducir tiempos de espera y a elevar la calidad percibida del servicio de salud.

**Técnica.** El proyecto aplica tecnologías actuales y adecuadas al contexto: una API REST tipada con Node.js, TypeScript y Fastify; una base de datos gestionada con Prisma; y un panel web construido con Astro, React y Tailwind CSS. La separación entre frontend y backend facilita el mantenimiento, la evolución y una eventual migración de SQLite a PostgreSQL sin reescribir la lógica del dominio.

**Económica.** La solución se construye con herramientas de código abierto y puede ejecutarse en infraestructura de bajo costo. Evita la contratación de licencias propietarias y disminuye gastos asociados a reprocesos, impresiones y correcciones manuales. Al ser un desarrollo propio de la institución, no genera pagos recurrentes de licencia.

**Metodológica.** El proyecto deja un precedente replicable: un diagnóstico, un conjunto de requerimientos, un modelo de datos y una arquitectura documentada que pueden servir de referencia para futuros proyectos de Servicio Comunitario o para otras instituciones de salud de características similares.

**Valor académico.** El estudiante integra competencias de análisis, diseño, programación, seguridad, bases de datos y gestión de proyectos en un caso real, cumpliendo el propósito formativo y social del Servicio Comunitario.

`[COMPLETAR: agregar argumentos propios de la carrera y de la comunidad. Si se dispone de datos del diagnóstico (por ejemplo, cantidad de citas o tiempo de espera), usarlos para sustentar la justificación con evidencia.]`

---

### 2.6. Finalidad de la Investigación

> **Borrador base:**

La finalidad del proyecto es contribuir a la transformación digital del proceso administrativo de la Clínica Dr. Francisco Hidalgo, de modo que el registro de pacientes, la programación de citas y la coordinación entre recepción y consulta se realicen de forma centralizada, segura y trazable. Se busca que el personal disponga de información oportuna para tomar decisiones operativas y que el paciente reciba un servicio más ordenado.

De manera complementaria, el proyecto persigue dejar capacidad instalada en la institución: una solución documentada, con roles definidos y procedimientos claros, que el personal pueda operar y que pueda evolucionar en el futuro. Finalmente, se aspira a que el trabajo sirva como experiencia de vinculación entre la universidad y la comunidad, demostrando que el desarrollo de software puede aportar soluciones concretas a problemas locales.

`[COMPLETAR: vincular la finalidad con el objetivo general y con el impacto esperado a corto, mediano y largo plazo. Evitar prometer resultados clínicos que el sistema no controla.]`

---

## 3. Coherencia interna del capítulo (checklist)

Antes de entregar, verificar que:

- [ ] El **origen** describe el contexto y la motivación, sin confundirse con la justificación.
- [ ] El **planteamiento** presenta la situación, sus consecuencias y termina en una pregunta de investigación.
- [ ] La **línea de investigación** coincide textualmente con el catálogo institucional.
- [ ] El **objetivo general** contiene un verbo en infinitivo, el objeto de estudio y el contexto.
- [ ] Cada **objetivo específico** se deriva del general, es verificable y sigue una secuencia lógica.
- [ ] La **justificación** responde a "por qué" y la **finalidad** a "para qué".
- [ ] Todas las secciones mencionan el mismo alcance (registro administrativo y agenda, no historia clínica).
- [ ] Los datos institucionales y personales están completos y verificados.
- [ ] Se aplican las normas APA 7 y el formato exigido por la universidad.

---

## 4. Descripción funcional del sistema (insumo para la redacción)

### 4.1. Problemas que atiende el sistema

| Situación problemática | Respuesta del sistema |
| --- | --- |
| Registro de pacientes disperso o duplicado | Registro único con validación de cédula y datos mínimos |
| Citas duplicadas para un mismo doctor, fecha y hora | Validación de solapamiento antes de crear la cita |
| Desconocimiento del orden de atención | Cola ordenada por turno, con posibilidad de subir o bajar |
| Falta de comunicación entre consultorio y recepción | Notificaciones internas con estado leído/no leído |
| Desconocimiento de la disponibilidad médica | Estado del doctor: disponible, en consulta o ausente |
| Acceso indiscriminado a la información | Autenticación y autorización por rol en cada petición |
| Errores en edades y fechas | Cálculo automático de edad y validación de formatos |
| Pacientes sin cédula o menores de edad | Registro sin documento y con datos del representante |

### 4.2. Roles y funcionalidades

**Administrador (Historias Médicas)**

- Registrar pacientes con cédula, nombre, apellido, área, teléfono y fecha de nacimiento.
- Registrar, reprogramar en estado y eliminar citas.
- Crear cuentas de doctores y de recepción; activarlas o desactivarlas.
- Consultar la agenda completa y la operación del día.
- Ver y gestionar notificaciones.
- Eliminar pacientes y sus citas asociadas.

**Doctor**

- Ver la cola de pacientes del día.
- Modificar el orden de atención de su cola.
- Notificar a recepción (asistencia, cambio de orden o mensaje general).
- Pasar al paciente a sala y marcarlo como atendido.
- Cambiar su propia disponibilidad.

**Recepción**

- Registrar pacientes.
- Confirmar la llegada del paciente.
- Pasar al paciente a sala y marcarlo como atendido o no asistido.
- Consultar y actualizar la disponibilidad de los doctores.
- Ver las notificaciones de los doctores y marcarlas como leídas.

### 4.3. Flujo de estados de una cita

```text
pendiente → confirmada → en_sala → atendida
     │           │           │
     ├───────────┴───────────┴──→ cancelada
     └───────────┴───────────┴──→ no_asistio
```

- El sistema valida que solo se apliquen transiciones permitidas.
- Cada rol tiene restricciones sobre los estados que puede asignar.
- Una cita cancelada o no asistida libera el horario para una nueva cita.

### 4.4. Reglas de negocio implementadas

1. No se permite más de una cita activa para el mismo doctor en la misma fecha y hora.
2. Solo un administrador puede crear y eliminar citas.
3. Solo administradores y recepción pueden registrar pacientes.
4. Un doctor solo puede modificar su propia disponibilidad.
5. Un doctor solo puede pasar al paciente a sala o marcarlo como atendido.
6. Recepción puede confirmar, pasar a sala, marcar atendido, cancelar o registrar inasistencia.
7. Las notificaciones de un doctor son visibles para él; recepción y administración ven todas.
8. La cédula del paciente es opcional, pero si se registra no puede repetirse.
9. Si el paciente es menor de edad, se exige el nombre del representante.
10. La edad se calcula automáticamente a partir de la fecha de nacimiento.
11. Toda ruta protegida revalida el usuario en la base de datos, por lo que desactivar una cuenta revoca su acceso de inmediato.
12. El cierre de sesión elimina la cookie de autenticación.

### 4.5. Módulos del panel web

| Módulo | Ruta | Función |
| --- | --- | --- |
| Inicio de sesión | `/` | Autenticación y selección de rol |
| Tablero general | `/dashboard` | Resumen de citas del día, pacientes, sala y doctores disponibles |
| Citas | `/citas` | Agenda, creación, cambio de estado y eliminación |
| Pacientes | `/pacientes` | Registro y consulta de pacientes |
| Doctores | `/doctores` | Cola del doctor y control de su jornada |
| Recepción | `/recepcion` | Confirmación de llegadas, sala y notificaciones |
| Cuentas y roles | `/admin/usuarios` | Creación y activación de cuentas |
| Página no encontrada | `/404` | Manejo de rutas inválidas |

### 4.6. Arquitectura técnica

```text
Navegador
   │  HTTPS / fetch con cookie httpOnly
   ▼
Frontend (Astro + React + Tailwind)
   │  JSON / REST, credenciales incluidas
   ▼
Backend (Node.js + Fastify + TypeScript)
   │  Prisma ORM
   ▼
Base de datos (SQLite en desarrollo / PostgreSQL en producción)
```

**Decisiones técnicas relevantes**

- **Separación frontend/backend:** permite evolucionar la interfaz y la API de forma independiente.
- **Autenticación con JWT en cookie `httpOnly`:** evita que el token quede expuesto a scripts del navegador.
- **Autorización en el servidor:** el filtro de menús del frontend es solo de experiencia de usuario; la API valida el rol en cada petición.
- **Validación de datos:** esquemas de validación en las rutas y funciones auxiliares para fechas, horas y edad.
- **Contraseñas:** se almacenan con hash bcrypt; nunca se devuelven en las respuestas.
- **Rate limit en el login:** limita intentos por IP para reducir ataques de fuerza bruta.
- **SQLite en desarrollo:** facilita la puesta en marcha sin instalar un servidor de base de datos; el modelo es migrable a PostgreSQL.
- **Prisma:** ofrece migraciones versionadas y tipado del modelo de datos.

### 4.7. Modelo de datos (entidades principales)

| Entidad | Campos relevantes | Propósito |
| --- | --- | --- |
| `User` | cédula, nombre, apellido, correo, hash de contraseña, rol, especialidad, área, teléfono, activo | Cuentas del personal |
| `Patient` | cédula opcional, nombre, apellido, fecha de nacimiento, área, teléfono, menor de edad, representante | Registro administrativo del paciente |
| `Appointment` | paciente, doctor, especialidad, fecha, hora, nota, estado, turno | Cita médica |
| `Notification` | cita opcional, doctor, mensaje, tipo, leído | Comunicación interna |
| `DoctorStatus` | doctor, estado, actualizado | Disponibilidad médica |

### 4.8. Alcance y limitaciones

**Incluido**

- Gestión administrativa de pacientes.
- Agenda de citas y control del flujo de atención.
- Disponibilidad de doctores.
- Notificaciones internas.
- Administración de cuentas y roles.
- Autenticación y autorización.

**No incluido (fuera del alcance)**

- Contenido clínico de la historia médica (diagnósticos, tratamientos, recetas).
- Facturación, cobros o seguros.
- Historia clínica electrónica completa.
- Portal para pacientes.
- Integración con equipos médicos o laboratorios.
- Aplicación móvil nativa.
- Notificaciones por correo, SMS o WhatsApp.

`[VERIFICAR: ajustar el alcance si el estudiante prevé incorporar algún módulo adicional antes de la defensa.]`

### 4.9. Beneficiarios

- **Directos:** personal de Historias Médicas, recepción y doctores de la clínica.
- **Indirectos:** pacientes y familiares que reciben el servicio.
- **Académicos:** estudiante, tutor y universidad, por la aplicación de conocimientos en un contexto real.

### 4.10. Resultados esperados

1. Un sistema web operativo que centralice pacientes, citas y coordinación interna.
2. Una reducción de errores asociados al registro manual y a la duplicidad de citas.
3. Información oportuna sobre la agenda del día y la disponibilidad médica.
4. Trazabilidad de los cambios de estado de las citas y de las notificaciones.
5. Documentación técnica y funcional que permita al personal operar y mantener el sistema.

`[COMPLETAR: si el proyecto ya fue probado con el personal, describir los resultados observados y la aceptación. Si aún no, redactar en futuro y aclarar que son resultados esperados.]`

---

## 5. Guía de estilo para Gemini

- Redactar en **tercera persona** y tiempo presente para el diagnóstico; futuro para las acciones del proyecto.
- Mantener un tono **académico, claro y sobrio**; evitar lenguaje publicitario.
- No afirmar que el sistema "elimina" o "garantiza" problemas: usar "contribuye a", "reduce", "facilita", "permite".
- No atribuir al sistema funciones que no tiene (historia clínica, facturación, diagnóstico médico).
- No inventar cifras, nombres, leyes ni líneas de investigación.
- Conservar los marcadores `[COMPLETAR]` y `[VERIFICAR]` hasta que el estudiante los resuelva.
- Extensión orientativa del capítulo: **5 a 8 páginas** según el reglamento institucional.
- Citas y referencias en **APA 7**. Sugerencias de fuentes a consultar y citar:
  - Ley de Servicio Comunitario del Estudiante de Educación Superior de Venezuela.
  - Organización Mundial de la Salud / OPS: salud digital y sistemas de información en salud.
  - Literatura sobre sistemas de información, gestión de citas y transformación digital en salud.
  - Documentación oficial de las tecnologías utilizadas (Astro, React, Fastify, Prisma, SQLite/PostgreSQL).

---

## 6. Glosario de apoyo

| Término | Definición |
| --- | --- |
| API REST | Interfaz de programación que expone recursos mediante HTTP y JSON. |
| Frontend | Parte del sistema que interactúa con el usuario en el navegador. |
| Backend | Parte del sistema que procesa la lógica, valida permisos y accede a la base de datos. |
| JWT | Token firmado que identifica al usuario autenticado. |
| Cookie `httpOnly` | Cookie que no puede ser leída por JavaScript, lo que reduce el riesgo de robo de sesión. |
| Rol | Perfil de usuario que determina qué acciones puede realizar. |
| ORM | Capa que traduce objetos del código a tablas de la base de datos. |
| Migración | Cambio versionado de la estructura de la base de datos. |
| Trazabilidad | Capacidad de conocer quién hizo qué y cuándo. |

---

## 7. Preguntas frecuentes que el capítulo debe poder responder

1. ¿Qué problema concreto resuelve el sistema y a quién afecta?
2. ¿Por qué se eligió un sistema web y no otra alternativa?
3. ¿Qué funciones están dentro y fuera del alcance?
4. ¿Cómo se protege la información y se controla el acceso?
5. ¿Qué evidencia respalda la necesidad del proyecto?
6. ¿Qué aporta el proyecto a la comunidad y a la formación del estudiante?
7. ¿Cómo se verificará que el sistema funciona correctamente?

---

*Documento generado como insumo académico a partir de la revisión de los repositorios `Clinica-Frontend` y `Clinica-Backend`. Ajustar y validar con el tutor antes de su entrega.*
