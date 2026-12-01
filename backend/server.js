import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import multer from 'multer';
import { conectar } from './db.js';
import Evento from './models/Evento.js';

const PORT = process.env.PORT ?? 3000;
const IMAGENES = path.resolve('public/images');

const subida = multer({
  storage: multer.diskStorage({
    destination: IMAGENES,
    filename: (req, file, cb) => cb(null, crypto.randomUUID() + path.extname(file.originalname).toLowerCase()),
  }),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => cb(null, file.mimetype.startsWith('image/')),
});

await conectar();

const app = express();
app.use(express.json());
app.use(express.static('../frontend'));
app.use('/images', express.static(IMAGENES));

app.get('/api/eventos', async (req, res) => {
  res.json(await Evento.find({}, { _id: 0 }).sort({ fecha: 1 }));
});

app.post('/api/eventos', subida.single('imagen'), async (req, res) => {
  try {
    const datos = { titulo: req.body.titulo, fecha: req.body.fecha };
    if (req.file) datos.imagen = `/images/${req.file.filename}`;
    const evento = await Evento.create(datos);
    res.status(201).json(evento);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Aplicación en http://localhost:${PORT}`));
