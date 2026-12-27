
const express = require('express');
const cors = require('cors');

// Initializes Turso database connection
require('./database');

// Import Module Routes
const authProfileRoutes = require('./modules/authProfile/authProfileRouters');
const communicationBoardRoutes = require('./modules/communicationBoard/communicationBoardRoutes');
const mediaLibraryRoutes = require('./modules/mediaLibrary/mediaLibraryRouters');
const feelingsChoicesRoutes = require('./modules/feelingsChoices/feelingsChoicesRoutes');
const progressMonitoringRoutes = require('./modules/progressMonitoring/progressMonitoringRoutes');

// Uploads folder
const { UPLOADS_DIR, sendFromDatabase } = require('./modules/mediaLibrary/mediaStorage');

const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(UPLOADS_DIR), sendFromDatabase);

// Mount Module 1 API
app.use('/api/auth-profile', authProfileRoutes);
app.use('/api/communication-board', communicationBoardRoutes);

// Mount Module 3 API
app.use('/api/feelings-choices', feelingsChoicesRoutes);

// Mount Module 4 API
app.use('/api/media-library', mediaLibraryRoutes);

// Mount Module 5 API
app.use('/api/progress-monitoring', progressMonitoringRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
    console.log(`CommuniCare server running on http://localhost:${PORT}`);
});
