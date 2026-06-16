import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all houses with category details
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT h.*, c.name as category_name 
       FROM houses h 
       INNER JOIN categories c ON c.id = h.category_id 
       ORDER BY h.house_no ASC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching houses:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Save house (Create / Update)
router.post('/', authenticateToken, async (req, res) => {
  const { id, house_no, category_id, description, price } = req.body;

  if (!house_no || !category_id || !description || price === undefined) {
    return res.status(400).json({ error: 'All fields are required' });
  }

  try {
    // Check if house_no already exists
    let dupQuery = 'SELECT * FROM houses WHERE house_no = ?';
    let dupParams = [house_no];
    if (id) {
      dupQuery += ' AND id != ?';
      dupParams.push(id);
    }
    const [duplicate] = await pool.query(dupQuery, dupParams);

    if (duplicate.length > 0) {
      return res.status(400).json({ error: 'House number already exists' });
    }

    if (id) {
      // Update
      await pool.query(
        'UPDATE houses SET house_no = ?, category_id = ?, description = ?, price = ? WHERE id = ?',
        [house_no, category_id, description, price, id]
      );
      res.json({ success: true, message: 'House details updated successfully' });
    } else {
      // Insert
      const [result] = await pool.query(
        'INSERT INTO houses (house_no, category_id, description, price) VALUES (?, ?, ?, ?)',
        [house_no, category_id, description, price]
      );
      res.json({ success: true, id: result.insertId, message: 'House registered successfully' });
    }
  } catch (error) {
    console.error('Error saving house:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Delete house
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('DELETE FROM houses WHERE id = ?', [id]);
    res.json({ success: true, message: 'House deleted successfully' });
  } catch (error) {
    console.error('Error deleting house:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
