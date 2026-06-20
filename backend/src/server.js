import dotenv from 'dotenv';
dotenv.config();

import { createServer } from 'http';
import app from './app.js';
import connectDB from './config/db.js';
import { connectCloudinary } from './config/cloudinary.js';

const PORT = process.env.PORT || 5000;
const httpServer = createServer(app);

import { initSocket } from './socket/index.js';

const startServer = async () => {
  await connectDB();
  connectCloudinary();
  initSocket(httpServer);

  httpServer.listen(PORT, () => {
    console.log(`🚀 YOU&ME server running on port ${PORT}`);
    console.log(`📡 Environment: ${process.env.NODE_ENV}`);
    console.log(`🔌 Socket.io ready`);
  });
};

startServer();
