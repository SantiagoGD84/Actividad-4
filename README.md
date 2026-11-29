# Buena Leche - Sistema de Gestión de Inventarios

Aplicación web empresarial para gestionar productos lácteos, lotes, existencias, entradas, salidas, alertas y reportes.

## Tecnologías

- React 19, React Router DOM, Context API, Hooks, Axios y Recharts
- Node.js y Express
- PostgreSQL y Prisma ORM
- JWT
- Swagger/OpenAPI
- Docker Compose

## Funcionalidades

- Inicio de sesión con roles y permisos
- Dashboard con indicadores y gráficos
- Catálogo de 13 productos lácteos
- Administración de lotes y ubicaciones
- Entradas y salidas con validación FEFO
- Alertas de vencimiento, stock bajo y lotes agotados
- Reportes con filtros y exportación CSV
- Gestión de usuarios

## Ejecución local

### Frontend y backend en modo desarrollo

```powershell
cd backend
npm install
npm start

cd ../frontend
npm install
npm run dev
```

Direcciones:

- Aplicación: http://localhost:5173
- API: http://localhost:3000
- Swagger: http://localhost:3000/api-docs

### Docker Compose

```powershell
docker compose up --build
```

## Credenciales de desarrollo

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@buenaleche.com | BuenaLeche2026! |
| Supervisor | supervisor@buenaleche.com | BuenaLeche2026! |
| Operario | operario@buenaleche.com | BuenaLeche2026! |
| Auditor | auditor@buenaleche.com | BuenaLeche2026! |

Las contraseñas se cifran con bcrypt. No agregar secretos reales al repositorio.

## Base de datos

PostgreSQL está definido con Prisma en `backend/prisma/schema.prisma` y el entorno Docker mediante `docker-compose.yml`.

```powershell
cd backend
npm install
npx prisma generate
npx prisma migrate dev --name init
npm run prisma:seed
npm start
```

El modo actual ejecutado en esta máquina utiliza datos demo en memoria hasta completar la conexión a PostgreSQL. El servicio informa `database: demo-memory` en `GET /api/health`.

## Publicación

- Frontend: Vercel, con `VITE_API_URL` apuntando al backend público.
- Backend: Render o Railway, con `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` y `PORT`.
- GitHub: inicializar, confirmar y subir el proyecto sin archivos `.env`.
