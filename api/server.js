require('dotenv').config();
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');

const routes = require('./routes');
const { setupSocket } = require('./socket');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL,
    methods: ['GET', 'POST'],
  },
});

const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());

// Parse JSON but capture raw body for webhook signature verification
app.use(express.json({
  verify: (req, res, buf) => {
    // Save raw body for webhook routes that need signature verification
    if (req.originalUrl.includes('/api/webhook/')) {
      req.rawBody = buf;
    }
  }
}));

// Routes
app.use(routes);

// Socket.io
setupSocket(io);

// Start server
server.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

module.exports = { app, server, io };
