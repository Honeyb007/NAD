const TrafficMetric = require('../models/TrafficMetric');
const LoginAttempt = require('../models/LoginAttempt');

// Generates a random number between min and max
const randomBetween = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

// Randomly pick from an array
const randomFrom = (arr) => arr[Math.floor(Math.random() * arr.length)];

const fakeIps = [
  '192.168.1.10', '192.168.1.11', '192.168.1.12',
  '10.0.0.5', '10.0.0.6', '172.16.0.3',
  '203.0.113.5', '198.51.100.2'
];

const fakeUsers = ['admin', 'root', 'user1', 'guest', 'anonymous'];
const services = ['ssh', 'web-login', 'rdp', 'vpn'];

// Simulate one traffic snapshot (normal or spike)
const generateTrafficSnapshot = (forceAnomaly = false) => {
  const isSpike = forceAnomaly || Math.random() < 0.08; // 8% chance of spike

  const totalPackets = isSpike
    ? randomBetween(3000, 8000)  // anomaly
    : randomBetween(600, 1000);  // normal

  const totalBytes = totalPackets * randomBetween(400, 1500);
  const tcpPackets = Math.floor(totalPackets * 0.7);
  const udpPackets = totalPackets - tcpPackets;
  const avgPacketSize = Math.floor(totalBytes / totalPackets);
  const uniqueSrcIps = randomBetween(2, fakeIps.length);
  const uniqueDstIps = randomBetween(1, 4);

  return {
    totalPackets,
    totalBytes,
    tcpPackets,
    udpPackets,
    avgPacketSize,
    uniqueSrcIps,
    uniqueDstIps,
    windowDurationSec: 60
  };
};

// Simulate login attempts for this window
const generateLoginAttempts = async (forceFlood = false) => {
  const isFlood = forceFlood || Math.random() < 0.08; // 8% chance of login flood
  const count = isFlood ? randomBetween(15, 30) : randomBetween(0, 3);
  const attackerIp = randomFrom(fakeIps);

  const attempts = [];
  for (let i = 0; i < count; i++) {
    attempts.push({
      sourceIp: isFlood ? attackerIp : randomFrom(fakeIps),
      username: randomFrom(fakeUsers),
      success: isFlood ? false : Math.random() > 0.3,
      service: randomFrom(services)
    });
  }

  if (attempts.length > 0) {
    await LoginAttempt.insertMany(attempts);
  }

  return { count, isFlood, attackerIp: isFlood ? attackerIp : null };
};

// Save traffic snapshot to DB
const saveTrafficSnapshot = async (forceAnomaly = false) => {
  const data = generateTrafficSnapshot(forceAnomaly);
  const metric = await TrafficMetric.create(data);
  return metric;
};

module.exports = { saveTrafficSnapshot, generateLoginAttempts, generateTrafficSnapshot };