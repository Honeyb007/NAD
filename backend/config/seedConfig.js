const SystemConfig = require('../models/SystemConfig');

const defaultConfigs = [
  { key: 'traffic.windowSec', value: 60, description: 'Traffic aggregation window in seconds' },
  { key: 'traffic.zScoreThreshold', value: 3, description: 'Z-score threshold for traffic anomaly' },
  { key: 'traffic.minHistory', value: 10, description: 'Minimum snapshots before detection starts' },
  { key: 'login.maxAttempts', value: 10, description: 'Max failed logins per window before flagging' },
  { key: 'login.windowSec', value: 60, description: 'Login monitoring window in seconds' },
  { key: 'email.recipients', value: [process.env.ALERT_EMAIL], description: 'Alert email recipients' }
];

const seedConfig = async () => {
  for (const config of defaultConfigs) {
    const exists = await SystemConfig.findOne({ key: config.key });
    if (!exists) {
      await SystemConfig.create(config);
      console.log(`Seeded config: ${config.key}`);
    }
  }
};

module.exports = seedConfig;