import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get all active tenants with house details
router.get('/', authenticateToken, async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, concat(t.lastname, ', ', t.firstname, ' ', t.middlename) as name, h.house_no, h.price 
       FROM tenants t 
       INNER JOIN houses h ON h.id = t.house_id 
       WHERE t.status = 1 
       ORDER BY h.house_no DESC`
    );
    res.json(rows);
  } catch (error) {
    console.error('Error fetching tenants:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get detailed financial calculation for a tenant (payable, paid, outstanding)
router.get('/:id/details', authenticateToken, async (req, res) => {
  const { id } = req.params;
  const { pid } = req.query; // Payment ID (optional, to exclude current payment from sum during edit)

  try {
    const [tenants] = await pool.query(
      `SELECT t.*, concat(t.lastname, ', ', t.firstname, ' ', t.middlename) as name, h.house_no, h.price 
       FROM tenants t 
       INNER JOIN houses h ON h.id = t.house_id 
       WHERE t.id = ?`,
      [id]
    );

    if (tenants.length === 0) {
      return res.status(404).json({ error: 'Tenant not found' });
    }

    const tenant = tenants[0];
    
    // Calculate months of stay
    const today = new Date();
    today.setHours(23, 59, 59, 999);
    const dateIn = new Date(tenant.date_in);
    dateIn.setHours(23, 59, 59, 999);
    const diffTime = Math.abs(today - dateIn);
    const months = Math.floor(diffTime / (30 * 24 * 60 * 60 * 1000));

    const price = tenant.price;
    const payable = price * months;

    // Get total paid amount
    let paidQuery = 'SELECT SUM(amount) as paid FROM payments WHERE tenant_id = ?';
    const paidParams = [id];
    if (pid) {
      paidQuery += ' AND id != ?';
      paidParams.push(pid);
    }
    const [paidResult] = await pool.query(paidQuery, paidParams);
    const paid = paidResult[0].paid || 0;

    // Get last payment date
    let lastPayQuery = 'SELECT * FROM payments WHERE tenant_id = ?';
    const lastPayParams = [id];
    if (pid) {
      lastPayQuery += ' AND id != ?';
      lastPayParams.push(pid);
    }
    lastPayQuery += ' ORDER BY date_created DESC LIMIT 1';
    const [lastPayResult] = await pool.query(lastPayQuery, lastPayParams);
    
    const lastPaymentDate = lastPayResult.length > 0 
      ? new Date(lastPayResult[0].date_created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      : 'N/A';

    res.json({
      id: tenant.id,
      name: tenant.name,
      house_no: tenant.house_no,
      price: price,
      date_in: tenant.date_in,
      rent_started: new Date(tenant.date_in).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }),
      months: months,
      payable: payable,
      paid: paid,
      outstanding: payable - paid,
      last_payment: lastPaymentDate
    });

  } catch (error) {
    console.error('Error fetching tenant details:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Save tenant (Create / Update)
router.post('/', authenticateToken, async (req, res) => {
  const { id, firstname, lastname, middlename, email, contact, house_id, date_in } = req.body;

  if (!firstname || !lastname || !contact || !house_id || !date_in) {
    return res.status(400).json({ error: 'Required fields are missing' });
  }

  try {
    if (id) {
      // Update
      await pool.query(
        `UPDATE tenants 
         SET firstname = ?, lastname = ?, middlename = ?, email = ?, contact = ?, house_id = ?, date_in = ? 
         WHERE id = ?`,
        [firstname, lastname, middlename || '', email || '', contact, house_id, date_in, id]
      );
      res.json({ success: true, message: 'Tenant details updated successfully' });
    } else {
      // Insert
      const [result] = await pool.query(
        `INSERT INTO tenants (firstname, lastname, middlename, email, contact, house_id, date_in, status) 
         VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
        [firstname, lastname, middlename || '', email || '', contact, house_id, date_in]
      );
      res.json({ success: true, id: result.insertId, message: 'Tenant onboarded successfully' });
    }
  } catch (error) {
    console.error('Error saving tenant:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Soft delete tenant (set status = 0)
router.delete('/:id', authenticateToken, async (req, res) => {
  const { id } = req.params;

  try {
    await pool.query('UPDATE tenants SET status = 0 WHERE id = ?', [id]);
    res.json({ success: true, message: 'Tenant set to inactive' });
  } catch (error) {
    console.error('Error disabling tenant:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
