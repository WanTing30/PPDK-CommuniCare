import { useEffect } from 'react';
import { syncPendingActivities } from './activityStorage';

export default function FeelingsChoicesSync() {
  useEffect(() => {

    syncPendingActivities();

    window.addEventListener(
      'online',
      syncPendingActivities
    );

    window.addEventListener(
      'feelingsActivitySaved',
      syncPendingActivities
    );

    const timer = setInterval(
      syncPendingActivities,
      30000
    );

    return () => {
      window.removeEventListener(
        'online',
        syncPendingActivities
      );

      window.removeEventListener(
        'feelingsActivitySaved',
        syncPendingActivities
      );

      clearInterval(timer);
    };

  }, []);

  return null;
}