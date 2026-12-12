import { Redirect } from 'expo-router';
import { useStore } from '../state/store';

export default function UnmatchedRoute() {
  const onboarded = useStore((state) => state.settings.onboarded);
  return <Redirect href={onboarded ? '/' : '/onboarding'} />;
}
