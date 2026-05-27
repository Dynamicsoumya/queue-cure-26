# Queue Cure '26 🏥

> Live digital queue manager for neighbourhood clinics — built for the Queue Cure '26 hackathon on Wooble.

Replace paper tokens with real-time digital waiting. No refreshing. No guessing. No shouting.

---

## What it does

- **Receptionist screen** — add patient + assign token in under 10 seconds, call next token, skip no-shows, pause queue, set avg consultation time
- **Patient display screen** — shows current token being served, tokens ahead, estimated wait time (computed from real data)
- **Live sync** — both screens update the moment "Call Next" is clicked via Socket.IO, zero page refresh

## Tech Stack (MERN)

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite + React Router |
| Backend | Node.js + Express |
| Database | MongoDB + Mongoose |
| Real-time | Socket.IO |
| Hosting | Render.com |

---

## Local Setup

### Prerequisites
- Node.js 18+
- MongoDB Atlas account (free tier works)

### 1. Clone and install

```bash
git clone https://github.com/your-username/queue-cure-26
cd queue-cure-26

# Install server deps
cd server && npm install

# Install client deps
cd ../client && npm install
```

### 2. Configure environment

```bash
# server/.env
cp server/.env.example server/.env
# Edit server/.env and add your MONGO_URI
```

```bash
# client/.env
VITE_SERVER_URL=http://localhost:5000
```

### 3. Run

```bash
# Terminal 1 — Server
cd server && npm run dev

# Terminal 2 — Client
cd client && npm run dev
```

Open:
- `http://localhost:5173/receptionist` — Receptionist dashboard
- `http://localhost:5173/display` — Patient waiting room screen

---

## API Endpoints

| Method | Route | Description |
|---|---|---|
| GET | `/api/queue/state` | Full queue state |
| POST | `/api/patients` | Add patient, assign token |
| PATCH | `/api/queue/call-next` | Serve next patient |
| PATCH | `/api/queue/skip` | Skip current (no-show) |
| PATCH | `/api/queue/toggle-pause` | Pause / resume queue |
| PATCH | `/api/queue/avg-time` | Set avg consultation minutes |
| GET | `/api/queue/stats` | Analytics |
| GET | `/api/patients/:token` | Get position for a token |

---

## Socket Event Diagram

```
RECEPTIONIST clicks "Call Next"
        |
        v
POST /api/queue/call-next (HTTP)
        |
        v
Server updates MongoDB
  - marks current patient as done
  - sets next patient to 'serving'
  - recalculates avgConsultTime from real data
        |
        v
io.emit('queue-updated', newState)
        |
    ┌───┴───┐
    v       v
Receptionist  Patient Display
  screen      screen
(updates     (updates
 live)        live)
```

---

## How Wait Time is Computed (Real Data, Not Hardcoded)

```
estimatedWait = tokensAhead × avgConsultTime

avgConsultTime is a rolling average updated after each consultation:
  newAvg = (oldAvg × 0.7) + (actualDuration × 0.3)

where actualDuration = (servedAt - calledAt) in minutes
```

---

## Concurrency & Edge Cases

- **Race condition on token assignment**: Uses MongoDB's atomic `findOneAndUpdate` with `$inc` so two simultaneous adds never get the same token number.
- **Two receptionists clicking Call Next simultaneously**: Mongoose finds current serving patient, marks done, picks next by lowest token — idempotent. In production, a Redis distributed lock or MongoDB transaction would be used.
- **Empty queue**: "Call Next" is disabled in UI and returns a 200 with `Queue is now empty` message — no crash.
- **Server restart**: All state is persisted in MongoDB, not in memory. Reconnect recovers full state.
- **Auto day reset**: At midnight, waiting patients are archived and counters reset automatically.

---

## Deployment (Render.com)

1. Push to GitHub
2. Create two Web Services on Render:
   - `queue-cure-server` → Node, build cmd: `npm install`, start: `node index.js`
   - `queue-cure-client` → Static Site, build: `npm run build`, publish dir: `dist`
3. Set env vars in Render dashboard

---

Built with ❤️ for Queue Cure '26 hackathon
