import { Link, useSearchParams } from 'react-router-dom';
import PageLayout from './PageLayout';
import useProgressData from './useProgressData';
import { formatDate } from './format';

const sum = (students, key) => students.reduce((total, student) => total + student[key], 0);

export default function TeacherDashboard() {
  const [params, setParams] = useSearchParams();
  const days = Number(params.get('days')) || 30;
  const state = useProgressData(`/overview?days=${days}`);
  const students = state.data?.students || [];

  return (
    <PageLayout
      title="Progress Monitoring"
      subtitle="See how your students communicate and take part"
      back={{ to: '/teacher/profiles', label: 'Student Profiles' }}
      days={days}
      onDaysChange={(value) => setParams({ days: value }, { replace: true })}
      state={state}
    >
      <section className="pm-card">
        <h2>Class overview</h2>
        <dl className="pm-stats">
          <div>
            <dt>Students active</dt>
            <dd>{students.filter((s) => s.active_days > 0).length} of {students.length}</dd>
          </div>
          <div><dt>Symbols selected</dt><dd>{sum(students, 'selections')}</dd></div>
          <div><dt>Activities completed</dt><dd>{sum(students, 'activities')}</dd></div>
        </dl>
      </section>

      <section className="pm-card">
        <h2>Students</h2>
        {students.length === 0 ? (
          <p className="pm-muted">
            No students are linked to your account. Only students created with your own login appear
            here, to protect their privacy.
          </p>
        ) : (
          <div className="pm-scroll">
            <table className="pm-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Active days</th>
                  <th>Symbols</th>
                  <th>Activities</th>
                  <th>Most selected</th>
                  <th>Last active</th>
                  <th><span className="pm-hidden">Open</span></th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => (
                  <tr key={student.student_id}>
                    <td>
                      <strong>{student.name}</strong>
                      <small>{student.communication_level}</small>
                    </td>
                    <td>{student.active_days}</td>
                    <td>{student.selections}</td>
                    <td>{student.activities}</td>
                    <td>{student.top_symbol || '–'}</td>
                    <td>{student.last_active ? formatDate(student.last_active) : 'Not yet'}</td>
                    <td>
                      <Link
                        className="pm-btn pm-btn-primary"
                        to={`/teacher/progress/${student.student_id}?days=${days}`}
                        aria-label={`View progress of ${student.name}`}
                      >
                        View progress
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </PageLayout>
  );
}