import express from 'express';
import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all users
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, username, type FROM users ORDER BY name ASC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Save user (Create / Update)
router.post('/', authenticateToken, async (req, res) => {
  const { id, name, username, password, type } = req.body;

  if (!name || !username || (!id && !password) || type === undefined) {
    return res.status(400).json({ error: 'Required fields are missing' });
  }

  try {
    // Check if username already exists
    let dupQuery = 'SELECT * FROM users WHERE username = ?';
    let dupParams = [username];
    if (id) {
      dupQuery += ' AND id != ?';
      dupParams.push(id);
    }
    const [duplicate] = await pool.query(dupQuery, dupParams);

    if (duplicate.length > 0) {
      return res.status(400).json({ error: 'Username already exists' });
    }

    if (id) {
      // Update
      if (password) {
        // Hash new password
        const salt = bcrypt.genSaltSync(10);
        const bcryptHash = bcrypt.hashSync(password, salt);
        await pool.query(
          'UPDATE users SET name = ?, username = ?, password = ?, type = ? WHERE id = ?',
          [name, username, bcryptHash, type, id]
        );
      } else {
        // Update without password change
        await pool.query(
          'UPDATE users SET name = ?, username = ?, type = ? WHERE id = ?',
          [name, username, type, id]
        );
      }
      res.json({ success: true, message: 'User updated successfully' });
    } else {
      // Insert
      const salt = bcrypt.genSaltSync(10);
      const bcryptHash = bcrypt.hashSync(password, salt);
      const [result] = await pool.query(
        'INSERT INTO users (name, username, password, type) VALUES (?, ?, ?, ?)',
        [name, username, bcryptHash, type]
      );
      res.json({ success: true, id: result.insertId, message: 'User created successfully' });
    }
  } catch (error) {
    console.error('Error saving user:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Delete user
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('DELETE FROM users WHERE id = ?', [id]);
    res.json({ success: true, message: 'User deleted successfully' });
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
