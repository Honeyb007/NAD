const nodemailer = require('nodemailer');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

const sendAlertEmail = async (recipient, anomaly) => {
  const mailOptions = {
    from: `"NAD System" <${process.env.EMAIL_USER}>`,
    to: recipient,
    subject: `[${anomaly.severity.toUpperCase()}] Anomaly Detected: ${anomaly.type}`,
    html: `
      <h2>Network Anomaly Alert</h2>
      <p><strong>Type:</strong> ${anomaly.type}</p>
      <p><strong>Severity:</strong> ${anomaly.severity}</p>
      <p><strong>Description:</strong> ${anomaly.description}</p>
      <p><strong>Metric Value:</strong> ${anomaly.metricValue}</p>
      <p><strong>Baseline Value:</strong> ${anomaly.baselineValue}</p>
      <p><strong>Deviation Score (Z):</strong> ${anomaly.deviationScore}</p>
      <p><strong>Time:</strong> ${anomaly.detectionTime}</p>
      <hr/>
      <p>Log in to your dashboard to acknowledge this alert.</p>
    `
  };

  await transporter.sendMail(mailOptions);
  console.log(`Alert email sent to ${recipient}`);
};

module.exports = { sendAlertEmail };