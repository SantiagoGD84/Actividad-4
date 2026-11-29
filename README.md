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

PostgreSQL está conectado y operativo. `GET /api/health` devuelve `database: postgresql` y `connected: true`.

## Verificación realizada

- Migración Prisma aplicada a PostgreSQL 17.
- Datos iniciales cargados: 13 productos, 4 lotes y 4 usuarios.
- CRUD de productos probado con creación y actualización reales.
- Entradas y salidas probadas mediante transacciones.
- Reinicio del backend probado; los movimientos y existencias permanecieron disponibles.
- Frontend compilado con Vite.
- Swagger respondió HTTP 200.
- Capturas reales guardadas en `docs/evidencias`.
- Docker Desktop quedó instalado, pero el motor no respondió durante esta ejecución y el stack Compose no pudo verificarse.

## Corrección de módulos visibles

Se corrigieron las flechas de función en los mapas JSX de Productos, Lotes, Movimientos, Reportes y Usuarios. Estas expresiones habían quedado escritas sin el operador `=>`, lo que generaba referencias a variables no definidas y una página blanca.

Verificación realizada con Chromium: Dashboard, Productos, Lotes, Movimientos, Alertas, Reportes y Usuarios fueron visibles y no mostraron errores `PAGEERROR`.

## Solución de caché visual

Si una tabla continúa mostrando datos antiguos, recargar con `Ctrl+F5` o reiniciar el servidor Vite. Las tablas de Productos, Lotes, Usuarios y Alertas muestran estados explícitos de carga, datos vacíos y errores.

## Conectividad frontend-backend

En desarrollo, las peticiones frontend usan la ruta relativa `/api`. Vite las redirige al backend en `http://localhost:3000` mediante el proxy configurado en `frontend/vite.config.js`. Esto evita depender de CORS o de una URL absoluta almacenada en caché. El HTML también incluye encabezados y metadatos para evitar caché obsoleta.

## Depuración verificable de Productos, Lotes y Alertas

Error reproducido durante el reinicio: Vite iniciaba antes que Express y el proxy devolvía 502 / ECONNREFUSED para `/api/products`. Los datos eran válidos en PostgreSQL y las solicitudes posteriores podían responder 200, pero la interfaz mostraba temporalmente el estado vacío o el mensaje de error.

Corrección aplicada:

- Productos inicia la carga inmediatamente y no muestra inicialmente "sin resultados".
- Axios reintenta automáticamente solicitudes GET ante 502, 503, 504 o ausencia de conexión.
- Productos, Lotes y Alertas conservan indicadores de carga y mensajes de error visibles.

Verificación tras reiniciar ambos servidores:

- Productos: 13 filas visibles y creación temporal realizada.
- Lotes: 4 filas visibles con relación al producto.
- Alertas: 16 filas visibles y 1 vencido, 3 próximos a vencer y 11 productos con stock bajo.
- Recarga del navegador: datos conservados.
- PostgreSQL: 13 productos, 4 lotes, 5 usuarios y 4 movimientos.

## Publicación

- Frontend: Vercel, con `VITE_API_URL` apuntando al backend público.
- Backend: Render o Railway, con `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGIN` y `PORT`.
- GitHub: inicializar, confirmar y subir el proyecto sin archivos `.env`.
