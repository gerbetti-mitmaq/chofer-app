import { google } from 'googleapis'

export async function appendToSheet(rowData: string[]) {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })

  const sheets = google.sheets({ version: 'v4', auth })

  await sheets.spreadsheets.values.append({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Registros!A:N',
    valueInputOption: 'USER_ENTERED',
    requestBody: {
      values: [rowData],
    },
  })
}

export async function ensureHeaders() {
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/spreadsheets'],
  })

  const sheets = google.sheets({ version: 'v4', auth })

  const res = await sheets.spreadsheets.values.get({
    spreadsheetId: process.env.GOOGLE_SHEET_ID,
    range: 'Registros!A1:N1',
  })

  const rows = res.data.values
  if (!rows || rows.length === 0) {
    await sheets.spreadsheets.values.update({
      spreadsheetId: process.env.GOOGLE_SHEET_ID,
      range: 'Registros!A1',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[
          'Chofer',
          'Vehículo / Patente',
          'Motivo del Viaje',
          'Odómetro Inicial (km)',
          'Horario Inicio',
          'GPS Inicio (Lat)',
          'GPS Inicio (Lng)',
          'Odómetro Final (km)',
          'Horario Fin',
          'GPS Fin (Lat)',
          'GPS Fin (Lng)',
          'Kilómetros Recorridos',
          'Observaciones',
          'Foto Odómetro (URL)',
        ]],
      },
    })
  }
}
