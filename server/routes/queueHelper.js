const Queue = require('../models/Queue');
const Patient = require('../models/Patient');

async function getQueueStateHelper() {
  const queue = await Queue.findOne();
  if (!queue) return null;

  const waitingList = await Patient.find({ status: 'waiting' }).sort({ token: 1 });
  const serving = await Patient.findOne({ status: 'serving' });

  return {
    currentlyServing: queue.currentlyServing,
    avgConsultTime: queue.avgConsultTime,
    isPaused: queue.isPaused,
    totalServedToday: queue.totalServedToday,
    waitingCount: waitingList.length,
    waitingList,
    servingPatient: serving || null,
    estimatedWaitMinutes: waitingList.length * queue.avgConsultTime
  };
}

module.exports = { getQueueStateHelper };
