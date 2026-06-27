const dns = require('node:dns');
dns.setDefaultResultOrder('ipv4first');
dns.setServers(['1.1.1.1', '8.8.8.8']);

const express = require('express');
const http = require('http');
const socketio = require('socket.io');
const dotenv = require('dotenv');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const connectDB = require('./config/db');
const seedConfig = require('./config/seedConfig');

dotenv.config();

const app = express();
const server = http.createServer(app);
const io = socketio(server, {
  cors: { origin: '*' }
});

// Middleware
app.use(helmet());
app.use(cors());
app.use(express.json());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100
});
app.use(limiter);

// Make io accessible everywhere
app.set('io', io);

// Socket connection
io.on('connection', (socket) => {
  console.log('Dashboard connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('Dashboard disconnected:', socket.id);
  });
});

// Routes
const authRoutes = require('./routes/auth');
const dashboardRoutes = require('./routes/dashboard');
const anomalyRoutes = require('./routes/anomalies');
const configRoutes = require('./routes/config');

app.use('/api/auth', authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/anomalies', anomalyRoutes);
app.use('/api/config', configRoutes);
app.get('/', (req, res) => {
  res.json({ message: 'NAD System Running' });
});

const PORT = process.env.PORT || 5000;

// Single clean startup
const start = async () => {
  await connectDB();
  await seedConfig();
  server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    startEngine(io); // start detection engine
  });
};
const { startEngine } = require('./engine/detector');

start();

module.exports = { app, io };