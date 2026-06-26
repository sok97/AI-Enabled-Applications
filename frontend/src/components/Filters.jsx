import { useEffect, useState } from 'react';

export default function Filters({ filters, onFilterChange }) {
  const [options, setOptions] = useState({ months: [], districts: [], blocks: [] });

  useEffect(() => {
    fetch('/api/pbl/filters')
      .then((res) => res.json())
      .then((data) => setOptions(data))
      .catch((err) => console.error('Error fetching filters:', err));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    onFilterChange({ ...filters, [name]: value });
  };

  const handleReset = () => {
    onFilterChange({ month: '', district: '', block: '' });
  };

  return (
    <div className="filters-bar animate-in">
      <div className="filter-group">
        <label>Reporting Month</label>
        <select name="month" value={filters.month} onChange={handleChange}>
          <option value="">All Months</option>
          {options.months.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label>District</label>
        <select name="district" value={filters.district} onChange={handleChange}>
          <option value="">All Districts</option>
          {options.districts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
      </div>

      <div className="filter-group">
        <label>Block</label>
        <select name="block" value={filters.block} onChange={handleChange}>
          <option value="">All Blocks</option>
          {options.blocks
            .filter((b) => !filters.district || b.startsWith(filters.district))
            .map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
        </select>
      </div>

      <button className="filter-reset-btn" onClick={handleReset}>
        Reset Filters
      </button>
    </div>
  );
}
