const fs = require('fs');
const path = require('path');
const { parse } = require('csv-parse/sync');
const { getDb, initSchema } = require('./db');

const DATA_DIR = path.join(__dirname, '..', '..', '02_Primary_PBL_Data', 'csv_exports');
const GRANT_DIR = path.join(__dirname, '..', '..', '03_Grant_Reporting_Evidence', 'csv');

function seedPblData() {
  const db = getDb();
  const files = [
    'PBL_School_Response_Data_July_2025.csv',
    'PBL_School_Response_Data_August_2025.csv',
    'PBL_School_Response_Data_September_2025.csv',
  ];

  const insert = db.prepare(`
    INSERT INTO pbl_responses (
      reporting_month, timestamp, school_name, school_code, district, block,
      pbl_conducted, evidence_submitted, classes_conducted, subject,
      class6_enrolled, class6_science_attendance, class6_math_attendance,
      class7_enrolled, class7_science_attendance, class7_math_attendance,
      class8_enrolled, class8_science_attendance, class8_math_attendance,
      total_enrollment, total_attendance, attendance_rate, risk_status
    ) VALUES (
      @reporting_month, @timestamp, @school_name, @school_code, @district, @block,
      @pbl_conducted, @evidence_submitted, @classes_conducted, @subject,
      @class6_enrolled, @class6_science_attendance, @class6_math_attendance,
      @class7_enrolled, @class7_science_attendance, @class7_math_attendance,
      @class8_enrolled, @class8_science_attendance, @class8_math_attendance,
      @total_enrollment, @total_attendance, @attendance_rate, @risk_status
    )
  `);

  const insertMany = db.transaction((rows) => {
    for (const row of rows) {
      insert.run(row);
    }
  });

  for (const file of files) {
    const filePath = path.join(DATA_DIR, file);
    console.log(`Reading ${file}...`);
    const content = fs.readFileSync(filePath, 'utf-8');
    const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

    const mapped = records.map((r) => ({
      reporting_month: r['Reporting Month'] || '',
      timestamp: r['Timestamp'] || '',
      school_name: r['What is the name of your school?'] || '',
      school_code: r["What is your school's synthetic school code?"] || '',
      district: r['What is the name of your district?'] || '',
      block: r['Block Details'] || '',
      pbl_conducted: r['Was the PBL project conducted in your school this month?'] || '',
      evidence_submitted: r['Was evidence submitted for the completed PBL project?'] || '',
      classes_conducted: r['In which class/classes did you conduct the PBL project?'] || '',
      subject: r['Which subject do you teach?'] || '',
      class6_enrolled: parseInt(r['Total number of students enrolled in Class 6, including all sections']) || 0,
      class6_science_attendance: parseInt(r['Average student attendance during the Class 6 PBL Science session. If you did not teach Science in Class 6, enter 0.']) || 0,
      class6_math_attendance: parseInt(r['Average student attendance during the Class 6 PBL Math session. If you did not teach Math in Class 6, enter 0.']) || 0,
      class7_enrolled: parseInt(r['Total number of students enrolled in Class 7, including all sections']) || 0,
      class7_science_attendance: parseInt(r['Average student attendance during the Class 7 PBL Science session. If you did not teach Science in Class 7, enter 0.']) || 0,
      class7_math_attendance: parseInt(r['Average student attendance during the Class 7 PBL Math session. If you did not teach Math in Class 7, enter 0.']) || 0,
      class8_enrolled: parseInt(r['Total number of students enrolled in Class 8, including all sections']) || 0,
      class8_science_attendance: parseInt(r['Average student attendance during the Class 8 PBL Science session. If you did not teach Science in Class 8, enter 0.']) || 0,
      class8_math_attendance: parseInt(r['Average student attendance during the Class 8 PBL Math session. If you did not teach Math in Class 8, enter 0.']) || 0,
      total_enrollment: parseInt(r['Derived: Total enrollment across Classes 6-8']) || 0,
      total_attendance: parseInt(r['Derived: Total attendance across PBL Science and Math sessions']) || 0,
      attendance_rate: parseFloat(r['Derived: Overall PBL attendance rate']) || 0,
      risk_status: r['Derived: Risk status'] || '',
    }));

    console.log(`  Inserting ${mapped.length} records from ${file}...`);
    insertMany(mapped);
  }

  console.log('PBL data seeded successfully.');
}

