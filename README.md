# Clínica Dr. Francisco Hidalgo — Frontend

Panel interno de gestión de citas médicas para el departamento de Historias
Médicas. Consume la API de `Clinica-Backend` con autenticación por cookie JWT.

## Stack

- **Astro** — páginas y layout del panel.
- **React** — islas interactivas (formularios, tablas, paneles por rol).
- **Tailwind CSS v4** — sistema de diseño.
- **TypeScript** — tipado estricto.
- **Fetch API con `credentials: 'include'`** — sesión por cookie httpOnly.

## Requisitos

- Node.js 20 o superior.
- Backend `Clinica-Backend` en ejecución.
- npm 10 o superior.

## Puesta en marcha

### 1. Levantar el backend

```bash
cd ../Clinica-Backend
npm install
copy .env.example .env
npm run db:migrate
npm run db:seed
npm run dev
```

La API queda en `http://localhost:4000/api`.

### 2. Levantar el frontend

```bash
npm install
copy .env.example .env
npm run dev
```

Abre `http://localhost:4321`.

### 3. Iniciar sesión

La base arranca sin datos demo ni cuentas privilegiadas. Al abrir la aplicación,
entra a **Configuración inicial** (`/setup`) y crea el jefe del departamento y,
opcionalmente, el administrador. Esas contraseñas no se guardan en `.env` ni en
la consola del servidor:

- El asistente solo funciona mientras no exista ninguna cuenta `jefe` o `admin`;
  luego queda bloqueado.
- Al finalizar se muestran los códigos de recuperación de cada cuenta. Guárdalos
  en un lugar seguro: no se envían por correo ni se vuelven a mostrar.
- Desde **Cuentas y roles** el jefe crea las cuentas de doctores y recepción, y
  puede generar códigos de recuperación y contraseñas temporales.

### Recuperación de contraseña sin correo

1. **Con código:** el usuario entra a *Olvidé mi contraseña*, ingresa su correo,
   su código de recuperación y define una nueva contraseña.
2. **Sin código:** registra una solicitud. El jefe la ve en *Cuentas y roles*,
   la aprueba y le entrega en persona una contraseña temporal. La cuenta deberá
   cambiarla al iniciar sesión.

Las solicitudes, la rotación del código y el bloqueo de sesiones anteriores se
gestionan en el backend; no se envía ningún código por correo.

## Scripts

| Comando           | Descripción                              |
| ----------------- | ---------------------------------------- |
| `npm run dev`     | Servidor de desarrollo en el puerto 4321 |
| `npm run build`   | Build estático en `dist/`                |
| `npm run preview` | Previsualiza el build                    |
| `npm run check`   | Verificación de tipos con Astro Check    |

## Roles y funcionalidades

### Historias Médicas (admin)

- Registrar pacientes con cédula, nombre, apellido, área y fecha de registro.
- Registrar y eliminar citas.
- Crear cuentas de doctores y recepción, activarlas o desactivarlas.
- Ver toda la agenda y la operación del día.

### Doctor

- Ver la cola de pacientes del día.
- Modificar el orden de atención.
- Notificar a recepción (asistencia, cambio de orden, mensajes generales).
- Marcar pacientes como atendidos.
- Cambiar su disponibilidad: disponible, en consulta o ausente.

### Recepción

- Confirmar la llegada de los pacientes.
- Pasar pacientes a sala y marcarlos como atendidos o no asistidos.
- Ver y marcar como leídas las notificaciones de los doctores.
- Consultar y actualizar la disponibilidad de los doctores.
- Registrar pacientes.

### Casos especiales

- Pacientes sin cédula: se pueden registrar sin documento.
- Menores de edad: se registran con los datos del representante y la edad se
  calcula desde la fecha de nacimiento.

## Estructura

```text
src/
├── components/
│   ├── layout/          # Sidebar y Topbar
│   └── ui/              # Button, Card, Badge, Modal, inputs, etc.
├── layouts/
│   └── Layout.astro     # Shell + guard de sesión por rol + logout
├── lib/
│   ├── api.ts           # Cliente HTTP con CORS, cookies y errores
│   ├── types.ts         # Modelos de dominio
│   └── utils.ts         # Formateadores, estados y etiquetas
├── modules/
│   ├── appointments/    # Agenda y formulario de citas
│   ├── auth/            # Login, sesión y hook useSession
│   ├── dashboard/       # Resumen general
│   ├── doctors/         # Cola del doctor
│   ├── patients/        # Registro de pacientes
│   ├── reception/       # Confirmación y notificaciones
│   └── users/           # Cuentas y roles
├── pages/
│   ├── index.astro      # Login
│   ├── dashboard.astro
│   ├── citas/index.astro
│   ├── pacientes.astro
│   ├── doctores.astro
│   ├── recepcion.astro
│   ├── admin/usuarios.astro
│   └── 404.astro
└── styles/global.css    # Tema Tailwind (paleta de marca)
```

