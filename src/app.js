require('dotenv').config();
const express = require('express');
const authRoutes = require('./routes/authRoutes');
const eventRoutes = require('./routes/eventRoutes');
const { notFoundHandler, errorHandler } = require('./middleware/errorMiddleware');

const app = express();

app.use(express.json());
app.use(authRoutes);
app.use(eventRoutes);
app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
