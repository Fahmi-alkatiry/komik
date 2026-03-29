import express from 'express';
import dotenv from 'dotenv';
import comicRoutes from './routes/comicRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());

// Routes
app.use('/komik', comicRoutes);

// Health Check
app.get('/', (req, res) => res.send('Comic API is Running! 🚀'));

app.listen(PORT, () => {
  console.log(`Server nyala di http://localhost:${PORT}`);
  console.log('Semangat nugasnya, Fahmi!');
});