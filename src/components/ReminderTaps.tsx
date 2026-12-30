import { clearLastNotificationResponse, useLastNotificationResponse } from 'expo-notifications';
import { router, usePathname } from 'expo-router';
import { useEffect } from 'react';

import { useApp } from '@/state/AppState';

/** Opens the matching goal when a reminder is tapped, including when the tap started the app. */
export function ReminderTaps() {
  const response = useLastNotificationResponse();
  const { goals } = useApp();
  // '/' only decides where to start, so wait until it has.
  const starting = usePathname() === '/';

  useEffect(() => {
    if (!response || starting) return;
    const goalId = response.notification.request.content.data?.goalId;
    clearLastNotificationResponse();
    if (typeof goalId === 'string' && goals.some((g) => g.id === goalId)) {
      router.navigate({ pathname: '/goals/[id]', params: { id: goalId } }, { withAnchor: true });
    } else {
      router.navigate('/goals');
    }
  }, [response, starting, goals]);
  return null;
}
