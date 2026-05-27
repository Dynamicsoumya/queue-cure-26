import styles from './PatientRow.module.css'

export default function PatientRow({ patient, position, avgConsultTime }) {
  const waitMins = position * avgConsultTime

  return (
    <div className={styles.row}>
      <div className={styles.token}>#{patient.token}</div>

      <div className={styles.info}>
        <div className={styles.name}>{patient.name}</div>
        {patient.phone && <div className={styles.phone}>{patient.phone}</div>}
      </div>

      <div className={styles.right}>
        <div className={styles.wait}>~{waitMins} min</div>
        <div className={styles.position}>Position {position}</div>
      </div>
    </div>
  )
}