## Conexión con la API

En `.env`:

```env
PUBLIC_API_URL=http://localhost:4000/api
```

- Todas las peticiones usan `credentials: 'include'`.
- El backend establece una cookie `httpOnly` al iniciar sesión.
- `useSession` valida la sesión contra `GET /auth/me`; si la cookie expiró o la
  cuenta fue desactivada, limpia la sesión local y vuelve al login.
- El usuario se cachea en `localStorage` solo para pintar el layout y filtrar
  el menú por rol. La autorización real la aplica el backend.
- El botón de cerrar sesión llama a `POST /auth/logout` y limpia la cookie.

### CORS

El backend permite `http://localhost:4321` por defecto. Si cambias el puerto o
el dominio del frontend, actualiza `CORS_ORIGIN` en
`Clinica-Backend/.env`:

```env
CORS_ORIGIN="http://localhost:4321"
```

## Endpoints utilizados

| Método | Ruta                          | Uso en el frontend                |
| ------ | ----------------------------- | --------------------------------- |
| POST   | `/auth/login`                 | Iniciar sesión                    |
| POST   | `/auth/logout`                | Cerrar sesión                     |
| GET    | `/auth/me`                    | Validar sesión                    |
| GET    | `/auth/setup/status`          | Saber si falta la configuración   |
| POST   | `/auth/setup`                 | Crear jefe y administrador        |
| POST   | `/auth/recover`               | Recuperar con código              |
| POST   | `/auth/recovery-requests`     | Solicitar restablecimiento        |
| GET    | `/auth/recovery-requests`     | Ver solicitudes (jefe)            |
| PATCH  | `/auth/recovery-requests/:id` | Aprobar/rechazar solicitud (jefe) |
| POST   | `/auth/change-password`       | Cambiar contraseña temporal       |
| GET    | `/patients`                   | Listar pacientes                  |
| POST   | `/patients`                   | Registrar paciente                |
| GET    | `/appointments`               | Listar citas                      |
| POST   | `/appointments`               | Registrar cita                    |
| PATCH  | `/appointments/:id`           | Cambiar estado                    |
| PATCH  | `/appointments/:id/order`     | Subir/bajar turno                 |
| DELETE | `/appointments/:id`           | Eliminar cita                     |
| GET    | `/users`                      | Listar cuentas (admin)            |
| POST   | `/users`                      | Crear cuenta                      |
| PATCH  | `/users/:id`                  | Activar/desactivar cuenta         |
| GET    | `/doctors`                    | Listar doctores activos           |
| GET    | `/doctors/status`             | Disponibilidad                    |
| PATCH  | `/doctors/:id/status`         | Cambiar disponibilidad            |
| GET    | `/notifications`              | Listar notificaciones             |
| POST   | `/notifications`              | Crear notificación                |
| PATCH  | `/notifications/:id`          | Marcar como leída                 |
| PATCH  | `/notifications/read-all`     | Marcar todas como leídas          |

La documentación completa del backend está en
`Clinica-Backend/README.md`.

## Notas y solución de problemas

- **“No se pudo conectar con el servidor”**: verifica que el backend esté
  corriendo en el puerto 4000 y que `PUBLIC_API_URL` sea correcto.
- **Error de CORS**: agrega el origen exacto del frontend a `CORS_ORIGIN` y
  reinicia el backend.
- **401 al navegar**: la cookie expiró o la cuenta fue desactivada. Vuelve a
  iniciar sesión.
- **415 en logout**: el endpoint espera un cuerpo JSON vacío (`{}`); el cliente
  HTTP del frontend ya lo envía automáticamente.
- **Reiniciar datos**: ejecuta `npm run db:reset` en el backend. Esto borra
  pacientes, citas y cuentas, y recrea solo el admin del seed.
- **Limpiar sesión local del navegador**:

  ```js
  localStorage.removeItem('clinica.session.v1');
  location.reload();
  ```

- El proyecto genera un sitio estático. El guard de rutas del layout es de UX;
  la API valida roles y sesión en cada petición.
