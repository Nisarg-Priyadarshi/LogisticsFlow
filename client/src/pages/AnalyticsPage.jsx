import { BarChart3 } from 'lucide-react';
import PlaceholderPage from '../components/common/PlaceholderPage';

function AnalyticsPage() {
  return (
    <PlaceholderPage
      title="Analytics & Reports"
      category="Intelligence"
      icon={BarChart3}
      description="Deep-dive operational reporting covering on-time SLA attainment, hub throughput, and regional delivery trends."
      plannedCapabilities={[
        {
          title: 'SLA Compliance Reports',
          detail: 'Compare promised vs actual delivery windows across hubs and zones.',
        },
        {
          title: 'Hub Throughput Trends',
          detail: 'Analyze daily volume spikes, dwell times, and wave efficiency.',
        },
        {
          title: 'Exportable Summaries',
          detail: 'Generate structured operational reports for stakeholder review.',
        },
      ]}
    />
  );
}

export default AnalyticsPage;
