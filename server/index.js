const express = require('express');
const cors = require('cors');
require('dotenv').config();

// Initializes SQLite Cloud database
require('./database');

// Import Module 1 Routes
const authProfileRoutes = require('./modules/authProfile/authProfileRouters');
const communicationBoardRoutes = require('./modules/communicationBoard/communicationBoardRoutes');

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// Mount Module 1 API
app.use('/api/auth-profile', authProfileRoutes);
app.use('/api/communication-board', communicationBoardRoutes);

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`CommuniCare server running on http://localhost:${PORT}`));;