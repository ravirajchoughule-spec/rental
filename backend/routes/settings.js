import express from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Ensure uploads directory exists
const uploadDir = 'uploads';
if (!fs.existsSync(uploadDir)){
    fs.mkdirSync(uploadDir);
}

// Multer Config
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '_' + path.basename(file.originalname));
  }
});

const upload = multer({ storage });

// Get settings
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM system_settings LIMIT 1');
    if (rows.length === 0) {
      return res.json({
        name: 'House Rental Management System',
        email: 'info@sample.com',
        contact: '+12345678',
        about_content: '',
        cover_img: ''
      });
    }
    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching settings:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Update settings
router.post('/', authenticateToken, upload.single('img'), async (req, res) => {
  const { name, email, contact, about } = req.body;
  const file = req.file;

  if (!name || !email || !contact) {
    return res.status(400).json({ error: 'System name, email, and contact are required' });
  }

  try {
    const [existing] = await pool.query('SELECT * FROM system_settings LIMIT 1');
    const cover_img = file ? file.filename : null;

    if (existing.length > 0) {
      // Update
      let query = 'UPDATE system_settings SET name = ?, email = ?, contact = ?, about_content = ?';
      const params = [name, email, contact, about || ''];

      if (cover_img) {
        query += ', cover_img = ?';
        params.push(cover_img);
      }

      await pool.query(query, params);
    } else {
      // Insert
      const query = 'INSERT INTO system_settings (name, email, contact, about_content, cover_img) VALUES (?, ?, ?, ?, ?)';
      await pool.query(query, [name, email, contact, about || '', cover_img || '']);
    }

    res.json({ success: true, message: 'Settings saved successfully' });
  } catch (error) {
    console.error('Error saving settings:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
