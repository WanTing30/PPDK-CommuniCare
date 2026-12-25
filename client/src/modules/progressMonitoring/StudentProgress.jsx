import { useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import PageLayout from './PageLayout';
import MetricCard from './MetricCard';
import HistoryList from './HistoryList';
import NotesCard from './NotesCard';
import useProgressData from './useProgressData';
import { downloadReport } from './progressApi';
import { formatDay } from './format';

export default function StudentProgress() {
  const { studentId } = useParams();
  const [params, setParams] = useSearchParams();
  const days = Number(params.get('days')) || 30;
  const state = useProgressData(`/students/${studentId}/summary?days=${days}`);
  const [report, setReport] = useState({ busy: false, message: '' });
  const { student, range, metrics } = state.data || {};

  const handleDownload = async () => {
    setReport({ busy: true, message: '' });
    try {
      await downloadReport(student, days);
      setReport({ busy: false, message: 'Report downloaded.' });
    } catch {
      setReport({ busy: false, message: 'The report could not be created. Check the connection and try again.' });
    }
  };

  return (
    <PageLayout
      title={student?.name || 'Student progress'}
      subtitle={student
        ? `Age ${student.age ?? '–'} • ${student.communication_level} • ${formatDay(range.from)} to ${formatDay(range.to)}`
        : ''}
      back={{ to: `/teacher/progress?days=${days}`, label: 'All students' }}
      days={days}
      onDaysChange={(value) => {
        setParams({ days: value }, { replace: true });
        setReport({ busy: false, message: '' });
      }}
      state={state}
      actions={student && (
        <div className="pm-actions">
          <span className="pm-muted" role="status">{report.message}</span>
          <button className="pm-btn pm-btn-primary" disabled={report.busy} onClick={handleDownload}>
            {report.busy ? 'Creating report…' : 'Download PDF report'}
          </button>
        </div>
      )}
    >
      <NotesCard key={studentId} studentId={studentId} days={days} />
      {metrics?.map((metric) => <MetricCard key={metric.key} metric={metric} />)}
      <HistoryList key={`${studentId}-${days}`} studentId={studentId} days={days} />
    </PageLayout>
  );
}