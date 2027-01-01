import { useState } from 'react';

import type { ProviderBusiness } from '@/data/repositories/providerRepository';
import type { TeamMember } from '@/data/repositories/providerTeamRepository';

import TeamOverviewScreen from '../TeamOverview/TeamOverviewScreen';
import InviteTeamMemberScreen from '../InviteTeamMember/InviteTeamMemberScreen';
import EditTeamMemberScreen from '../EditTeamMember/EditTeamMemberScreen';

type Props = {
  business: ProviderBusiness;
  currentUserId: string;
  onBack: () => void;
};

type ViewState =
  | {
      screen: 'overview';
      tab: 'members' | 'invitations';
    }
  | { screen: 'invite' }
  | {
      screen: 'edit';
      member: TeamMember;
    };

export default function TeamManagementScreen({
  business,
  currentUserId,
  onBack,
}: Props) {
  const [view, setView] = useState<ViewState>({
    screen: 'overview',
    tab: 'members',
  });

  function openMembers() {
    setView({
      screen: 'overview',
      tab: 'members',
    });
  }

  function openInvitations() {
    setView({
      screen: 'overview',
      tab: 'invitations',
    });
  }

  switch (view.screen) {
    case 'invite':
      return (
        <InviteTeamMemberScreen
          business={business}
          onBack={openMembers}
          onSuccess={openInvitations}
        />
      );

    case 'edit':
      return (
        <EditTeamMemberScreen
          business={business}
          member={view.member}
          currentUserId={currentUserId}
          onBack={openMembers}
          onSuccess={openMembers}
        />
      );

    case 'overview':
      return (
        <TeamOverviewScreen
          business={business}
          currentUserId={currentUserId}
          initialTab={view.tab}
          onBack={onBack}
          onInvite={() => {
            setView({ screen: 'invite' });
          }}
          onEditMember={member => {
            setView({
              screen: 'edit',
              member,
            });
          }}
        />
      );
  }
}