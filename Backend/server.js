import express from 'express';
import database from './config/database.js';
import routes from './routes/routes.js';
import cors from 'cors';


const app = express();
app.use(cors());
app.use(express.json());
app.use(routes);



app.get('/', (req, res) => {
    res.json({ message: 'Backend: FUNCIONANDO' });
  });
  

if (process.env.VERCEL !== '1') {
  await database.sync();
  app.listen(3001, () => console.log('servidor rodando na porta 3001'));
}

export default app;
