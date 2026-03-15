# 🚗 Control de Viajes – App para Choferes

App web para registrar recorridos de vehículos con GPS y guardar los datos en Google Sheets.

---

## Funcionalidades

- Selección de chofer desde lista fija
- Datos del vehículo/patente y motivo del viaje
- Registro de odómetro inicial y final
- Captura automática de GPS (inicio y fin del viaje)
- Registro de horarios automático
- Foto del odómetro (se sube a Google Drive)
- Observaciones/notas del viaje
- Todo guardado en Google Sheets automáticamente

---

## Estructura del proyecto

```
chofer-app/
├── pages/
│   ├── _app.tsx          # App wrapper
│   ├── index.tsx         # Pantalla principal
│   └── api/
│       ├── guardar.ts    # Guarda en Google Sheets
│       └── foto.ts       # Sube foto a Google Drive
├── lib/
│   └── sheets.ts         # Helper de Google Sheets API
├── styles/
│   └── globals.css
├── .env.local.example    # Variables de entorno
└── next.config.js
```

---

## Configuración paso a paso

### 1. Crear proyecto en Google Cloud

1. Ir a https://console.cloud.google.com
2. Crear un nuevo proyecto (ej: "chofer-app")
3. Ir a **APIs y Servicios → Biblioteca**
4. Activar **Google Sheets API**
5. Activar **Google Drive API**

### 2. Crear cuenta de servicio

1. Ir a **APIs y Servicios → Credenciales**
2. Crear credencial → **Cuenta de servicio**
3. Darle un nombre (ej: "chofer-sheets")
4. En la lista de cuentas de servicio, hacer clic → **Claves → Agregar clave → JSON**
5. Guardar el archivo JSON descargado

Del JSON vas a necesitar:
- `client_email` → va a `GOOGLE_SERVICE_ACCOUNT_EMAIL`
- `private_key` → va a `GOOGLE_PRIVATE_KEY`

### 3. Crear el Google Sheet

1. Crear una nueva hoja en https://sheets.google.com
2. Renombrar la primera hoja como: `Registros`
3. **Compartir** la hoja con el `client_email` de la cuenta de servicio (con permisos de Editor)
4. Copiar el ID del Sheet desde la URL:
   `https://docs.google.com/spreadsheets/d/**ID_ACA**/edit`

### 4. Crear carpeta en Google Drive (para fotos)

1. Crear una carpeta en Drive
2. **Compartir** la carpeta con el `client_email` (con permisos de Editor)
3. Copiar el ID de la carpeta desde la URL

### 5. Configurar variables de entorno

Crear el archivo `.env.local` en la raíz del proyecto:

```env
GOOGLE_SERVICE_ACCOUNT_EMAIL=tu-cuenta@proyecto.iam.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nTU_CLAVE\n-----END PRIVATE KEY-----\n"
GOOGLE_SHEET_ID=1AbCdEfGhIjKlMnOpQrStUvWxYz
GOOGLE_DRIVE_FOLDER_ID=1BcDeFgHiJkLmNoPqRsTuVwXyZ
```

> ⚠️ Importante: la `GOOGLE_PRIVATE_KEY` debe tener `\n` en lugar de saltos de línea reales.

### 6. Personalizar la lista de choferes y vehículos

Editar `pages/index.tsx`, buscar estos arrays y modificarlos:

```typescript
const CHOFERES = [
  'Carlos Rodríguez',
  'Miguel López',
  // ... agregá o quitá choferes
]

const VEHICULOS = [
  'Toyota Hilux – AB 123 CD',
  // ... agregá o quitá vehículos
]
```

---

## Instalación local

```bash
npm install
npm run dev
```

Abrir http://localhost:3000

---

## Deploy en Vercel

1. Subir el proyecto a GitHub
2. Ir a https://vercel.com → **New Project** → importar repo
3. En **Environment Variables** agregar las 4 variables del `.env.local`
4. Deploy ✅

> Para acceso desde celulares: Vercel genera una URL pública que podés abrir en cualquier smartphone.

---

## Columnas en Google Sheets

| Columna | Dato |
|---|---|
| A | Chofer |
| B | Vehículo / Patente |
| C | Motivo del Viaje |
| D | Odómetro Inicial (km) |
| E | Horario Inicio |
| F | GPS Inicio Lat |
| G | GPS Inicio Lng |
| H | Odómetro Final (km) |
| I | Horario Fin |
| J | GPS Fin Lat |
| K | GPS Fin Lng |
| L | Kilómetros Recorridos |
| M | Observaciones |
| N | Foto Odómetro (URL) |
