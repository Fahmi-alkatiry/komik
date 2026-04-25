import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import comicRoutes from './routes/comicRoutes.js';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import adminRoutes from './routes/adminRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Routes
app.use('/komik', comicRoutes);
app.use('/auth', authRoutes);
app.use('/users', userRoutes);
app.use('/admin', adminRoutes);

// Health Check
app.get('/', (req, res) => res.send('Comic API is Running! 🚀'));

app.listen(PORT, () => {
  console.log(`Server nyala di http://localhost:${PORT}`);
  console.log('Semangat nugasnya, Fahmi!');
});