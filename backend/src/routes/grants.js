const express = require('express');
const { getDb } = require('../db');

const router = express.Router();

// GET /api/grants — Grant utilization and performance overview
router.get('/', (req, res) => {
  try {
    const db = getDb();
    const { grant_id, month } = req.query;

    let where = [];
    let params = {};
    if (grant_id) { where.push('grant_id = @grant_id'); params.grant_id = grant_id; }
    if (month) { where.push('reporting_month = @month'); params.month = month; }
    const whereClause = where.length > 0 ? 'WHERE ' + where.join(' AND ') : '';

    // Grant profiles
    const profiles = db.prepare(`
      SELECT DISTINCT grant_id, donor, grant_name, period_start, period_end, covered_districts
      FROM grant_profile
      ${grant_id ? 'WHERE grant_id = @grant_id' : ''}
    `).all(grant_id ? { grant_id } : {});

    // Finance summary per grant per month
    const finance = db.prepare(`
      SELECT grant_id, reporting_month, budget_line,
        approved_budget_units, monthly_utilized_units,
        cumulative_utilized_units, cumulative_utilization_rate, finance_note
      FROM grant_profile ${whereClause}
      ORDER BY grant_id, reporting_month, budget_line
    `).all(params);

    // Performance KPIs
    const performance = db.prepare(`
      SELECT grant_id, reporting_month, kpi_area, kpi_name,
        target_value, actual_value, achievement_rate, performance_flag, narrative_snippet
      FROM grant_performance ${whereClause}
      ORDER BY grant_id, reporting_month, kpi_area
    `).all(params);

    // Evidence
    const evidence = db.prepare(`
      SELECT grant_id, reporting_month, evidence_type, title,
        file_ref, description, linked_kpi, district
      FROM evidence_media ${grant_id ? 'WHERE grant_id = @grant_id' : ''}
      ORDER BY grant_id, reporting_month
    `).all(grant_id ? { grant_id } : {});

    res.json({ profiles, finance, performance, evidence });
  } catch (err) {
    console.error('Error in /api/grants:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/grants/filters
router.get('/filters', (req, res) => {
  try {
    const db = getDb();
    const grants = db.prepare('SELECT DISTINCT grant_id, grant_name, donor FROM grant_profile ORDER BY grant_id').all();
    const months = db.prepare('SELECT DISTINCT reporting_month FROM grant_profile ORDER BY reporting_month').all();

    res.json({
      grants: grants.filter((g, i, arr) => arr.findIndex((x) => x.grant_id === g.grant_id) === i),
      months: months.map((m) => m.reporting_month),
    });
  } catch (err) {
    console.error('Error in /api/grants/filters:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/grants/generate-report — Mock narrative report generator
router.post('/generate-report', (req, res) => {
  try {
    const db = getDb();
    const { grant_id, month } = req.body;

    if (!grant_id) {
      return res.status(400).json({ error: 'grant_id is required' });
    }

    // Gather facts
    const profile = db.prepare(`
      SELECT DISTINCT grant_id, donor, grant_name, period_start, period_end, covered_districts
      FROM grant_profile WHERE grant_id = ?
    `).get(grant_id);

    if (!profile) {
      return res.status(404).json({ error: 'Grant not found' });
    }

    const monthFilter = month || '2025-09'; // default to latest

    const finance = db.prepare(`
      SELECT budget_line, approved_budget_units, cumulative_utilized_units, cumulative_utilization_rate
      FROM grant_profile WHERE grant_id = ? AND reporting_month = ?
      ORDER BY budget_line
    `).all(grant_id, monthFilter);

    const kpis = db.prepare(`
      SELECT kpi_area, kpi_name, target_value, actual_value, achievement_rate, performance_flag, narrative_snippet
      FROM grant_performance WHERE grant_id = ? AND reporting_month = ?
    `).all(grant_id, monthFilter);

    const evidenceList = db.prepare(`
      SELECT evidence_type, title, description, linked_kpi, district
      FROM evidence_media WHERE grant_id = ? AND reporting_month = ?
    `).all(grant_id, monthFilter);

    // Calculate overall utilization
    const totalApproved = finance.reduce((s, f) => s + f.approved_budget_units, 0);
    const totalUtilized = finance.reduce((s, f) => s + f.cumulative_utilized_units, 0);
    const overallUtilization = totalApproved > 0 ? (totalUtilized / totalApproved * 100).toFixed(1) : 0;

    // Build narrative sections
    const sections = [];

    // Executive Summary
    sections.push({
      heading: 'Executive Summary',
      content: `This report covers the ${profile.grant_name} funded by ${profile.donor}, ` +
        `for the period ${profile.period_start} to ${profile.period_end}. ` +
        `The grant operates across the following districts: ${profile.covered_districts.replace(/;/g, ',')}. ` +
        `As of ${monthFilter}, overall budget utilization stands at ${overallUtilization}%.`,
      facts: [
        { label: 'Grant', value: profile.grant_name },
        { label: 'Donor', value: profile.donor },
        { label: 'Period', value: `${profile.period_start} to ${profile.period_end}` },
        { label: 'Overall Utilization', value: `${overallUtilization}%` },
      ],
    });

    // Financial Utilization
    const financeLines = finance.map(
      (f) => `  • ${f.budget_line}: ${f.cumulative_utilized_units} of ${f.approved_budget_units} units utilized (${(f.cumulative_utilization_rate * 100).toFixed(1)}%)`
    );
    sections.push({
      heading: 'Financial Utilization',
      content: `Budget utilization across line items for ${monthFilter}:\n${financeLines.join('\n')}`,
      facts: finance.map((f) => ({
        label: f.budget_line,
        value: `${(f.cumulative_utilization_rate * 100).toFixed(1)}% utilized`,
      })),
    });

    // Program Performance
    const onTrackKpis = kpis.filter((k) => k.performance_flag === 'On Track' || k.achievement_rate >= 0.75);
    const laggingKpis = kpis.filter((k) => k.performance_flag !== 'On Track' && k.achievement_rate < 0.75);

    let perfContent = '';
    if (onTrackKpis.length > 0) {
      perfContent += `Strong performance areas:\n${onTrackKpis.map((k) => `  • ${k.kpi_name} (${k.kpi_area}): achieved ${(k.achievement_rate * 100).toFixed(1)}% of target`).join('\n')}\n\n`;
    }
    if (laggingKpis.length > 0) {
      perfContent += `Areas needing attention:\n${laggingKpis.map((k) => `  • ${k.kpi_name} (${k.kpi_area}): achieved ${(k.achievement_rate * 100).toFixed(1)}% of target — ${k.narrative_snippet}`).join('\n')}`;
    }
    if (kpis.length === 0) {
      perfContent = 'No KPI data available for this period.';
    }

    sections.push({
      heading: 'Program Performance',
      content: perfContent,
      facts: kpis.map((k) => ({
        label: k.kpi_name,
        value: `${(k.achievement_rate * 100).toFixed(1)}% — ${k.performance_flag}`,
      })),
    });

    // Evidence & Documentation
    if (evidenceList.length > 0) {
      const evidenceContent = evidenceList.map(
        (e) => `  • [${e.evidence_type}] ${e.title}: ${e.description} (District: ${e.district}, KPI: ${e.linked_kpi})`
      ).join('\n');
      sections.push({
        heading: 'Evidence & Documentation',
        content: `${evidenceList.length} evidence items documented:\n${evidenceContent}`,
        facts: evidenceList.map((e) => ({
          label: e.title,
          value: `${e.evidence_type} — ${e.district}`,
        })),
      });
    }

    res.json({
      grant: profile,
      reportingMonth: monthFilter,
      sections,
      generatedAt: new Date().toISOString(),
      method: 'rule-based',
    });
  } catch (err) {
    console.error('Error in /api/grants/generate-report:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
});

module.exports = router;
