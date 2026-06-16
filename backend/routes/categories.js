import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all categories
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM categories ORDER BY name ASC');
    res.json(rows);
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Save category (Create / Update)
router.post('/', authenticateToken, async (req, res) => {
  const { id, name } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Category name is required' });
  }

  try {
    if (id) {
      // Update
      await pool.query('UPDATE categories SET name = ? WHERE id = ?', [name, id]);
      res.json({ success: true, message: 'Category updated successfully' });
    } else {
      // Insert
      const [result] = await pool.query('INSERT INTO categories (name) VALUES (?)', [name]);
      res.json({ success: true, id: result.insertId, message: 'Category created successfully' });
    }
  } catch (error) {
    console.error('Error saving category:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Delete category
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('DELETE FROM categories WHERE id = ?', [id]);
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
