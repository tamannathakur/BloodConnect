require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');
const { seedAdminIfConfigured } = require('./src/utils/seedAdmin');

const app = express();
// middleware
app.use(express.json());
app.use(cors());

// Routes
app.use('/api/auth', require('./src/routes/auth'));
app.use('/api/donors', require('./src/routes/donors'));
app.use('/api/requests', require('./src/routes/requests'));
app.use('/api/bloodbanks', require('./src/routes/bloodbanks'));
app.use('/api/hospital', require('./src/routes/hospital'));
app.use('/api/hospitals', require('./src/routes/hospitals'));
app.use('/api/admin', require('./src/routes/admin'));

const PORT = process.env.PORT || 5000;

async function start() {
	await connectDB();
	await seedAdminIfConfigured();

	app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

start();
