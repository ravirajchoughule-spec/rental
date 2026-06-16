import express from 'express';
import pool from '../config/db.js';
import { authenticateToken } from '../middleware/auth.js';

const router = express.Router();

// Get dashboard statistics
router.get('/stats', authenticateToken, async (req, res) => {
  try {
    const [[{ count: totalHouses }]] = await pool.query('SELECT count(*) as count FROM houses');
    const [[{ count: totalTenants }]] = await pool.query('SELECT count(*) as count FROM tenants WHERE status = 1');
    const [[{ count: totalCategories }]] = await pool.query('SELECT count(*) as count FROM categories');
    const [[{ count: totalUsers }]] = await pool.query('SELECT count(*) as count FROM users');

    // Payments today
    const [[{ paid: paymentsToday }]] = await pool.query(
      'SELECT SUM(amount) as paid FROM payments WHERE DATE(date_created) = CURRENT_DATE()'
    );

    // Payments this month
    const [[{ paid: paymentsThisMonth }]] = await pool.query(
      "SELECT SUM(amount) as paid FROM payments WHERE DATE_FORMAT(date_created, '%Y-%m') = DATE_FORMAT(CURRENT_DATE(), '%Y-%m')"
    );

    // Category booking trend data (number of active tenants occupying houses of each category)
    const [trendData] = await pool.query(
      `SELECT c.name as category, COUNT(t.id) as bookings 
       FROM categories c 
       LEFT JOIN houses h ON h.category_id = c.id 
       LEFT JOIN tenants t ON t.house_id = h.id AND t.status = 1 
       GROUP BY c.id, c.name`
    );

    res.json({
      stats: {
        totalHouses,
        totalTenants,
        totalCategories,
        totalUsers,
        paymentsToday: paymentsToday || 0,
        paymentsThisMonth: paymentsThisMonth || 0
      },
      trend: trendData
    });

  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    res.status(500).json({ error: 'Database error' });
  }
});

export default router;
