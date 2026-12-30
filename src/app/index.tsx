import { Redirect } from 'expo-router';

import { useApp } from '@/state/AppState';

export default function Index() {
  const { data } = useApp();
  return <Redirect href={data.onboarded || data.goals.length > 0 ? '/goals' : '/welcome'} />;
}
