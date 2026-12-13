import 'dotenv/config';
import http from 'http';
import app from './app';
import { initSocket } from './socket';
import { logger } from './utils/logger';
import { startDeviationWorker } from './services/deviation.service';

const PORT = process.env.PORT || 5000;

const httpServer = http.createServer(app);
initSocket(httpServer);

httpServer.listen(PORT, () => {
  logger.info(`🚀 WSN API server running on port ${PORT}`);
  logger.info(`   Environment: ${process.env.NODE_ENV}`);
  startDeviationWorker();
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection:', reason);
  process.exit(1);
});
