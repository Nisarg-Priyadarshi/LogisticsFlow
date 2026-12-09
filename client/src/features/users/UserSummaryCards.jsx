import {
  Shield,
  Truck,
  UserCheck,
  UserCog,
  Users,
  UserX,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';

function UserSummaryCards({ summary, isLoading = false }) {
  const total = summary?.totalUsers ?? 0;
  const active = summary?.activeUsers ?? 0;
  const inactive = summary?.inactiveUsers ?? 0;
  const byRole = summary?.byRole || { admin: 0, manager: 0, driver: 0 };

  const cards = [
    {
      id: 'total-users',
      title: 'Total Users',
      value: isLoading ? '—' : total.toLocaleString(),
      subtitle: 'Registered organization accounts',
      indicator: `${active} active`,
      tone: 'blue',
      icon: Users,
    },
    {
      id: 'active-users',
      title: 'Active Accounts',
      value: isLoading ? '—' : active.toLocaleString(),
      subtitle: 'Enabled for portal login',
      indicator: total ? `${((active / total) * 100).toFixed(0)}% active` : '0%',
      tone: 'emerald',
      icon: UserCheck,
    },
    {
      id: 'inactive-users',
      title: 'Inactive Accounts',
      value: isLoading ? '—' : inactive.toLocaleString(),
      subtitle: 'Suspended or deactivated logins',
      indicator: inactive > 0 ? 'Disabled' : 'None disabled',
      tone: 'rose',
      icon: UserX,
    },
    {
      id: 'admins',
      title: 'Admins',
      value: isLoading ? '—' : (byRole.admin ?? 0).toLocaleString(),
      subtitle: 'Full system governance',
      indicator: 'Role: Admin',
      tone: 'indigo',
      icon: Shield,
    },
    {
      id: 'managers',
      title: 'Delivery Managers',
      value: isLoading ? '—' : (byRole.manager ?? 0).toLocaleString(),
      subtitle: 'Dispatch & route supervision',
      indicator: 'Role: Manager',
      tone: 'amber',
      icon: UserCog,
    },
    {
      id: 'drivers',
      title: 'Drivers',
      value: isLoading ? '—' : (byRole.driver ?? 0).toLocaleString(),
      subtitle: 'Fleet delivery personnel',
      indicator: 'Role: Driver',
      tone: 'orange',
      icon: Truck,
    },
  ];

  return (
    <section aria-label="User directory metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {cards.map((card, idx) => (
          <StatCard
            key={card.id}
            index={idx}
            title={card.title}
            value={card.value}
            subtitle={card.subtitle}
            indicator={card.indicator}
            tone={card.tone}
            icon={card.icon}
          />
        ))}
      </div>
    </section>
  );
}

export default UserSummaryCards;
