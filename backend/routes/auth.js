import express from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtrentalhousemanagementkey12345';

const md5 = (str) => crypto.createHash('md5').update(str).digest('hex');

// Login Route
router.post('/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }

  try {
    const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    
    if (users.length === 0) {
      return res.status(401).json({ error: 'Username or password is incorrect' });
    }

    const user = users[0];
    let isPasswordValid = false;

    // Check if password hash in DB is MD5 (32 characters long hex)
    if (user.password.length === 32) {
      const hashedInput = md5(password);
      if (hashedInput === user.password) {
        isPasswordValid = true;
        // Transparently upgrade MD5 password to bcrypt
        try {
          const salt = bcrypt.genSaltSync(10);
          const bcryptHash = bcrypt.hashSync(password, salt);
          await pool.query('UPDATE users SET password = ? WHERE id = ?', [bcryptHash, user.id]);
        } catch (upgradeErr) {
          console.error('Failed to upgrade password hash:', upgradeErr);
        }
      }
    } else {
      isPasswordValid = bcrypt.compareSync(password, user.password);
    }

    if (!isPasswordValid) {
      return res.status(401).json({ error: 'Username or password is incorrect' });
    }

    const token = jwt.sign(
      { id: user.id, name: user.name, username: user.username, type: user.type },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        username: user.username,
        type: user.type
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Database error or internal server failure' });
  }
});

// Get Current User Profile
router.get('/me', authenticateToken, (req, res) => {
  res.json({ user: req.user });
});

export default router;
