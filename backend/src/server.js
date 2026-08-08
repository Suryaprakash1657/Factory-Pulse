const app = require('./app');
const { PORT } = require('./config/constants');
const { connectDB } = require('./config/db');

const startServer = async () => {
  try {
    // Establish database connection before starting Express server
    await connectDB();

    const server = app.listen(PORT, () => {
      console.log(`[FactoryPulse Backend] Server running on port ${PORT}`);
    });

    process.on('unhandledRejection', (err) => {
      console.error('Unhandled Rejection:', err);
      server.close(() => process.exit(1));
    });
  } catch (error) {
    console.error('PostgreSQL connection error:', error);
    process.exit(1);
  }
};

startServer();
//service.js