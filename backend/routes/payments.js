import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all payments (joined with active tenants and houses)
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT p.*, concat(t.lastname, ', ', t.firstname, ' ', t.middlename) as name, h.house_no 
       FROM payments p 
       INNER JOIN tenants t ON t.id = p.tenant_id 
       INNER JOIN houses h ON h.id = t.house_id
       WHERE t.status = 1 
       ORDER BY p.date_created DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching payments:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get a specific payment
router.get('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await pool.query(
      `SELECT p.*, concat(t.lastname, ', ', t.firstname, ' ', t.middlename) as name, h.house_no 
       FROM payments p 
       INNER JOIN tenants t ON t.id = p.tenant_id 
       INNER JOIN houses h ON h.id = t.house_id
       WHERE p.id = ?`,
      [id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Payment record not found' });
    }

    res.json(rows[0]);
  } catch (error) {
    console.error('Error fetching payment:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get all payments for a specific tenant
router.get('/tenant/:tenantId', authenticateToken, async (req, res) => {
  const { tenantId } = req.params;
  try {
    const [rows] = await pool.query(
      'SELECT * FROM payments WHERE tenant_id = ? ORDER BY date_created DESC',
      [tenantId]
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching tenant payments:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Save payment (Create / Update)
router.post('/', authenticateToken, async (req, res) => {
  const { id, tenant_id, amount, invoice } = req.body;

  if (!tenant_id || amount === undefined || !invoice) {
    return res.status(400).json({ error: 'Tenant, amount, and invoice number are required' });
  }

  try {
    if (id) {
      // Update
      await pool.query(
        'UPDATE payments SET tenant_id = ?, amount = ?, invoice = ? WHERE id = ?',
        [tenant_id, amount, invoice, id]
      );
      res.json({ success: true, message: 'Payment record updated successfully' });
    } else {
      // Insert
      const [result] = await pool.query(
        'INSERT INTO payments (tenant_id, amount, invoice, date_created) VALUES (?, ?, ?, NOW())',
        [tenant_id, amount, invoice]
      );
      res.json({ success: true, id: result.insertId, message: 'Payment registered successfully' });
    }
  } catch (error) {
    console.error('Error saving payment:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Delete payment
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('DELETE FROM payments WHERE id = ?', [id]);
    res.json({ success: true, message: 'Payment record deleted successfully' });
  } catch (error) {
    console.error('Error deleting payment:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
