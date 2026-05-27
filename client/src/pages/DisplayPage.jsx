import { useEffect, useState } from "react";
import { useQueue } from "../hooks/useQueue";
import styles from "./DisplayPage.module.css";
import { Link } from "react-router-dom";

function formatTime(mins) {
  if (!mins || mins <= 0) return "—";
  if (mins < 1) return "< 1 min";
  if (mins >= 60) return `${Math.floor(mins / 60)}h ${mins % 60}m`;
  return `${Math.round(mins)} min`;
}

// Animated counter for token number changes
function AnimatedNumber({ value }) {
  const [display, setDisplay] = useState(value);
  const [flash, setFlash] = useState(false);

  useEffect(() => {
    if (value !== display) {
      setFlash(true);
      const t = setTimeout(() => {
        setDisplay(value);
        setFlash(false);
      }, 300);
      return () => clearTimeout(t);
    }
  }, [value]);

  return (
    <span className={`${styles.animNum} ${flash ? styles.flash : ""}`}>
      {display || "—"}
    </span>
  );
}

export default function DisplayPage() {
  const { queueState, connected, loading } = useQueue();
  const [pulse, setPulse] = useState(false);
  const prevServing = useState(0)[0];

  // Pulse animation when token changes
  useEffect(() => {
    if (
      queueState?.currentlyServing &&
      queueState.currentlyServing !== prevServing
    ) {
      setPulse(true);
      const t = setTimeout(() => setPulse(false), 1200);
      return () => clearTimeout(t);
    }
  }, [queueState?.currentlyServing]);

  if (loading) {
    return (
      <div className={styles.loadingScreen}>
        <div className={styles.loadingDot} />
        <p>Connecting to live queue...</p>
      </div>
    );
  }

  const waiting = queueState?.waitingList || [];
  const servingNow = queueState?.currentlyServing;
  const isPaused = queueState?.isPaused;

  return (
    <div className={styles.page}>
      <Link
        to="/"
        style={{
          position: "fixed",
          top: "12px",
          left: "16px",
          color: '#ffffff',
          fontSize: "0.8rem",
          textDecoration: "none",
        background: 'rgba(255,255,255,0.2)',
          padding: "6px 12px",
          borderRadius: "8px",
          border: "1px solid rgba(255,255,255,0.1)",
          zIndex: 100,
        }}
      >
        ← Back
      </Link>

      {/* Connection status */}
      <div
        className={`${styles.connectionBar} ${connected ? styles.connLive : styles.connOff}`}
      ></div>
      {/* Connection status */}
      <div
        className={`${styles.connectionBar} ${connected ? styles.connLive : styles.connOff}`}
      >
        {connected ? "● Live — updates automatically" : "○ Reconnecting..."}
      </div>

      {/* Paused overlay */}
      {isPaused && (
        <div className={styles.pausedOverlay}>
          <span>⏸ Queue paused — please wait</span>
        </div>
      )}

      <div className={styles.content}>
        {/* NOW SERVING — the hero element */}
        <section
          className={`${styles.heroSection} ${pulse ? styles.pulse : ""}`}
        >
          <div className={styles.heroLabel}>Now Serving</div>
          <div className={styles.heroToken}>
            <AnimatedNumber value={servingNow} />
          </div>
          {queueState?.servingPatient && (
            <div className={styles.servingName}>
              {queueState.servingPatient.name}
            </div>
          )}
        </section>

        {/* Stats Row */}
        <div className={styles.statsGrid}>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{waiting.length}</div>
            <div className={styles.statLabel}>Patients Waiting</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statValue}>
              {formatTime(queueState?.estimatedWaitMinutes)}
            </div>
            <div className={styles.statLabel}>Estimated Wait</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statValue}>
              {queueState?.avgConsultTime || "—"} min
            </div>
            <div className={styles.statLabel}>Avg Per Patient</div>
          </div>
        </div>

        {/* Waiting list preview (first 8) */}
        {waiting.length > 0 && (
          <section className={styles.queuePreview}>
            <h3 className={styles.previewTitle}>Upcoming Tokens</h3>
            <div className={styles.tokenGrid}>
              {waiting.slice(0, 10).map((p, i) => (
                <div
                  key={p._id}
                  className={`${styles.tokenChip} ${i === 0 ? styles.nextUp : ""}`}
                >
                  <span className={styles.chipToken}>#{p.token}</span>
                  <span className={styles.chipName}>
                    {p.name.split(" ")[0]}
                  </span>
                  {i === 0 && <span className={styles.nextBadge}>Next</span>}
                </div>
              ))}
              {waiting.length > 10 && (
                <div className={styles.tokenChip}>
                  <span className={styles.chipToken}>
                    +{waiting.length - 10}
                  </span>
                  <span className={styles.chipName}>more</span>
                </div>
              )}
            </div>
          </section>
        )}

        {waiting.length === 0 && !servingNow && (
          <div className={styles.emptyMsg}>
            <span>🏥</span>
            <p>Queue is currently empty</p>
          </div>
        )}

        <footer className={styles.footer}>
          <p>Please listen for your token number or watch this screen</p>
        </footer>
      </div>
    </div>
  );
}
