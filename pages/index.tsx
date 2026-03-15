import { useState, useRef, useEffect } from 'react'
import Head from 'next/head'

const CHOFERES = [
  'Carlos Rodríguez',
  'Miguel López',
  'Diego Fernández',
  'Alejandro García',
  'Pablo Martínez',
  'Roberto Sánchez',
  'Gustavo Pérez',
  'Hernán Torres',
]

const VEHICULOS = [
  'Toyota Hilux – AB 123 CD',
  'Ford Ranger – EF 456 GH',
  'VW Amarok – IJ 789 KL',
  'Renault Kangoo – MN 012 OP',
  'Peugeot Partner – QR 345 ST',
]

const MOTIVOS = [
  'Entrega de mercadería',
  'Visita a cliente',
  'Mantenimiento',
  'Transporte de personal',
  'Comisión bancaria',
  'Otro',
]

type Step = 'inicio' | 'viaje_activo' | 'fin' | 'guardado'

interface Coords {
  lat: number
  lng: number
}

function formatDateTime(date: Date) {
  return date.toLocaleString('es-AR', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', second: '2-digit',
  })
}

export default function Home() {
  const [step, setStep] = useState<Step>('inicio')
  const [chofer, setChofer] = useState('')
  const [vehiculo, setVehiculo] = useState('')
  const [motivo, setMotivo] = useState('')
  const [odometroInicial, setOdometroInicial] = useState('')
  const [odometroFinal, setOdometroFinal] = useState('')
  const [horarioInicio, setHorarioInicio] = useState('')
  const [horarioFin, setHorarioFin] = useState('')
  const [gpsInicio, setGpsInicio] = useState<Coords | null>(null)
  const [gpsFin, setGpsFin] = useState<Coords | null>(null)
  const [observaciones, setObservaciones] = useState('')
  const [fotoBase64, setFotoBase64] = useState<string | null>(null)
  const [fotoUrl, setFotoUrl] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [kmResult, setKmResult] = useState('')
  const [gpsLoading, setGpsLoading] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)

  const getGPS = (): Promise<Coords> => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('GPS no disponible en este dispositivo'))
        return
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => reject(new Error('No se pudo obtener la ubicación. Verificá los permisos.')),
        { enableHighAccuracy: true, timeout: 10000 }
      )
    })
  }

  const handleIniciarViaje = async () => {
    if (!chofer || !vehiculo || !motivo || !odometroInicial) {
      setError('Completá todos los campos obligatorios.')
      return
    }
    setError('')
    setGpsLoading(true)
    try {
      const coords = await getGPS()
      setGpsInicio(coords)
      setHorarioInicio(formatDateTime(new Date()))
      setStep('viaje_activo')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al obtener GPS')
    } finally {
      setGpsLoading(false)
    }
  }

  const handleFinalizarViaje = async () => {
    if (!odometroFinal) {
      setError('Ingresá el odómetro final.')
      return
    }
    if (parseFloat(odometroFinal) <= parseFloat(odometroInicial)) {
      setError('El odómetro final debe ser mayor al inicial.')
      return
    }
    setError('')
    setGpsLoading(true)
    try {
      const coords = await getGPS()
      setGpsFin(coords)
      setHorarioFin(formatDateTime(new Date()))
      setStep('fin')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al obtener GPS')
    } finally {
      setGpsLoading(false)
    }
  }

  const handleFoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => setFotoBase64(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleGuardar = async () => {
    setLoading(true)
    setError('')
    try {
      let uploadedFotoUrl = ''

      if (fotoBase64) {
        const fotoRes = await fetch('/api/foto', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            base64: fotoBase64,
            filename: `odometro_${chofer.replace(/ /g, '_')}_${Date.now()}.jpg`,
          }),
        })
        if (fotoRes.ok) {
          const fotoData = await fotoRes.json()
          uploadedFotoUrl = fotoData.url || ''
          setFotoUrl(uploadedFotoUrl)
        }
      }

      const res = await fetch('/api/guardar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chofer,
          vehiculo,
          motivo,
          odometroInicial,
          horarioInicio,
          gpsInicioLat: gpsInicio?.lat.toFixed(6),
          gpsInicioLng: gpsInicio?.lng.toFixed(6),
          odometroFinal,
          horarioFin,
          gpsFinLat: gpsFin?.lat.toFixed(6),
          gpsFinLng: gpsFin?.lng.toFixed(6),
          observaciones,
          fotoOdometroUrl: uploadedFotoUrl,
        }),
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Error desconocido')
      setKmResult(data.kmRecorridos)
      setStep('guardado')
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Error al guardar')
    } finally {
      setLoading(false)
    }
  }

  const handleNuevoViaje = () => {
    setStep('inicio')
    setChofer('')
    setVehiculo('')
    setMotivo('')
    setOdometroInicial('')
    setOdometroFinal('')
    setHorarioInicio('')
    setHorarioFin('')
    setGpsInicio(null)
    setGpsFin(null)
    setObservaciones('')
    setFotoBase64(null)
    setFotoUrl('')
    setError('')
    setKmResult('')
  }

  return (
    <>
      <Head>
        <title>Control de Viajes</title>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <meta name="theme-color" content="#0f1117" />
      </Head>

      <div style={styles.container}>
        {/* Header */}
        <header style={styles.header}>
          <div style={styles.headerInner}>
            <div style={styles.logoMark}>▶</div>
            <div>
              <h1 style={styles.headerTitle}>CONTROL DE VIAJES</h1>
              <p style={styles.headerSub}>Registro de recorridos</p>
            </div>
          </div>
          {step !== 'inicio' && step !== 'guardado' && (
            <div style={styles.statusBadge}>
              <span style={step === 'viaje_activo' ? styles.dotActive : styles.dotPause} />
              {step === 'viaje_activo' ? 'EN RUTA' : 'FINALIZANDO'}
            </div>
          )}
        </header>

        <main style={styles.main}>
          {/* STEP: INICIO */}
          {step === 'inicio' && (
            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.stepNum}>01</span>
                <h2 style={styles.cardTitle}>DATOS DEL VIAJE</h2>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>CHOFER <span style={styles.req}>*</span></label>
                <select style={styles.select} value={chofer} onChange={e => setChofer(e.target.value)}>
                  <option value="">— Seleccioná un chofer —</option>
                  {CHOFERES.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>VEHÍCULO / PATENTE <span style={styles.req}>*</span></label>
                <select style={styles.select} value={vehiculo} onChange={e => setVehiculo(e.target.value)}>
                  <option value="">— Seleccioná un vehículo —</option>
                  {VEHICULOS.map(v => <option key={v} value={v}>{v}</option>)}
                </select>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>MOTIVO DEL VIAJE <span style={styles.req}>*</span></label>
                <select style={styles.select} value={motivo} onChange={e => setMotivo(e.target.value)}>
                  <option value="">— Seleccioná el motivo —</option>
                  {MOTIVOS.map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>ODÓMETRO INICIAL (km) <span style={styles.req}>*</span></label>
                <input
                  style={styles.input}
                  type="number"
                  placeholder="Ej: 58420"
                  value={odometroInicial}
                  onChange={e => setOdometroInicial(e.target.value)}
                  min="0"
                />
              </div>

              {error && <p style={styles.errorMsg}>{error}</p>}

              <button
                style={gpsLoading ? { ...styles.btnPrimary, ...styles.btnDisabled } : styles.btnPrimary}
                onClick={handleIniciarViaje}
                disabled={gpsLoading}
              >
                {gpsLoading ? '📍 OBTENIENDO GPS...' : '▶ INICIAR VIAJE'}
              </button>
            </div>
          )}

          {/* STEP: VIAJE ACTIVO */}
          {step === 'viaje_activo' && (
            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.stepNum}>02</span>
                <h2 style={styles.cardTitle}>VIAJE EN CURSO</h2>
              </div>

              <div style={styles.infoGrid}>
                <div style={styles.infoItem}>
                  <span style={styles.infoLabel}>CHOFER</span>
                  <span style={styles.infoValue}>{chofer}</span>
                </div>
                <div style={styles.infoItem}>
                  <span style={styles.infoLabel}>VEHÍCULO</span>
                  <span style={styles.infoValue}>{vehiculo}</span>
                </div>
                <div style={styles.infoItem}>
                  <span style={styles.infoLabel}>MOTIVO</span>
                  <span style={styles.infoValue}>{motivo}</span>
                </div>
                <div style={styles.infoItem}>
                  <span style={styles.infoLabel}>INICIO</span>
                  <span style={styles.infoValue}>{horarioInicio}</span>
                </div>
                <div style={styles.infoItem}>
                  <span style={styles.infoLabel}>ODÓ. INICIAL</span>
                  <span style={{ ...styles.infoValue, color: 'var(--accent)' }}>{odometroInicial} km</span>
                </div>
                {gpsInicio && (
                  <div style={styles.infoItem}>
                    <span style={styles.infoLabel}>GPS INICIO</span>
                    <span style={styles.infoValue}>{gpsInicio.lat.toFixed(4)}, {gpsInicio.lng.toFixed(4)}</span>
                  </div>
                )}
              </div>

              <div style={styles.divider} />

              <div style={styles.fieldGroup}>
                <label style={styles.label}>ODÓMETRO FINAL (km) <span style={styles.req}>*</span></label>
                <input
                  style={styles.input}
                  type="number"
                  placeholder="Ej: 58650"
                  value={odometroFinal}
                  onChange={e => setOdometroFinal(e.target.value)}
                  min={odometroInicial}
                />
              </div>

              {error && <p style={styles.errorMsg}>{error}</p>}

              <button
                style={gpsLoading ? { ...styles.btnPrimary, ...styles.btnDisabled } : styles.btnPrimary}
                onClick={handleFinalizarViaje}
                disabled={gpsLoading}
              >
                {gpsLoading ? '📍 OBTENIENDO GPS...' : '■ FINALIZAR VIAJE'}
              </button>
            </div>
          )}

          {/* STEP: FIN - CONFIRMACION */}
          {step === 'fin' && (
            <div style={styles.card}>
              <div style={styles.cardHeader}>
                <span style={styles.stepNum}>03</span>
                <h2 style={styles.cardTitle}>CONFIRMAR Y GUARDAR</h2>
              </div>

              <div style={styles.summaryBox}>
                <div style={styles.summaryRow}>
                  <span style={styles.summaryLabel}>Chofer</span>
                  <span style={styles.summaryVal}>{chofer}</span>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.summaryLabel}>Vehículo</span>
                  <span style={styles.summaryVal}>{vehiculo}</span>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.summaryLabel}>Motivo</span>
                  <span style={styles.summaryVal}>{motivo}</span>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.summaryLabel}>Inicio</span>
                  <span style={styles.summaryVal}>{horarioInicio}</span>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.summaryLabel}>Fin</span>
                  <span style={styles.summaryVal}>{horarioFin}</span>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.summaryLabel}>Odóm. inicial</span>
                  <span style={styles.summaryVal}>{odometroInicial} km</span>
                </div>
                <div style={styles.summaryRow}>
                  <span style={styles.summaryLabel}>Odóm. final</span>
                  <span style={styles.summaryVal}>{odometroFinal} km</span>
                </div>
                <div style={{ ...styles.summaryRow, borderTop: '1px solid var(--border)', paddingTop: 12, marginTop: 4 }}>
                  <span style={{ ...styles.summaryLabel, color: 'var(--accent)' }}>KM RECORRIDOS</span>
                  <span style={{ ...styles.summaryVal, color: 'var(--accent)', fontSize: 22, fontFamily: 'var(--font-display)', fontWeight: 700 }}>
                    {(parseFloat(odometroFinal) - parseFloat(odometroInicial)).toFixed(1)} km
                  </span>
                </div>
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>OBSERVACIONES</label>
                <textarea
                  style={{ ...styles.input, minHeight: 80, resize: 'vertical' }}
                  placeholder="Incidentes, notas del viaje..."
                  value={observaciones}
                  onChange={e => setObservaciones(e.target.value)}
                />
              </div>

              <div style={styles.fieldGroup}>
                <label style={styles.label}>FOTO DEL ODÓMETRO (opcional)</label>
                <div style={styles.fotoArea} onClick={() => fileRef.current?.click()}>
                  {fotoBase64
                    ? <img src={fotoBase64} alt="Foto odómetro" style={styles.fotoPreview} />
                    : <span style={styles.fotoPlaceholder}>📷 Tocá para sacar o adjuntar foto</span>
                  }
                </div>
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  style={{ display: 'none' }}
                  onChange={handleFoto}
                />
              </div>

              {error && <p style={styles.errorMsg}>{error}</p>}

              <button
                style={loading ? { ...styles.btnPrimary, ...styles.btnDisabled } : styles.btnPrimary}
                onClick={handleGuardar}
                disabled={loading}
              >
                {loading ? '⏳ GUARDANDO...' : '✓ GUARDAR EN SHEETS'}
              </button>
            </div>
          )}

          {/* STEP: GUARDADO OK */}
          {step === 'guardado' && (
            <div style={{ ...styles.card, textAlign: 'center' }}>
              <div style={styles.successIcon}>✓</div>
              <h2 style={styles.successTitle}>VIAJE REGISTRADO</h2>
              <p style={styles.successSub}>Los datos fueron guardados en Google Sheets correctamente.</p>

              <div style={styles.kmBig}>
                <span style={styles.kmLabel}>KILÓMETROS RECORRIDOS</span>
                <span style={styles.kmValue}>{kmResult} km</span>
              </div>

              <button style={styles.btnPrimary} onClick={handleNuevoViaje}>
                ▶ NUEVO VIAJE
              </button>
            </div>
          )}
        </main>
      </div>
    </>
  )
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    background: 'var(--bg)',
    display: 'flex',
    flexDirection: 'column',
  },
  header: {
    background: 'var(--surface)',
    borderBottom: '2px solid var(--accent)',
    padding: '16px 20px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerInner: {
    display: 'flex',
    alignItems: 'center',
    gap: 14,
  },
  logoMark: {
    width: 40,
    height: 40,
    background: 'var(--accent)',
    color: '#000',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 18,
    fontWeight: 800,
  },
  headerTitle: {
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: 22,
    letterSpacing: 2,
    color: 'var(--text)',
    lineHeight: 1.1,
  },
  headerSub: {
    fontSize: 11,
    color: 'var(--text2)',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  statusBadge: {
    display: 'flex',
    alignItems: 'center',
    gap: 6,
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 13,
    letterSpacing: 1,
    color: 'var(--text2)',
  },
  dotActive: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: 'var(--success)',
    boxShadow: '0 0 8px var(--success)',
    animation: 'pulse 1.5s infinite',
    display: 'inline-block',
  },
  dotPause: {
    width: 8,
    height: 8,
    borderRadius: '50%',
    background: 'var(--accent)',
    display: 'inline-block',
  },
  main: {
    flex: 1,
    padding: '24px 16px',
    maxWidth: 500,
    width: '100%',
    margin: '0 auto',
  },
  card: {
    background: 'var(--surface)',
    border: '1px solid var(--border)',
    padding: 24,
    display: 'flex',
    flexDirection: 'column',
    gap: 20,
  },
  cardHeader: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
    borderBottom: '1px solid var(--border)',
    paddingBottom: 16,
  },
  stepNum: {
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: 32,
    color: 'var(--accent)',
    lineHeight: 1,
  },
  cardTitle: {
    fontFamily: 'var(--font-display)',
    fontWeight: 700,
    fontSize: 20,
    letterSpacing: 2,
    color: 'var(--text)',
  },
  fieldGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: 8,
  },
  label: {
    fontFamily: 'var(--font-display)',
    fontWeight: 600,
    fontSize: 12,
    letterSpacing: 1.5,
    color: 'var(--text2)',
  },
  req: {
    color: 'var(--accent2)',
  },
  input: {
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    color: 'var(--text)',
    padding: '12px 14px',
    fontSize: 16,
    outline: 'none',
    width: '100%',
    fontFamily: 'var(--font-body)',
    transition: 'border-color 0.15s',
  },
  select: {
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    color: 'var(--text)',
    padding: '12px 14px',
    fontSize: 16,
    outline: 'none',
    width: '100%',
    fontFamily: 'var(--font-body)',
    appearance: 'none',
    cursor: 'pointer',
  },
  btnPrimary: {
    background: 'var(--accent)',
    color: '#000',
    border: 'none',
    padding: '16px 24px',
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: 18,
    letterSpacing: 2,
    cursor: 'pointer',
    width: '100%',
    marginTop: 4,
    transition: 'opacity 0.15s',
  },
  btnDisabled: {
    opacity: 0.5,
    cursor: 'not-allowed',
  },
  errorMsg: {
    background: 'rgba(232, 57, 45, 0.12)',
    border: '1px solid var(--accent2)',
    color: 'var(--accent2)',
    padding: '10px 14px',
    fontSize: 14,
    fontFamily: 'var(--font-body)',
  },
  infoGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: 12,
  },
  infoItem: {
    display: 'flex',
    flexDirection: 'column',
    gap: 4,
    background: 'var(--surface2)',
    padding: '10px 12px',
    border: '1px solid var(--border)',
  },
  infoLabel: {
    fontFamily: 'var(--font-display)',
    fontSize: 10,
    letterSpacing: 1.5,
    color: 'var(--text3)',
    fontWeight: 600,
  },
  infoValue: {
    fontFamily: 'var(--font-body)',
    fontSize: 14,
    fontWeight: 500,
    color: 'var(--text)',
  },
  divider: {
    borderBottom: '1px solid var(--border)',
  },
  summaryBox: {
    background: 'var(--surface2)',
    border: '1px solid var(--border)',
    padding: '16px',
    display: 'flex',
    flexDirection: 'column',
    gap: 10,
  },
  summaryRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    fontFamily: 'var(--font-display)',
    fontSize: 12,
    letterSpacing: 1,
    color: 'var(--text2)',
    fontWeight: 600,
  },
  summaryVal: {
    fontFamily: 'var(--font-body)',
    fontSize: 14,
    color: 'var(--text)',
    fontWeight: 500,
    textAlign: 'right',
    maxWidth: '60%',
  },
  fotoArea: {
    background: 'var(--surface2)',
    border: '2px dashed var(--border)',
    minHeight: 100,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer',
    overflow: 'hidden',
    transition: 'border-color 0.15s',
  },
  fotoPlaceholder: {
    color: 'var(--text3)',
    fontSize: 14,
    fontFamily: 'var(--font-body)',
  },
  fotoPreview: {
    width: '100%',
    maxHeight: 200,
    objectFit: 'cover',
  },
  successIcon: {
    width: 72,
    height: 72,
    background: 'var(--success)',
    color: '#000',
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: 36,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    margin: '0 auto',
  },
  successTitle: {
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: 28,
    letterSpacing: 3,
    color: 'var(--text)',
  },
  successSub: {
    color: 'var(--text2)',
    fontSize: 14,
    lineHeight: 1.6,
  },
  kmBig: {
    background: 'var(--surface2)',
    border: '1px solid var(--accent)',
    padding: '20px',
    display: 'flex',
    flexDirection: 'column',
    gap: 6,
    alignItems: 'center',
  },
  kmLabel: {
    fontFamily: 'var(--font-display)',
    fontSize: 12,
    letterSpacing: 2,
    color: 'var(--text2)',
    fontWeight: 600,
  },
  kmValue: {
    fontFamily: 'var(--font-display)',
    fontWeight: 800,
    fontSize: 48,
    color: 'var(--accent)',
    lineHeight: 1,
  },
}
