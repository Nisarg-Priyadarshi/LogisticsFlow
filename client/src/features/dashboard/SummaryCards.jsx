import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Package,
  Truck,
  XCircle,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';

const formatPercent = (part, total) => {
  if (!total) return '0.0%';
  return `${((part / total) * 100).toFixed(1)}%`;
};

function SummaryCards({ summary, isLoading = false }) {
  const total = summary?.totalDeliveries ?? 0;
  const delivered = summary?.deliveredSuccessfully ?? 0;
  const inTransit = summary?.inTransit ?? 0;
  const pending = summary?.pending ?? 0;
  const failed = summary?.failed ?? 0;
  const returned = summary?.returned ?? 0;
  const delayed = summary?.delayed ?? 0;

  const cards = [
    {
      id: 'total',
      title: 'Total Deliveries',
      value: isLoading ? '—' : total.toLocaleString(),
      subtitle: 'All recorded dispatches',
      indicator: total > 0 ? 'Live database' : 'No records yet',
      tone: 'blue',
      icon: Package,
    },
    {
      id: 'delivered',
      title: 'Delivered Successfully',
      value: isLoading ? '—' : delivered.toLocaleString(),
      subtitle: `${formatPercent(delivered, total)} completion rate`,
      indicator: delivered > 0 ? 'Completed' : '0 completed',
      tone: 'emerald',
      icon: CheckCircle2,
    },
    {
      id: 'in-transit',
      title: 'In Transit',
      value: isLoading ? '—' : inTransit.toLocaleString(),
      subtitle: 'Currently out for delivery',
      indicator: inTransit > 0 ? 'Active routes' : 'None active',
      tone: 'indigo',
      icon: Truck,
    },
    {
      id: 'pending',
      title: 'Pending Deliveries',
      value: isLoading ? '—' : pending.toLocaleString(),
      subtitle: 'Awaiting dispatch or pickup',
      indicator: pending > 0 ? 'Queued' : 'Queue clear',
      tone: 'amber',
      icon: Clock,
    },
    {
      id: 'failed',
      title: 'Failed Deliveries',
      value: isLoading ? '—' : failed.toLocaleString(),
      subtitle: `${formatPercent(failed, total)} failure rate`,
      indicator:
        returned > 0
          ? `${returned} returned`
          : failed > 0
          ? 'Needs review'
          : 'No failures',
      tone: 'rose',
      icon: XCircle,
    },
    {
      id: 'delayed',
      title: 'Delayed Deliveries',
      value: isLoading ? '—' : delayed.toLocaleString(),
      subtitle: 'Active parcels past expected ETA',
      indicator: delayed > 0 ? 'Past SLA' : 'On schedule',
      tone: 'orange',
      icon: AlertTriangle,
    },
  ];

  return (
    <section aria-label="Delivery summary metrics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6">
        {cards.map((metric, idx) => (
          <StatCard
            key={metric.id}
            index={idx}
            title={metric.title}
            value={metric.value}
            subtitle={metric.subtitle}
            indicator={metric.indicator}
            tone={metric.tone}
            icon={metric.icon}
          />
        ))}
      </div>
    </section>
  );
}

export default SummaryCards;
