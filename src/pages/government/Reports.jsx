import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { SampleDataNote } from '../../components/common/PageStates';
import { useSchemes } from '../../context/SchemeContext';
import { sampleDistricts, samplePerformance } from '../../data/sampleDelivery';
import { downloadFile, toCsv } from '../../utils/download';

export default function GovReports() {
  const { schemes } = useSchemes();
  const [message, setMessage] = useState('');

  const reports = [
    {
      title: 'Scheme registry', detail: `Name, level, category and official link for all ${schemes.length} schemes.`, file: 'saarthi-schemes.csv',
      build: () => toCsv(['Code', 'Name', 'Level', 'State', 'Category', 'Official link'], schemes.map(s => [s.scheme_code, s.official_name, s.government_level, s.state, s.category, s.official_url]))
    },
    {
      title: 'District gaps', sample: true, detail: 'Eligible, reached and not reached, with the main cause.', file: 'saarthi-sample-districts.csv',
      build: () => toCsv(['Data type', 'District', 'State', 'Eligible', 'Reached', 'Not reached', 'Gap %', 'Main cause'], sampleDistricts.map(d => ['Sample', d.name, d.state, d.eligible, d.reached, d.unreached, d.gap, d.mainBlocker]))
    },
    {
      title: 'Scheme performance', sample: true, detail: 'Budget, money paid out, coverage and processing time.', file: 'saarthi-sample-performance.csv',
      build: () => toCsv(['Data type', 'Code', 'Name', 'Ministry', 'Budget (Cr)', 'Paid out (Cr)', 'Coverage %', 'Days', 'Target days', 'Satisfied %'], samplePerformance.map(s => ['Sample', s.code, s.name, s.ministry, s.budget, s.paid, s.coverage, s.days, s.target, s.rating]))
    }
  ];

  const download = report => {
    downloadFile(report.file, report.build(), 'text/csv;charset=utf-8');
    setMessage(`${report.file} downloaded.`);
  };

  return (
    <div>
      <h1 className="gov-page-title">Reports</h1>
      <p className="gov-page-subtitle">Download data as CSV files that open in any spreadsheet.</p>
      <SampleDataNote>District and performance reports hold sample data, and each row says so.</SampleDataNote>
      <p role="status" style={{ minHeight: '1.5em' }}>{message}</p>
      <div className="stack">
        {reports.map(r => (
          <section key={r.title} className="gov-card gov-head" style={{ margin: 0 }}>
            <div>
              <h2 className="gov-card-title" style={{ marginBottom: '2px' }}>{r.title}{r.sample && ' (sample)'}</h2>
              <div className="gov-muted">{r.detail}</div>
            </div>
            <button type="button" className="ops-btn ops-btn-primary" aria-label={`Download ${r.title}`} onClick={() => download(r)}><Download size={14} /> Download CSV</button>
          </section>
        ))}
      </div>
    </div>
  );
}
