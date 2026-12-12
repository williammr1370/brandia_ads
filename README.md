# PROYECTO MARTE

PROYECTO MARTE es la v0.1 de monitoreo publicitario radial de Brandia. Permite ingresar con tres cuentas administradoras, importar un reporte XLSX y explorar las emisiones en un panel web.

## Incluye

- Acceso básico con tres cuentas administradoras y una cuenta de consulta.
- Importación de archivos `.xlsx` con detección de encabezados en las primeras 25 filas.
- Persistencia de importaciones y spots en PostgreSQL (Neon).
- Resumen de spots, marcas, emisoras y tiempo al aire; gráfico diario, ranking de marcas, filtros y tabla paginada.
- Historial de hasta 30 importaciones recientes y prevención de archivos duplicados.

El importador reconoce los campos `date`, `time`, `duration`, `channel`, `brand` y `product`. Conserva los demás campos del reporte cuando están presentes. Límite por archivo: 15 MB y 50,000 filas.

## Desarrollo local

Requisitos: Node.js 20.9 o superior y una base PostgreSQL compatible.

1. Instala dependencias: `npm install`.
2. Copia `.env.example` a `.env` y configura `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET` y `VIEWER_EMAIL`.
3. Genera un hash por contraseña con `npm run db:seed-admin` y guárdalos en `ADMIN_1_PASSWORD_HASH`, `ADMIN_2_PASSWORD_HASH`, `ADMIN_3_PASSWORD_HASH` y `VIEWER_PASSWORD_HASH`.
4. Crea el esquema en la base: `npm run db:push`.
5. Inicia la app: `npm run dev` y abre `http://localhost:3000`.

`DATABASE_URL` debe usar la URL agrupada (pooled) de Neon para la app. `DIRECT_URL` debe usar la conexión directa para `prisma db push`.

## Despliegue en Vercel + Neon

1. Crea una base PostgreSQL en Neon y copia sus URL pooled y direct.
2. En Vercel, importa el repositorio `williammr1370/brandia_ads` como una app Next.js.
3. Configura `DATABASE_URL`, `DIRECT_URL`, `SESSION_SECRET`, `ADMIN_1_PASSWORD_HASH`, `ADMIN_2_PASSWORD_HASH`, `ADMIN_3_PASSWORD_HASH`, `VIEWER_EMAIL` y `VIEWER_PASSWORD_HASH` en las variables de entorno de producción y preview según corresponda. Las cuentas administradoras son `williammr70@gmail.com`, `renato@brandiagroup.com` y `marissa@brandiagroup.com`.
4. Ejecuta una vez `npx prisma db push` con las credenciales de producción, por ejemplo desde un entorno local con `.env` apuntando a Neon.
5. Despliega en Vercel. El comando de build ejecuta `prisma generate` antes de compilar Next.js.

Genera un secreto con `node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"`. Nunca subas `.env` ni compartas el hash de contraseña fuera de la configuración privada del servicio.

## Rutas principales

- `/login`: acceso.
- `/`: panel de monitoreo.
- `POST /api/import`: importar XLSX (solo administrador).
- `GET /api/spots`: leer datos publicados y campos visibles del panel (administrador o consulta).
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`: sesión.

## Esquema del XLSX

El importador busca una fila que contenga las columnas `date`, `time`, `duration`, `channel`, `brand` y `product`; ignora filas sin fecha y guarda la importación como un lote separado. El archivo original no se conserva después de procesarlo. El administrador puede importar; la cuenta de consulta solo accede a los campos publicados para el panel y no puede cargar ni descargar XLSX.
