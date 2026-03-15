import type { NextApiRequest, NextApiResponse } from 'next'
import { google } from 'googleapis'
import { Readable } from 'stream'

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
    const { base64, filename } = req.body

    if (!base64 || !filename) {
      return res.status(400).json({ error: 'Faltan datos' })
    }

    const auth = new google.auth.GoogleAuth({
      credentials: {
        client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
        private_key: process.env.GOOGLE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      },
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    })

    const drive = google.drive({ version: 'v3', auth })

    const buffer = Buffer.from(base64.split(',')[1], 'base64')
    const stream = Readable.from(buffer)

    const fileMetadata = {
      name: filename,
      parents: process.env.GOOGLE_DRIVE_FOLDER_ID
        ? [process.env.GOOGLE_DRIVE_FOLDER_ID]
        : undefined,
    }

    const media = {
      mimeType: 'image/jpeg',
      body: stream,
    }

    const file = await drive.files.create({
      requestBody: fileMetadata,
      media,
      fields: 'id, webViewLink',
    })

    // Make it publicly readable
    await drive.permissions.create({
      fileId: file.data.id!,
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    })

    return res.status(200).json({
      url: file.data.webViewLink,
      id: file.data.id,
    })
  } catch (err) {
    console.error('Error al subir foto:', err)
    return res.status(500).json({ error: 'Error al subir la foto' })
  }
}
