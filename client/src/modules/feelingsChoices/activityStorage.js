const STORAGE_KEY = 'pendingActivityAttempts';

let syncing = false;

export function getPendingActivities() {
  return JSON.parse(
    localStorage.getItem(STORAGE_KEY) || '[]'
  );
}

export function saveActivityAttempt(student, mode, answers) {
  if (!student?.student_id) {
    throw new Error('No student selected');
  }

  const attempt = {
    attempt_id: crypto.randomUUID(),
    student_id: student.student_id,
    activity_type: mode,
    answers: answers,
    total_questions: answers.length,
    score: mode === 'feelings'
      ? answers.filter(answer => answer.correct).length
      : null,
    completed_at: new Date().toISOString()
  };

  const pendingActivities = getPendingActivities();

  pendingActivities.push(attempt);

  localStorage.setItem(
    STORAGE_KEY,
    JSON.stringify(pendingActivities)
  );

  window.dispatchEvent(new Event('feelingsActivitySaved'));

  return attempt;
}

export async function syncPendingActivities() {
  if (!navigator.onLine || syncing) return;

  syncing = true;

  try {
    const activities = getPendingActivities();

    for (const attempt of activities) {
      const response = await fetch(
        'http://localhost:5000/api/feelings-choices/attempts',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json'
          },
          body: JSON.stringify(attempt),
          signal: AbortSignal.timeout(10000)
        }
      );

      if (!response.ok) {
        console.warn(
          'Activity remains pending:', response.status
        );

        if (response.status >= 500) break;

        continue;
      }

      const remaining = getPendingActivities().filter(
        item => item.attempt_id !== attempt.attempt_id
      );

      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(remaining)
      );

      console.log('Activity synced successfully.');
    }

  } catch (error) {
    console.warn('Sync unavailable. Records kept locally.');
  } finally {
    syncing = false;
  }
}