'use client';

import { CSSProperties } from 'react';
import { Button } from './ui';

/**
 * Utility to filter any date against the provided start/end string (YYYY-MM-DD)
 */
export function filterByDateRange(itemDate: string | Date | undefined, start: string, end: string) {
  if (!start && !end) return true;
  if (!itemDate) return false;
  
  const d = new Date(itemDate);
  if (isNaN(d.getTime())) return false; // invalid date
  d.setHours(0, 0, 0, 0);
  
  if (start && end) {
    const s = new Date(start); s.setHours(0,0,0,0);
    const e = new Date(end); e.setHours(23,59,59,999);
    return d >= s && d <= e;
  }
  if (start) {
    // Only 'From' is selected: filter strictly for this specific date
    const s = new Date(start); s.setHours(0,0,0,0);
    const sEnd = new Date(start); sEnd.setHours(23,59,59,999);
    return d >= s && d <= sEnd;
  }
  if (end) {
    const e = new Date(end); e.setHours(23,59,59,999);
    return d <= e;
  }
  return true;
}

interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onStartDateChange: (val: string) => void;
  onEndDateChange: (val: string) => void;
  style?: CSSProperties;
}

function DateInput({ value, onChange }: { value: string, onChange: (val: string) => void }) {
  const parts = value.split('-');
  const displayValue = parts.length === 3 ? `${parts[2]}/${parts[1]}/${parts[0]}` : '';

  return (
    <div style={{ position: 'relative', display: 'inline-flex', alignItems: 'center' }}>
      <div style={{ 
        background: 'var(--bg2)', border: '1px solid var(--border)', 
        borderRadius: 6, padding: '6px 10px', color: displayValue ? 'var(--text)' : 'var(--text3)', 
        fontSize: 13, minWidth: 105, display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        boxShadow: '0 1px 2px rgba(0,0,0,0.02)'
      }}>
        <span style={{ whiteSpace: 'nowrap' }}>{displayValue || 'Select date'}</span>
        <span style={{ fontSize: 9, opacity: 0.4, marginLeft: 6 }}>▼</span>
      </div>
      <input 
        type="date"
        value={value}
        onClick={(e) => {
          try {
            if ('showPicker' in HTMLInputElement.prototype) {
              (e.target as HTMLInputElement).showPicker();
            }
          } catch (err) {}
        }}
        onChange={e => onChange(e.target.value)}
        style={{
          position: 'absolute', top: 0, left: 0, width: '100%', height: '100%',
          opacity: 0, cursor: 'pointer', boxSizing: 'border-box'
        }}
      />
    </div>
  );
}

export function DateRangeFilter({ startDate, endDate, onStartDateChange, onEndDateChange, style }: DateRangeFilterProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 8, ...style }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
        <DateInput value={startDate} onChange={onStartDateChange} />
        <span style={{ color: 'var(--text3)', fontSize: 12 }}>→</span>
        <DateInput value={endDate} onChange={onEndDateChange} />
      </div>
      {(startDate || endDate) && (
        <Button variant="ghost" size="sm" onClick={() => { onStartDateChange(''); onEndDateChange(''); }} style={{ padding: '4px 8px', fontSize: 12, color: 'var(--red)', background: 'var(--red-dim)' }}>
          Clear
        </Button>
      )}
    </div>
  );
}
