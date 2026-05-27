const router = require('express').Router();
const Patient = require('../models/Patient');
const Queue = require('../models/Queue');

// POST /api/patients — add new patient (must work in under 10 seconds)
router.post('/', async (req, res) => {
  try {
    const io = req.app.get('io');
    const { name, phone } = req.body;

    if (!name || name.trim().length < 2) {
      return res.status(400).json({ success: false, message: 'Patient name is required (min 2 chars)' });
    }

    // Get or create queue — use atomic increment to avoid race conditions
    let queue = await Queue.findOneAndUpdate(
      {},
      { $inc: { nextTokenNumber: 1 } },
      { new: false, upsert: true } // returns OLD doc (before increment)
    );

    const assignedToken = queue ? queue.nextTokenNumber : 1;

    const patient = await Patient.create({
      token: assignedToken,
      name: name.trim(),
      phone: phone?.trim() || ''
    });

    // Broadcast updated state to all clients
    const { getQueueStateHelper } = require('./queueHelper');
    const state = await getQueueStateHelper();
    io.emit('queue-updated', state);

    res.status(201).json({ success: true, data: patient });
  } catch (err) {
    if (err.code === 11000) {
      // Duplicate token — retry
      return res.status(409).json({ success: false, message: 'Token conflict, please try again' });
    }
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/patients — list all waiting patients
router.get('/', async (req, res) => {
  try {
    const { status } = req.query;
    const filter = status ? { status } : {};
    const patients = await Patient.find(filter).sort({ token: 1 });
    res.json({ success: true, data: patients });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/patients/:token — get position for a specific token (patient's own view)
router.get('/:token', async (req, res) => {
  try {
    const token = parseInt(req.params.token);
    const patient = await Patient.findOne({ token });

    if (!patient) return res.status(404).json({ success: false, message: 'Token not found' });

    const queue = await Queue.findOne();
    const ahead = await Patient.countDocuments({
      status: 'waiting',
      token: { $lt: token }
    });

    res.json({
      success: true,
      data: {
        patient,
        tokensAhead: ahead,
        estimatedWaitMinutes: ahead * (queue?.avgConsultTime || 5),
        currentlyServing: queue?.currentlyServing || 0,
        isPaused: queue?.isPaused || false
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// DELETE /api/patients/:token — remove a patient from queue
router.delete('/:token', async (req, res) => {
  try {
    const io = req.app.get('io');
    const token = parseInt(req.params.token);
    const deleted = await Patient.findOneAndDelete({ token, status: 'waiting' });

    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Patient not found or already called' });
    }

    const Queue = require('../models/Queue');
    const queue = await Queue.findOne();
    const waitingList = await Patient.find({ status: 'waiting' }).sort({ token: 1 });
    const serving = await Patient.findOne({ status: 'serving' });

    const state = {
      currentlyServing: queue?.currentlyServing || 0,
      avgConsultTime: queue?.avgConsultTime || 5,
      isPaused: queue?.isPaused || false,
      waitingCount: waitingList.length,
      waitingList,
      servingPatient: serving || null,
      estimatedWaitMinutes: waitingList.length * (queue?.avgConsultTime || 5)
    };

    io.emit('queue-updated', state);
    res.json({ success: true, message: 'Patient removed', data: deleted });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
