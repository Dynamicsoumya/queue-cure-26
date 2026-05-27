import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'
import { useQueue } from '../hooks/useQueue'
import api from '../api'
import PatientRow from '../components/PatientRow'
import styles from './ReceptionistPage.module.css'

export default function ReceptionistPage() {
  const { queueState, connected, loading } = useQueue()
  const [name, setName] = useState('')
  const [phone, setPhone] = useState('')
  const [adding, setAdding] = useState(false)
  const [callingNext, setCallingNext] = useState(false)
  const [avgInput, setAvgInput] = useState('')
  const nameRef = useRef()

  // ADD PATIENT — must work in under 10 seconds (20% score)
  const handleAddPatient = async (e) => {
    e?.preventDefault()
    if (!name.trim()) {
      toast.error('Enter patient name')
      nameRef.current?.focus()
      return
    }
    setAdding(true)
    try {
      const res = await api.post('/patients', { name: name.trim(), phone: phone.trim() })
      toast.success(`✅ Token #${res.data.data.token} assigned to ${res.data.data.name}`)
      setName('')
      setPhone('')
      nameRef.current?.focus()
    } catch (err) {
      toast.error(err.message)
    } finally {
      setAdding(false)
    }
  }

  // CALL NEXT — triggers Socket.IO broadcast (40% score)
  const handleCallNext = async () => {
    if (queueState?.isPaused) {
      toast.error('Queue is paused. Resume first.')
      return
    }
    setCallingNext(true)
    try {
      const res = await api.patch('/queue/call-next')
      if (res.data.message === 'Queue is now empty') {
        toast('Queue is now empty', { icon: '🏁' })
      } else {
        const p = res.data.data?.calledPatient
        toast.success(`📢 Calling Token #${p?.token} — ${p?.name}`)
      }
    } catch (err) {
      toast.error(err.message)
    } finally {
      setCallingNext(false)
    }
  }

  const handleSkip = async () => {
    try {
      await api.patch('/queue/skip')
      toast('Token skipped (no-show)', { icon: '⏭️' })
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleTogglePause = async () => {
    try {
      await api.patch('/queue/toggle-pause')
      toast(queueState?.isPaused ? '▶️ Queue resumed' : '⏸️ Queue paused')
    } catch (err) {
      toast.error(err.message)
    }
  }

  const handleSetAvgTime = async (e) => {
    e.preventDefault()
    const mins = parseFloat(avgInput)
    if (!mins || mins < 1) { toast.error('Enter valid minutes'); return }
    try {
      await api.patch('/queue/avg-time', { minutes: mins })
      toast.success(`Avg time set to ${mins} min`)
      setAvgInput('')
    } catch (err) {
      toast.error(err.message)
    }
  }

  // Enter key to submit add form
  const handleKeyDown = (e) => {
    if (e.key === 'Enter') handleAddPatient()
  }

  if (loading) return <div className={styles.loading}>Loading queue...</div>

  const waiting = queueState?.waitingList || []
  const isQueueEmpty = waiting.length === 0 && !queueState?.servingPatient

  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.header}>
        <div className={styles.headerLeft}>
          <h1 className={styles.logo}>Queue Cure '26</h1>
          <span className={`${styles.badge} ${connected ? styles.live : styles.offline}`}>
            {connected ? '● LIVE' : '○ Offline'}
          </span>
        </div>
        <div className={styles.headerRight}>
          <Link to="/display" className={styles.linkBtn} target="_blank">
            Patient Screen ↗
          </Link>
        </div>
      </header>

      <div className={styles.layout}>
        {/* LEFT COLUMN — Controls */}
        <aside className={styles.sidebar}>

          {/* ADD PATIENT FORM */}
          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Add Patient</h2>
            <p className={styles.sectionHint}>Next token: <strong>#{queueState?.waitingList?.length > 0
              ? Math.max(...(queueState?.waitingList?.map(p => p.token) || [0])) + 1
              : (queueState?.currentlyServing || 0) + 1}</strong></p>

            <div className={styles.formGroup}>
              <label className={styles.label}>Patient Name *</label>
              <input
                ref={nameRef}
                className={styles.input}
                type="text"
                placeholder="e.g. Ramesh Kumar"
                value={name}
                onChange={e => setName(e.target.value)}
                onKeyDown={handleKeyDown}
                autoFocus
                autoComplete="off"
              />
            </div>

            <div className={styles.formGroup}>
              <label className={styles.label}>Phone (optional)</label>
              <input
                className={styles.input}
                type="tel"
                placeholder="e.g. 9876543210"
                value={phone}
                onChange={e => setPhone(e.target.value)}
                onKeyDown={handleKeyDown}
              />
            </div>

            <button
              className={styles.addBtn}
              onClick={handleAddPatient}
              disabled={adding || !name.trim()}
            >
              {adding ? 'Adding...' : '+ Add Patient'}
            </button>
          </section>

          {/* QUEUE CONTROLS */}
          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Queue Controls</h2>

            <button
              className={styles.callNextBtn}
              onClick={handleCallNext}
              disabled={callingNext || isQueueEmpty || queueState?.isPaused}
            >
              {callingNext ? 'Calling...' : '📢 Call Next'}
            </button>

            <div className={styles.secondaryActions}>
              <button
                className={styles.skipBtn}
                onClick={handleSkip}
                disabled={!queueState?.servingPatient}
                title="Mark current patient as no-show and call next"
              >
                ⏭ Skip (No-show)
              </button>

              <button
                className={`${styles.pauseBtn} ${queueState?.isPaused ? styles.pauseActive : ''}`}
                onClick={handleTogglePause}
              >
                {queueState?.isPaused ? '▶ Resume' : '⏸ Pause'}
              </button>
            </div>
          </section>

          {/* AVG TIME SETTING */}
          <section className={styles.card}>
            <h2 className={styles.sectionTitle}>Avg Consult Time</h2>
            <p className={styles.sectionHint}>
              Current: <strong>{queueState?.avgConsultTime} min</strong>
              <span className={styles.autoTag}>auto-calibrating</span>
            </p>
            <div className={styles.inlineForm}>
              <input
                className={styles.input}
                type="number"
                placeholder="e.g. 7"
                min="1"
                max="120"
                value={avgInput}
                onChange={e => setAvgInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleSetAvgTime(e)}
              />
              <button className={styles.setBtn} onClick={handleSetAvgTime}>Set</button>
            </div>
          </section>

          {/* STATS */}
          <section className={styles.statsRow}>
            <div className={styles.stat}>
              <div className={styles.statNum}>{waiting.length}</div>
              <div className={styles.statLabel}>Waiting</div>
            </div>
            <div className={styles.stat}>
              <div className={styles.statNum}>{queueState?.currentlyServing || '—'}</div>
              <div className={styles.statLabel}>Serving</div>
            </div>
            <div className={styles.stat}>
              <div className={styles.statNum}>{queueState?.totalServedToday || 0}</div>
              <div className={styles.statLabel}>Done Today</div>
            </div>
          </section>
        </aside>

        {/* RIGHT COLUMN — Queue List */}
        <main className={styles.main}>
          {/* Currently Serving Banner */}
          {queueState?.servingPatient && (
            <div className={styles.servingBanner}>
              <div className={styles.servingLabel}>Now Serving</div>
              <div className={styles.servingToken}>Token #{queueState.servingPatient.token}</div>
              <div className={styles.servingName}>{queueState.servingPatient.name}</div>
            </div>
          )}

          {/* Paused Banner */}
          {queueState?.isPaused && (
            <div className={styles.pausedBanner}>
              ⏸ Queue is paused — patients are waiting
            </div>
          )}

          {/* Waiting List */}
          <div className={styles.listHeader}>
            <h2>Waiting Queue</h2>
            <span className={styles.count}>{waiting.length} patients</span>
          </div>

          {waiting.length === 0 ? (
            <div className={styles.emptyState}>
              <div className={styles.emptyIcon}>🏥</div>
              <p>No patients waiting</p>
              <span>Add a patient using the form on the left</span>
            </div>
          ) : (
            <div className={styles.patientList}>
              {waiting.map((patient, index) => (
                <PatientRow
                  key={patient._id}
                  patient={patient}
                  position={index + 1}
                  avgConsultTime={queueState?.avgConsultTime}
                />
              ))}
            </div>
          )}
        </main>
      </div>
    </div>
  )
}
