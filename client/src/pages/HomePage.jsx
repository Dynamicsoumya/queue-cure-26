import { Link } from 'react-router-dom'
import styles from './HomePage.module.css'

export default function HomePage() {
  return (
    <div className={styles.page}>
      <div className={styles.hero}>
        <div className={styles.badge}>Queue Cure '26</div>
        <h1 className={styles.title}>
          Live Clinic<br />Queue Manager
        </h1>
        <p className={styles.subtitle}>
          Replace paper tokens with real-time digital waiting.<br />
          No refreshing. No guessing. No shouting.
        </p>

        <div className={styles.cards}>
          <Link to="/receptionist" className={styles.card}>
            <div className={styles.cardIcon}>🖥️</div>
            <div className={styles.cardTitle}>Receptionist</div>
            <div className={styles.cardDesc}>Add patients, call next token, manage the queue</div>
            <div className={styles.cardAction}>Open Dashboard →</div>
          </Link>

          <Link to="/display" className={styles.card}>
            <div className={styles.cardIcon}>📱</div>
            <div className={styles.cardTitle}>Patient Display</div>
            <div className={styles.cardDesc}>See your position, wait time, current token — live</div>
            <div className={styles.cardAction}>View Queue →</div>
          </Link>
        </div>
      </div>
    </div>
  )
}
