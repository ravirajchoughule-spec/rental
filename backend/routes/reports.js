import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get Outstanding Balances Report
router.get('/balance', authenticateToken, async (req, res) => {
  try {
    const [tenants] = await pool.query(
      `SELECT t.*, concat(t.lastname, ', ', t.firstname, ' ', t.middlename) as name, h.house_no, h.price 
       FROM tenants t 
       INNER JOIN houses h ON h.id = t.house_id 
       WHERE t.status = 1 
       ORDER BY h.house_no DESC`
    );

    const reportData = [];
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    for (const tenant of tenants) {
      // Calculate months of stay
      const dateIn = new Date(tenant.date_in);
      dateIn.setHours(23, 59, 59, 999);
      const diffTime = Math.abs(today - dateIn);
      const months = Math.floor(diffTime / (30 * 24 * 60 * 60 * 1000));

      const price = tenant.price;
      const payable = price * months;

      // Get total paid amount
      const [paidResult] = await pool.query(
        'SELECT SUM(amount) as paid FROM payments WHERE tenant_id = ?',
        [tenant.id]
      );
      const paid = paidResult[0].paid || 0;

      // Get last payment date
      const [lastPayResult] = await pool.query(
        'SELECT date_created FROM payments WHERE tenant_id = ? ORDER BY date_created DESC LIMIT 1',
        [tenant.id]
      );
      
      const lastPayment = lastPayResult.length > 0 
        ? new Date(lastPayResult[0].date_created).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
        : 'N/A';

      reportData.push({
        id: tenant.id,
        name: tenant.name,
        house_no: tenant.house_no,
        price: price,
        months: months,
        payable: payable,
        paid: paid,
        outstanding: payable - paid,
        last_payment: lastPayment
      });
    }

    res.json(reportData);
  } catch (error) {
    console.error('Error generating balance report:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

// Get Monthly Payments Report
router.get('/payments', authenticateToken, async (req, res) => {
  const { month_of } = req.query; // Format: YYYY-MM
  
  if (!month_of) {
    return res.status(400).json({ error: 'month_of parameter (YYYY-MM) is required' });
  }

  try {
    const [payments] = await pool.query(
      `SELECT p.*, concat(t.lastname, ', ', t.firstname, ' ', t.middlename) as name, h.house_no 
       FROM payments p 
       INNER JOIN tenants t ON t.id = p.tenant_id 
       INNER JOIN houses h ON h.id = t.house_id 
       WHERE date_format(p.date_created, '%Y-%m') = ? 
       ORDER BY p.date_created ASC`,
      [month_of]
    );

    res.json(payments);
  } catch (error) {
    console.error('Error generating payment report:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
