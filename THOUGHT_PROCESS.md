# Thought Process Sheet — Queue Cure '26

## Problem Understanding

76% of India's 1.5 million clinics use paper tokens. Patients wait 2-3 hours with zero visibility.
The core pain points I identified:
1. Patient has no idea how long they'll wait
2. Receptionist is overwhelmed managing paper + memory
3. No data to improve the system over time

## Architecture Decisions

### Why Socket.IO over polling?
Polling every 2 seconds creates unnecessary server load and feels laggy.
Socket.IO gives true real-time push with ~1ms latency.
Both screens subscribe to the same `queue-updated` event — one source of truth.

### Why MongoDB over SQL?
The queue state is a document — it fits naturally.
MongoDB's `findOneAndUpdate` with `$inc` provides atomic token assignment.
No need for complex joins — patient data is simple and self-contained.

### Single event design
I deliberately chose ONE socket event (`queue-updated`) that broadcasts the FULL state.
This is simpler, easier to debug, and prevents the "partial update" race condition
where one screen gets half an update.

## Wait Time Computation (25% of score)

**Not hardcoded.** The formula is:
```
estimatedWait = tokensAhead × avgConsultTime
```

`avgConsultTime` starts at 5 minutes (reasonable default) and updates automatically:
```
newAvg = (oldAvg × 0.7) + (actualDuration × 0.3)
```
This is a weighted rolling average — it adapts to the doctor's actual pace while smoothing out outliers (e.g., a 30-second consult for a repeat prescription).

I capture `calledAt` when a patient is called, and `servedAt` when the next patient is called. The difference is the real consultation duration.

## Concurrency (15% of score)

### Problem: two receptionists clicking "Call Next" at the same time

**Scenario**: Receptionist A and B both click simultaneously.
Both see Patient #5 as the next waiting patient.
Without protection, Patient #5 gets called twice.

**Solution used**: MongoDB atomic operations.
`findOneAndUpdate` is atomic at the document level.
First write wins; second write finds no patient with `status: 'waiting'` and token #5 (it's already `'serving'`), so it moves on to #6.

**Production upgrade**: A Redis distributed lock or MongoDB multi-document transaction
would fully prevent any race. For this clinic scale (1 receptionist typical),
the current solution is robust.

### Problem: token number collision
Two patients added simultaneously could get the same token.

**Solution**: `findOneAndUpdate({}, { $inc: { nextTokenNumber: 1 } }, { new: false })`
Returns the OLD value and atomically increments. Classic compare-and-swap.

### Problem: server crash mid-operation
If server crashes after marking patient as done but before saving the next patient —

**Solution**: On reconnect, the client fetches fresh `/api/queue/state` from MongoDB.
State is always authoritative in the database, never in server memory.

## UI Decisions (20% of score — receptionist screen fast and mistake-proof)

- **Auto-focus** on name input when page loads — zero friction to start
- **Enter key** submits the form — no need to reach for the mouse
- **Token auto-assigned** — receptionist never types a number
- **Call Next disabled** when queue is empty — no confusing error states
- **Skip button disabled** when nothing is being served
- **Loading state** on Call Next button prevents double-clicks
- **Toast notifications** confirm every action clearly

## What I'd Build Next (Bonus Features)

1. **SMS token link** — patient gets a URL to track their position from outside the clinic
2. **Doctor dashboard** — separate view showing time spent per patient, daily load
3. **Multi-doctor** — assign tokens to specific doctors/departments
4. **Priority tokens** — urgent cases jump the queue
5. **Historical analytics** — peak hours, slowest days, busiest months

## Demo Moment (the "I want this" sentence)

*"A patient can go to the chai shop next door, check their token on their phone, and come back just in time — never missing their turn and never sitting in a crowded waiting room."*
