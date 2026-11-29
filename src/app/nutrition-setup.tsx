import React, { useState } from 'react';
import { useStore } from '../state/store';
import { ModalScreen } from '../ui/Modal';
import { DEFAULT_PROFILE, NutritionForm, isProfileValid } from '../ui/NutritionForm';

/** Set up or change the calorie & protein plan. */
export default function NutritionSetup() {
  const saved = useStore((s) => s.settings.nutrition);
  const birthYear = useStore((s) => s.settings.birthYear);
  const [profile, setProfile] = useState(saved ?? { ...DEFAULT_PROFILE, age: birthYear ? new Date().getFullYear() - birthYear : DEFAULT_PROFILE.age });
  return (
    <ModalScreen title="Calorie & protein plan" onSave={isProfileValid(profile) ? () => useStore.getState().updateSettings({ nutrition: profile }) : undefined}>
      <NutritionForm value={profile} onChange={setProfile} />
    </ModalScreen>
  );
}
