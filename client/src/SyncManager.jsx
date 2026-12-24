
import { useEffect, useRef } from 'react';

export default function SyncManager() {
  const syncingRef = useRef(false);

  const syncPendingSessions = async () => {
    if (!navigator.onLine) return;

    const pendingSessions = JSON.parse(
      localStorage.getItem('pendingSessions') || '[]'
    );

for (const session of pendingSessions) {
  try {
    console.log('Syncing pending session:', session);
    console.log('Trying to sync session:', session);
    const response = await fetch(
      `http://localhost:5000/api/communication-board/sessions/${session.session_id}/end`,
      {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          end_time: session.end_time
        })
      }
    );
    console.log('PATCH response:', response.status);
console.log('PATCH response body:', await response.clone().text());

    console.log('Session sync response:', response.status);

    if (!response.ok) {
      throw new Error('Failed to sync session ending');
    }

        if (!response.ok) {
          throw new Error('Failed to sync session ending');
        }

        const remaining = JSON.parse(
          localStorage.getItem('pendingSessions') || '[]'
        );

        localStorage.setItem(
          'pendingSessions',
          JSON.stringify(
            remaining.filter(
              item => item.session_id !== session.session_id
            )
          )
        );

        console.log('Session ending synced:', session.session_id);
      } catch (error) {
        console.error('Session sync error:', error);
      }
    }
  };


const syncPendingSelections = async () => {
  if (!navigator.onLine) return;

  const pendingSelections = JSON.parse(
    localStorage.getItem('pendingSelections') || '[]'
  );

  if (pendingSelections.length === 0) return;

  // Group by student AND original session ID
  const groups = new Map();

  for (const selection of pendingSelections) {
    const key = `${selection.student_id}_${selection.session_id ?? 'new'}`;

    if (!groups.has(key)) {
      groups.set(key, []);
    }

    groups.get(key).push(selection);
  }

  for (const selections of groups.values()) {
    try {
      const firstSelection = selections[0];
      let sessionId = firstSelection.session_id;

      // Only create a new session if no original session ID exists
      if (!sessionId) {
        const sessionResponse = await fetch(
          'http://localhost:5000/api/communication-board/sessions',
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              student_id: Number(firstSelection.student_id)
            })
          }
        );

        if (!sessionResponse.ok) {
          throw new Error('Failed to create session for syncing');
        }

        const sessionData = await sessionResponse.json();
        sessionId = sessionData.session_id;
      }

      // Save selections under the correct session
      for (const selection of selections) {
        const response = await fetch(
          `http://localhost:5000/api/communication-board/sessions/${sessionId}/selections`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              symbol_id: selection.symbol_id
            })
          }
        );

        if (!response.ok) {
          throw new Error(
            `Failed to sync selection ${selection.queue_id}`
          );
        }

        // Remove only successfully synced selections
        const remaining = JSON.parse(
          localStorage.getItem('pendingSelections') || '[]'
        );

        localStorage.setItem(
          'pendingSelections',
          JSON.stringify(
            remaining.filter(
              item => item.queue_id !== selection.queue_id
            )
          )
        );

        console.log('Selection synced:', selection);
      }
    } catch (error) {
      console.error('Selection sync error:', error);
    }
  }
};

const syncPendingFavourites = async () => {
  if (!navigator.onLine) return;

  const pendingFavourites = JSON.parse(
    localStorage.getItem('pendingFavourites') || '[]'
  );

  if (pendingFavourites.length === 0) return;

  for (const favourite of pendingFavourites) {
    try {
      console.log('Syncing favourite:', favourite);

      const response = await fetch(
        favourite.is_favourite
          ? 'http://localhost:5000/api/communication-board/favourites'
          : `http://localhost:5000/api/communication-board/favourites/${favourite.student_id}/${favourite.symbol_id}`,
        {
          method: favourite.is_favourite ? 'PUT' : 'DELETE',
          headers: {
            'Content-Type': 'application/json'
          },
          ...(favourite.is_favourite && {
            body: JSON.stringify({
              student_id: Number(favourite.student_id),
              symbol_id: Number(favourite.symbol_id)
            })
          })
        }
      );

      if (!response.ok) {
        throw new Error('Failed to sync favourite');
      }

      // Remove successfully synced item from queue
      const remaining = JSON.parse(
        localStorage.getItem('pendingFavourites') || '[]'
      );

      localStorage.setItem(
        'pendingFavourites',
        JSON.stringify(
          remaining.filter(
            item => item.queue_id !== favourite.queue_id
          )
        )
      );

      console.log('Favourite synced successfully:', favourite);

    } catch (error) {
      console.error('Favourite sync error:', error);
    }
  }
};

  const syncAll = async () => {
    console.log('GLOBAL SYNC STARTED');
    if (!navigator.onLine || syncingRef.current) return;

    syncingRef.current = true;

    try {
        await syncPendingSelections();
        await syncPendingSessions();
        await syncPendingFavourites();
    } finally {
      syncingRef.current = false;
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      console.log('Internet restored! Starting global sync...');
      syncAll();
    };

    window.addEventListener('online', handleOnline);

    // Also sync when the application first loads online
    syncAll();

    return () => {
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  return null;
}
