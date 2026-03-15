import type { NextApiRequest, NextApiResponse } from 'next'
import { appendToSheet, ensureHeaders } from '../../lib/sheets'

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '10mb',
    },
  },
}

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' })
  }

  try {
    const {
      chofer,
      vehiculo,
      motivo,
      odometroInicial,
      horarioInicio,
      gpsInicioLat,
      gpsInicioLng,
      odometroFinal,
      horarioFin,
      gpsFinLat,
      gpsFinLng,
      observaciones,
      fotoOdometroUrl,
    } = req.body

    const kmRecorridos = odometroFinal && odometroInicial
      ? (parseFloat(odometroFinal) - parseFloat(odometroInicial)).toFixed(1)
      : ''

    await ensureHeaders()

    await appendToSheet([
      chofer || '',
      vehiculo || '',
      motivo || '',
      odometroInicial || '',
      horarioInicio || '',
      gpsInicioLat || '',
      gpsInicioLng || '',
      odometroFinal || '',
      horarioFin || '',
      gpsFinLat || '',
      gpsFinLng || '',
      kmRecorridos,
      observaciones || '',
      fotoOdometroUrl || '',
    ])

    return res.status(200).json({ ok: true, kmRecorridos })
  } catch (err: unknown) {
    console.error('Error al guardar en Sheets:', err)
    return res.status(500).json({ error: 'Error al guardar los datos' })
  }
}
