const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

// GET /api/pbl — Aggregated PBL dashboard metrics
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { month, district, block } = req.query;

    let where = [];
    let params = {};

    if (month) {
      where.push('reporting_month = @month');
      params.month = month;
    }
    if (district) {
      where.push('district = @district');
      params.district = district;
    }
    if (block) {
      where.push('block = @block');
      params.block = block;
    }

    const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';

    // Summary KPIs
    const summary = db.prepare(`
      SELECT
        COUNT(*) as total_schools,
        SUM(CASE WHEN pbl_conducted = 'Yes' THEN 1 ELSE 0 END) as schools_conducting,
        SUM(CASE WHEN evidence_submitted = 'Yes' THEN 1 ELSE 0 END) as schools_with_evidence,
        SUM(total_enrollment) as total_enrollment,
        SUM(total_attendance) as total_attendance,
        ROUND(AVG(attendance_rate), 4) as avg_attendance_rate,
        SUM(CASE WHEN risk_status = 'On Track' THEN 1 ELSE 0 END) as on_track,
        SUM(CASE WHEN risk_status = 'Behind' THEN 1 ELSE 0 END) as behind,
        SUM(CASE WHEN risk_status = 'At Risk' THEN 1 ELSE 0 END) as at_risk,
        SUM(CASE WHEN risk_status = 'Critical' THEN 1 ELSE 0 END) as critical
      FROM pbl_responses ${whereClause}
    `).get(params);

    // Risk distribution
    const riskDistribution = db.prepare(`
      SELECT risk_status, COUNT(*) as count
      FROM pbl_responses ${whereClause}
      GROUP BY risk_status
      ORDER BY
        CASE risk_status
          WHEN 'On Track' THEN 1
          WHEN 'Behind' THEN 2
          WHEN 'At Risk' THEN 3
          WHEN 'Critical' THEN 4
        END
    `).all(params);

    // District-level breakdown
    const districtBreakdown = db.prepare(`
      SELECT
        district,
        COUNT(*) as total_schools,
        SUM(CASE WHEN pbl_conducted = 'Yes' THEN 1 ELSE 0 END) as schools_conducting,
        ROUND(AVG(attendance_rate), 4) as avg_attendance_rate,
        SUM(CASE WHEN risk_status = 'On Track' THEN 1 ELSE 0 END) as on_track,
        SUM(CASE WHEN risk_status = 'Behind' THEN 1 ELSE 0 END) as behind,
        SUM(CASE WHEN risk_status = 'At Risk' THEN 1 ELSE 0 END) as at_risk,
        SUM(CASE WHEN risk_status = 'Critical' THEN 1 ELSE 0 END) as critical
      FROM pbl_responses ${whereClause}
      GROUP BY district
      ORDER BY district
    `).all(params);

    // Monthly trends (all months)
    const monthlyTrends = db.prepare(`
      SELECT
        reporting_month,
        COUNT(*) as total_schools,
        SUM(CASE WHEN pbl_conducted = 'Yes' THEN 1 ELSE 0 END) as schools_conducting,
        ROUND(AVG(attendance_rate), 4) as avg_attendance_rate,
        SUM(CASE WHEN risk_status = 'On Track' THEN 1 ELSE 0 END) as on_track,
        SUM(CASE WHEN risk_status = 'Behind' THEN 1 ELSE 0 END) as behind,
        SUM(CASE WHEN risk_status = 'At Risk' THEN 1 ELSE 0 END) as at_risk,
        SUM(CASE WHEN risk_status = 'Critical' THEN 1 ELSE 0 END) as critical
      FROM pbl_responses
      GROUP BY reporting_month
      ORDER BY reporting_month
    `).all();

    res.json({
      summary,
      riskDistribution,
      districtBreakdown,
      monthlyTrends,
    });
  } catch (err) {
    console.error('Error in /api/pbl:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/pbl/filters — Available filter values
router.get('/filters', (req, res) => {
  try {
    const db = getDb();

    const months = db.prepare('SELECT DISTINCT reporting_month FROM pbl_responses ORDER BY reporting_month').all();
    const districts = db.prepare('SELECT DISTINCT district FROM pbl_responses ORDER BY district').all();
    const blocks = db.prepare('SELECT DISTINCT block FROM pbl_responses ORDER BY block').all();

    res.json({
      months: months.map((m) => m.reporting_month),
      districts: districts.map((d) => d.district),
      blocks: blocks.map((b) => b.block),
    });
  } catch (err) {
    console.error('Error in /api/pbl/filters:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/pbl/schools — Individual school-level data
router.get('/schools', (req, res) => {
  try {
    const db = getDb();
    const { month, district, block, risk_status, limit = 50, offset = 0 } = req.query;

    let where = [];
    let params = {};

    if (month) { where.push('reporting_month = @month'); params.month = month; }
    if (district) { where.push('district = @district'); params.district = district; }
    if (block) { where.push('block = @block'); params.block = block; }
    if (risk_status) { where.push('risk_status = @risk_status'); params.risk_status = risk_status; }

    const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';

    params.limit = parseInt(limit);
    params.offset = parseInt(offset);

    const schools = db.prepare(`
      SELECT * FROM pbl_responses ${whereClause}
      ORDER BY attendance_rate DESC
      LIMIT @limit OFFSET @offset
    `).all(params);

    const total = db.prepare(`SELECT COUNT(*) as count FROM pbl_responses ${whereClause}`).get(
      Object.fromEntries(Object.entries(params).filter(([k]) => !['limit', 'offset'].includes(k)))
    );

    res.json({ schools, total: total.count });
  } catch (err) {
    console.error('Error in /api/pbl/schools:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