function seedGrantProfile() {
  const db = getDb();
  const filePath = path.join(GRANT_DIR, '01_Grant_Profile_and_Finance.csv');
  console.log('Reading Grant Profile and Finance...');
  const content = fs.readFileSync(filePath, 'utf-8');
  const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

  const insert = db.prepare(`
    INSERT INTO grant_profile (
      grant_id, donor, grant_name, period_start, period_end, covered_districts,
      reporting_month, budget_line, approved_budget_units, monthly_utilized_units,
      cumulative_utilized_units, cumulative_utilization_rate, finance_note
    ) VALUES (
      @grant_id, @donor, @grant_name, @period_start, @period_end, @covered_districts,
      @reporting_month, @budget_line, @approved_budget_units, @monthly_utilized_units,
      @cumulative_utilized_units, @cumulative_utilization_rate, @finance_note
    )
  `);

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insert.run(row);
  });

  const mapped = records.map((r) => ({
    grant_id: r.grant_id || '',
    donor: r.donor || '',
    grant_name: r.grant_name || '',
    period_start: r.period_start || '',
    period_end: r.period_end || '',
    covered_districts: r.covered_districts || '',
    reporting_month: r.reporting_month || '',
    budget_line: r.budget_line || '',
    approved_budget_units: parseFloat(r.approved_budget_units) || 0,
    monthly_utilized_units: parseFloat(r.monthly_utilized_units) || 0,
    cumulative_utilized_units: parseFloat(r.cumulative_utilized_units) || 0,
    cumulative_utilization_rate: parseFloat(r.cumulative_utilization_rate) || 0,
    finance_note: r.finance_note || '',
  }));

  console.log(`  Inserting ${mapped.length} grant profile records...`);
  insertMany(mapped);
  console.log('Grant profile data seeded successfully.');
}

function seedGrantPerformance() {
  const db = getDb();
  const filePath = path.join(GRANT_DIR, '02_Grant_Performance_and_Report_Material.csv');
  console.log('Reading Grant Performance...');
  const content = fs.readFileSync(filePath, 'utf-8');
  const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

  const insert = db.prepare(`
    INSERT INTO grant_performance (
      grant_id, reporting_month, kpi_area, kpi_name, target_value, actual_value,
      achievement_rate, performance_flag, narrative_snippet
    ) VALUES (
      @grant_id, @reporting_month, @kpi_area, @kpi_name, @target_value, @actual_value,
      @achievement_rate, @performance_flag, @narrative_snippet
    )
  `);

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insert.run(row);
  });

  const mapped = records.map((r) => ({
    grant_id: r.grant_id || '',
    reporting_month: r.reporting_month || '',
    kpi_area: r.kpi_area || '',
    kpi_name: r.kpi_name || '',
    target_value: parseFloat(r.target_value) || 0,
    actual_value: parseFloat(r.actual_value) || 0,
    achievement_rate: parseFloat(r.achievement_rate) || 0,
    performance_flag: r.performance_flag || '',
    narrative_snippet: r.narrative_snippet || '',
  }));

  console.log(`  Inserting ${mapped.length} grant performance records...`);
  insertMany(mapped);
  console.log('Grant performance data seeded successfully.');
}

function seedEvidenceMedia() {
  const db = getDb();
  const filePath = path.join(GRANT_DIR, '03_Evidence_and_Media_Index.csv');
  console.log('Reading Evidence and Media Index...');
  const content = fs.readFileSync(filePath, 'utf-8');
  const records = parse(content, { columns: true, skip_empty_lines: true, trim: true });

  const insert = db.prepare(`
    INSERT INTO evidence_media (
      grant_id, reporting_month, evidence_type, title, file_ref, description,
      linked_kpi, district
    ) VALUES (
      @grant_id, @reporting_month, @evidence_type, @title, @file_ref, @description,
      @linked_kpi, @district
    )
  `);

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insert.run(row);
  });

  const mapped = records.map((r) => ({
    grant_id: r.grant_id || '',
    reporting_month: r.reporting_month || '',
    evidence_type: r.evidence_type || '',
    title: r.title || '',
    file_ref: r.file_ref || '',
    description: r.description || '',
    linked_kpi: r.linked_kpi || '',
    district: r.district || '',
  }));

  console.log(`  Inserting ${mapped.length} evidence/media records...`);
  insertMany(mapped);
  console.log('Evidence/media data seeded successfully.');
}

function run() {
  // Ensure data directory exists
  const dataDir = path.join(__dirname, '..', 'data');
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  initSchema();
  seedPblData();
  seedGrantProfile();
  seedGrantPerformance();
  seedEvidenceMedia();
  console.log('\n✅ All data seeded successfully!');
}

run();
