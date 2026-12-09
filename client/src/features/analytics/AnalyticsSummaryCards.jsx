import {
  CheckCircle2,
  Clock,
  Package,
  RotateCcw,
  TrendingUp,
  Truck,
  XCircle,
} from 'lucide-react';
import StatCard from '../../components/common/StatCard';

const formatPercent = (part, total) => {
  if (!total) return '0.0%';
  return `${((part / total) * 100).toFixed(1)}%`;
};

function AnalyticsSummaryCards({ summary, isLoading = false }) {
  const total = summary?.totalDeliveries ?? 0;
  const delivered = summary?.deliveredSuccessfully ?? 0;
  const failed = summary?.failedDeliveries ?? 0;
  const returned = summary?.returnedDeliveries ?? 0;
  const pending = summary?.pendingDeliveries ?? 0;
  const inTransit = summary?.inTransitDeliveries ?? 0;
  const delayed = summary?.delayedDeliveries ?? 0;
  const successRate = summary?.deliverySuccessRate ?? 0;

  const cards = [
    {
      id: 'total',
      title: 'Total Deliveries',
      value: isLoading ? '—' : total.toLocaleString(),
      subtitle: 'Dispatches in selected range',
      indicator: delayed > 0 ? `${delayed} delayed` : 'On schedule',
      tone: 'blue',
      icon: Package,
    },
    {
      id: 'delivered',
      title: 'Successfully Delivered',
      value: isLoading ? '—' : delivered.toLocaleString(),
      subtitle: 'Completed & verified drops',
      indicator: `${formatPercent(delivered, total)} of total`,
      tone: 'emerald',
      icon: CheckCircle2,
    },
    {
      id: 'success-rate',
      title: 'Delivery Success Rate',
      value: isLoading ? '—' : `${successRate.toFixed(1)}%`,
      subtitle: 'Delivered vs total dispatches',
      indicator:
        total === 0
          ? 'No data'
          : successRate >= 85
            ? 'Healthy SLA'
            : 'Needs attention',
      tone: 'emerald',
      icon: TrendingUp,
    },
    {
      id: 'in-transit',
      title: 'In Transit',
      value: isLoading ? '—' : inTransit.toLocaleString(),
      subtitle: 'Currently on active routes',
      indicator: inTransit > 0 ? 'Active fleet' : 'None active',
      tone: 'indigo',
      icon: Truck,
    },
    {
      id: 'pending',
      title: 'Pending Deliveries',
      value: isLoading ? '—' : pending.toLocaleString(),
      subtitle: 'Awaiting dispatch assignment',
      indicator: pending > 0 ? 'In queue' : 'Queue clear',
      tone: 'amber',
      icon: Clock,
    },
    {
      id: 'failed',
      title: 'Failed Deliveries',
      value: isLoading ? '—' : failed.toLocaleString(),
      subtitle: `${formatPercent(failed, total)} failure share`,
      indicator: failed > 0 ? 'Requires recovery' : 'Zero failures',
      tone: 'rose',
      icon: XCircle,
    },
    {
      id: 'returned',
      title: 'Returned Deliveries',
      value: isLoading ? '—' : returned.toLocaleString(),
      subtitle: `${formatPercent(returned, total)} return share`,
      indicator: returned > 0 ? 'Returned to hub' : 'Zero returns',
      tone: 'orange',
      icon: RotateCcw,
    },
  ];

  return (
    <section aria-label="Delivery performance statistics">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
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

export default AnalyticsSummaryCards;
