const TrafficMetric = require('../models/TrafficMetric');
const SystemConfig = require('../models/SystemConfig');

// Get config value from DB
const getConfig = async (key, fallback) => {
  const config = await SystemConfig.findOne({ key });
  return config ? config.value : fallback;
};

// Calculate mean of an array
const mean = (arr) => arr.reduce((a, b) => a + b, 0) / arr.length;

// Calculate standard deviation
const stdDev = (arr) => {
  const avg = mean(arr);
  const squareDiffs = arr.map((val) => Math.pow(val - avg, 2));
  return Math.sqrt(mean(squareDiffs));
};

// Calculate z-score
const zScore = (value, avg, sd) => {
  if (sd === 0) return 0;
  return (value - avg) / sd;
};

// Get baseline from last N traffic snapshots
const getBaseline = async () => {
  const minHistory = await getConfig('traffic.minHistory', 10);

  const recent = await TrafficMetric.find()
    .sort({ createdAt: -1 })
    .limit(50);

  if (recent.length < minHistory) {
    return null; // not enough data yet
  }

  const packets = recent.map((r) => r.totalPackets);
  const avg = mean(packets);
  const sd = stdDev(packets);

  return { avg, sd, sampleSize: recent.length };
};

// Compute z-score for a new value against baseline
const computeZScore = (value, baseline) => {
  return zScore(value, baseline.avg, baseline.sd);
};

module.exports = { getBaseline, computeZScore, mean, stdDev };