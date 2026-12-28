import React from 'react';
import { ProfileView } from './ProfileView';

interface ProfileSettingsViewProps {
  onSelectLevel?: (levelNumber: number) => void;
  onNavigate?: (tab: string) => void;
}

export const ProfileSettingsView: React.FC<ProfileSettingsViewProps> = (props) => {
  return <ProfileView {...props} />;
};

export { ProfileView };
