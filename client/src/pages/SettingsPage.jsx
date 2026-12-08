import { Settings } from 'lucide-react';
import PlaceholderPage from '../components/common/PlaceholderPage';

function SettingsPage() {
  return (
    <PlaceholderPage
      title="System Settings"
      category="Administration"
      icon={Settings}
      description="Configure hub operating hours, SLA delay thresholds, notification rules, and backend service connections."
      plannedCapabilities={[
        {
          title: 'Hub & Dispatch Rules',
          detail: 'Define wave cutoff times, default delivery windows, and SLA buffers.',
        },
        {
          title: 'Alert Thresholds',
          detail: 'Customize when delayed routes or failed attempts trigger warnings.',
        },
        {
          title: 'Environment & API Status',
          detail: 'Inspect frontend-to-backend integration and service health.',
        },
      ]}
    />
  );
}

export default SettingsPage;
