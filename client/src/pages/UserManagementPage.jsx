import { Users } from 'lucide-react';
import PlaceholderPage from '../components/common/PlaceholderPage';

function UserManagementPage() {
  return (
    <PlaceholderPage
      title="User Management"
      category="Administration"
      icon={Users}
      description="Manage organization members and role-based permissions across Admins, Hub Managers, and Drivers."
      plannedCapabilities={[
        {
          title: 'Role-Based Access Control',
          detail: 'Configure permissions for Admin, Manager, and Driver workspaces.',
        },
        {
          title: 'Account Provisioning',
          detail: 'Invite dispatchers and deactivate inactive fleet accounts securely.',
        },
        {
          title: 'Audit Activity',
          detail: 'Review account sign-in history and role change records.',
        },
      ]}
    />
  );
}

export default UserManagementPage;
