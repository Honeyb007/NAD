const AnomalyLog = require('../models/AnomalyLog');
const AlertHistory = require('../models/AlertHistory');
const SystemConfig = require('../models/SystemConfig');
const LoginAttempt = require('../models/LoginAttempt');
const { saveTrafficSnapshot, generateLoginAttempts } = require('./simulator');
const { getBaseline, computeZScore } = require('./baseline');
const { sendAlertEmail } = require('../utils/mailer');

const getConfig = async (key, fallback) => {
  const config = await SystemConfig.findOne({ key });
  return config ? config.value : fallback;
};

const getSeverity = (z) => {
  if (z >= 10) return 'high';
  if (z >= 5) return 'medium';
  return 'low';
};

// Main detection cycle — runs every 60 seconds
const runDetectionCycle = async (io) => {
  try {
    console.log('\n--- Detection Cycle Running ---');

    // 1. Simulate and save traffic snapshot
    const snapshot = await saveTrafficSnapshot(); 
    console.log(`Traffic snapshot: ${snapshot.totalPackets} packets`);

    // 2. Simulate login attempts
    const loginResult = await generateLoginAttempts();
    console.log(`Login attempts this window: ${loginResult.count}`);

    // 3. Get baseline
    const baseline = await getBaseline();
    if (!baseline) {
      console.log('Not enough history yet. Collecting data...');
      return;
    }

    const zScoreThreshold = await getConfig('traffic.zScoreThreshold', 3);
    const loginMaxAttempts = await getConfig('login.maxAttempts', 10);
    const recipients = await getConfig('email.recipients', []);

    // 4. Check traffic anomaly
    const z = computeZScore(snapshot.totalPackets, baseline);
    console.log(`Z-score: ${z.toFixed(2)} (threshold: ${zScoreThreshold})`);

    if (Math.abs(z) > zScoreThreshold) {
      const severity = getSeverity(Math.abs(z));
      const anomaly = await AnomalyLog.create({
        type: 'traffic_spike',
        severity,
        metricValue: snapshot.totalPackets,
        baselineValue: Math.round(baseline.avg),
        deviationScore: parseFloat(z.toFixed(2)),
        description: `Traffic spike detected — ${snapshot.totalPackets} packets vs baseline ${Math.round(baseline.avg)}`,
        metadata: { snapshotId: snapshot._id }
      });

      console.log(`ANOMALY DETECTED: traffic_spike (${severity})`);

      // Fire Socket.io popup
      io.emit('anomaly', {
        type: 'traffic_spike',
        severity,
        message: anomaly.description,
        time: anomaly.detectionTime
      });

      // Send email
      const emailRecipients = Array.isArray(recipients) ? recipients : [recipients];
      for (const recipient of emailRecipients) {
        try {
          await sendAlertEmail(recipient, anomaly);
          await AlertHistory.create({
            anomalyId: anomaly._id,
            type: 'both',
            recipient,
            status: 'sent',
            content: anomaly.description
          });
        } catch (err) {
          console.error('Email failed:', err.message);
          await AlertHistory.create({
            anomalyId: anomaly._id,
            type: 'both',
            recipient,
            status: 'failed',
            content: anomaly.description
          });
        }
      }
    }

    // 5. Check login flood
    if (loginResult.isFlood && loginResult.count >= loginMaxAttempts) {
      const anomaly = await AnomalyLog.create({
        type: 'login_flood',
        severity: 'high',
        metricValue: loginResult.count,
        baselineValue: 3,
        deviationScore: loginResult.count / 3,
        description: `Login flood detected — ${loginResult.count} failed attempts from ${loginResult.attackerIp}`,
        metadata: { attackerIp: loginResult.attackerIp }
      });

      console.log(`ANOMALY DETECTED: login_flood (high)`);

      io.emit('anomaly', {
        type: 'login_flood',
        severity: 'high',
        message: anomaly.description,
        time: anomaly.detectionTime
      });
    }

    // Emit fresh traffic data to dashboard regardless
    io.emit('trafficUpdate', {
      timestamp: snapshot.timestamp,
      totalPackets: snapshot.totalPackets,
      totalBytes: snapshot.totalBytes,
      baseline: Math.round(baseline.avg)
    });

  } catch (err) {
    console.error('Detection cycle error:', err.message);
  }
};

// Start the engine loop
const startEngine = (io) => {
  console.log('Detection engine started');
  runDetectionCycle(io); // run immediately once
  setInterval(() => runDetectionCycle(io), 60 * 1000); // then every 60s
};

module.exports = { startEngine };