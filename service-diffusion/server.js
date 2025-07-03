const express = require('express');
const routes = require('./Routes/api/routes');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

mongoose.connect(process.env.DB_URI)
const db = mongoose.connection

db.on('erro', (error) => console.log(error));
db.once('open', () => console.log("Connected to databse"));

const app = express();

// Configuration CORS
const corsOptions = {
    origin: '*', // Autorise uniquement ton frontend
    methods: 'GET,POST,PUT,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type,Authorization',
    credentials: true // Autorise les cookies et les sessions
};

app.use(cors(corsOptions));
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use('/upload', express.static('upload'));
app.use(routes);

app.listen(PORT, () => {
    console.log("app started on server : " + process.env.SERVER);
})