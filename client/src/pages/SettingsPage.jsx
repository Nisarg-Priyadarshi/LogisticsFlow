import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Bell,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Monitor,
  Moon,
  Palette,
  PanelLeft,
  PanelLeftClose,
  RotateCcw,
  Save,
  Shield,
  Sun,
  User,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useSettings } from '../context/SettingsContext';
import {
  changeAccountPasswordRequest,
  getSettingsRequest,
  updateAccountProfileRequest,
  updateAppearanceSettingsRequest,
  updateGeneralSettingsRequest,
  updateNotificationSettingsRequest,
} from '../services/settingsService';
import { formatDateTime } from '../utils/deliveryFormatters';
import { ROLE_LABELS, ROLES } from '../utils/navigation';

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Kolkata', label: 'India Standard Time (Asia/Kolkata)' },
  { value: 'UTC', label: 'Coordinated Universal Time (UTC)' },
  { value: 'America/New_York', label: 'Eastern Time (America/New_York)' },
  { value: 'America/Chicago', label: 'Central Time (America/Chicago)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (America/Los_Angeles)' },
  { value: 'Europe/London', label: 'United Kingdom (Europe/London)' },
  { value: 'Europe/Berlin', label: 'Central Europe (Europe/Berlin)' },
  { value: 'Asia/Dubai', label: 'Gulf Standard Time (Asia/Dubai)' },
  { value: 'Asia/Singapore', label: 'Singapore Time (Asia/Singapore)' },
  { value: 'Asia/Tokyo', label: 'Japan Standard Time (Asia/Tokyo)' },
  { value: 'Australia/Sydney', label: 'Australian Eastern Time (Australia/Sydney)' },
];

const DATE_FORMAT_OPTIONS = [
  { value: 'MMM D, YYYY', label: 'MMM D, YYYY (e.g. Dec 9, 2026)' },
  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (e.g. 09/12/2026)' },
  { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY (e.g. 12/09/2026)' },
  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (e.g. 2026-12-09)' },
];

const NOTIFICATION_CATEGORIES = [
  {
    key: 'newAssignments',
    title: 'New assignments',
    description:
      'Alerts when a delivery is newly assigned or reassigned to a driver.',
  },
  {
    key: 'assignmentResponses',
    title: 'Assignment acceptance or rejection',
    description:
      'Updates when a driver accepts or declines an assigned delivery.',
  },
  {
    key: 'deliveryStatusUpdates',
    title: 'Delivery status updates',
    description:
      'Progress transitions including picked up, in transit, and shipment edits.',
  },
  {
    key: 'failedDeliveries',
    title: 'Failed deliveries',
    description:
      'Immediate operational alerts whenever a delivery attempt is reported failed.',
  },
  {
    key: 'successfulDeliveries',
    title: 'Successful deliveries',
    description:
      'Confirmation alerts when parcels are OTP-verified and delivered.',
  },
  {
    key: 'returnedDeliveries',
    title: 'Returned deliveries',
    description:
      'Notifications when failed deliveries are marked as returned.',
  },
];

const DEFAULT_NOTIF_STATE = {
  newAssignments: true,
  assignmentResponses: true,
  deliveryStatusUpdates: true,
  failedDeliveries: true,
  successfulDeliveries: true,
  returnedDeliveries: true,
};

function FeedbackBanner({ feedback, onDismiss }) {
  if (!feedback?.message) return null;
  const isError = feedback.type === 'error';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs font-medium ${
        isError
          ? 'border-rose-200 bg-rose-50 text-rose-700'
          : 'border-emerald-200 bg-emerald-50 text-emerald-700'
      }`}
    >
      <div className="flex items-center gap-2">
        {isError ? (
          <AlertCircle className="h-4 w-4 shrink-0" />
        ) : (
          <CheckCircle2 className="h-4 w-4 shrink-0" />
        )}
        <span>{feedback.message}</span>
      </div>
      <button
        type="button"
        onClick={onDismiss}
        className="text-xs font-semibold underline opacity-80 hover:opacity-100"
      >
        Dismiss
      </button>
    </div>
  );
}

function ToggleSwitch({ id, checked, onChange, disabled = false, label }) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 disabled:opacity-50 ${
        checked
          ? 'border-blue-600 bg-blue-600'
          : 'border-slate-300 bg-slate-200'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow-xs transition-transform duration-200 ${
          checked ? 'translate-x-5.5' : 'translate-x-1'
        }`}
      />
    </button>
  );
}

function SettingsPage() {
  const { user, updateUser } = useAuth();
  const {
    generalSettings,
    appearance,
    notifications,
    setHasUnsavedChanges,
    applyGeneralSettings,
    applyAppearance,
    applyNotifications,
  } = useSettings();

  const isAdmin = user?.role === ROLES.ADMIN;

  const sections = useMemo(() => {
    const items = [];
    if (isAdmin) {
      items.push({
        id: 'general',
        label: 'General',
        title: 'General Settings',
        description: 'Organization branding, timezone, and date formatting.',
        icon: Building2,
      });
    }
    items.push(
      {
        id: 'appearance',
        label: 'Appearance',
        title: 'Appearance Settings',
        description: 'Theme mode and default sidebar layout preference.',
        icon: Palette,
      },
      {
        id: 'notifications',
        label: 'Notifications',
        title: 'Notification Settings',
        description: 'Control which in-app alerts you receive.',
        icon: Bell,
      },
      {
        id: 'account',
        label: 'Account',
        title: 'Account Settings',
        description: 'Manage your profile details and account password.',
        icon: User,
      }
    );
    return items;
  }, [isAdmin]);

  const [activeSection, setActiveSection] = useState(() =>
    isAdmin ? 'general' : 'appearance'
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [feedback, setFeedback] = useState(null);

  // Baseline snapshots for dirty-checking
  const [savedGeneral, setSavedGeneral] = useState(generalSettings);
  const [generalForm, setGeneralForm] = useState(generalSettings);
  const [isSavingGeneral, setIsSavingGeneral] = useState(false);

  const [savedAppearance, setSavedAppearance] = useState(appearance);
  const [appearanceForm, setAppearanceForm] = useState(appearance);
  const [isSavingAppearance, setIsSavingAppearance] = useState(false);
  const savedAppearanceRef = useRef(savedAppearance);
  const appearanceFormRef = useRef(appearanceForm);

  useEffect(() => {
    savedAppearanceRef.current = savedAppearance;
  }, [savedAppearance]);

  useEffect(() => {
    appearanceFormRef.current = appearanceForm;
  }, [appearanceForm]);

  useEffect(
    () => () => {
      if (
        appearanceFormRef.current.theme !== savedAppearanceRef.current.theme
      ) {
        applyAppearance({ theme: savedAppearanceRef.current.theme });
      }
    },
    [applyAppearance]
  );

  const [savedNotifications, setSavedNotifications] = useState({
    ...DEFAULT_NOTIF_STATE,
    ...notifications,
  });
  const [notificationForm, setNotificationForm] = useState({
    ...DEFAULT_NOTIF_STATE,
    ...notifications,
  });
  const [isSavingNotifications, setIsSavingNotifications] = useState(false);

  const [savedProfile, setSavedProfile] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });
  const [isSavingProfile, setIsSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    current: false,
    next: false,
    confirm: false,
  });
  const [isSavingPassword, setIsSavingPassword] = useState(false);

  // Keep activeSection valid if user role changes
  useEffect(() => {
    if (!isAdmin && activeSection === 'general') {
      setActiveSection('appearance');
    }
  }, [isAdmin, activeSection]);

  const loadSettings = useCallback(async () => {
    setIsLoading(true);
    setLoadError('');
    try {
      const response = await getSettingsRequest();
      const data = response?.data || {};

      if (data.general) {
        const nextGen = {
          appName: data.general.appName || 'LogisticsFlow',
          companyName: data.general.companyName || 'LogisticsFlow Enterprise',
          timezone: data.general.timezone || 'Asia/Kolkata',
          dateFormat: data.general.dateFormat || 'MMM D, YYYY',
        };
        setSavedGeneral(nextGen);
        setGeneralForm(nextGen);
        applyGeneralSettings(nextGen);
      }

      if (data.appearance) {
        const nextApp = {
          theme: data.appearance.theme === 'dark' ? 'dark' : 'light',
          sidebarCollapsed: Boolean(data.appearance.sidebarCollapsed),
        };
        setSavedAppearance(nextApp);
        setAppearanceForm(nextApp);
        applyAppearance(nextApp);
      }

      if (data.notifications) {
        const nextNotif = {
          ...DEFAULT_NOTIF_STATE,
          ...data.notifications,
        };
        setSavedNotifications(nextNotif);
        setNotificationForm(nextNotif);
        applyNotifications(nextNotif);
      }

      if (data.profile) {
        const nextProf = {
          name: data.profile.name || '',
          email: data.profile.email || '',
          phone: data.profile.phone || '',
        };
        setSavedProfile(nextProf);
        setProfileForm(nextProf);
      }
    } catch (error) {
      setLoadError(
        error?.response?.data?.message ||
          'Unable to load settings from server. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  }, [applyAppearance, applyGeneralSettings, applyNotifications]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const isGeneralDirty =
    isAdmin &&
    (generalForm.appName !== savedGeneral.appName ||
      generalForm.companyName !== savedGeneral.companyName ||
      generalForm.timezone !== savedGeneral.timezone ||
      generalForm.dateFormat !== savedGeneral.dateFormat);

  const isAppearanceDirty =
    appearanceForm.theme !== savedAppearance.theme ||
    Boolean(appearanceForm.sidebarCollapsed) !==
      Boolean(savedAppearance.sidebarCollapsed);

  const isNotificationsDirty = NOTIFICATION_CATEGORIES.some(
    (cat) => Boolean(notificationForm[cat.key]) !== Boolean(savedNotifications[cat.key])
  );

  const isProfileDirty =
    profileForm.name !== savedProfile.name ||
    profileForm.email !== savedProfile.email ||
    profileForm.phone !== savedProfile.phone;

  const isPasswordDirty = Boolean(
    passwordForm.currentPassword ||
      passwordForm.newPassword ||
      passwordForm.confirmPassword
  );

  const hasAnyUnsaved =
    isGeneralDirty ||
    isAppearanceDirty ||
    isNotificationsDirty ||
    isProfileDirty ||
    isPasswordDirty;

  useEffect(() => {
    setHasUnsavedChanges(hasAnyUnsaved);
    return () => setHasUnsavedChanges(false);
  }, [hasAnyUnsaved, setHasUnsavedChanges]);

  const isSectionDirty = (sectionId) => {
    if (sectionId === 'general') return isGeneralDirty;
    if (sectionId === 'appearance') return isAppearanceDirty;
    if (sectionId === 'notifications') return isNotificationsDirty;
    if (sectionId === 'account') return isProfileDirty || isPasswordDirty;
    return false;
  };

  const resetSection = (sectionId) => {
    if (sectionId === 'general') {
      setGeneralForm(savedGeneral);
    } else if (sectionId === 'appearance') {
      setAppearanceForm(savedAppearance);
      applyAppearance(savedAppearance);
    } else if (sectionId === 'notifications') {
      setNotificationForm(savedNotifications);
    } else if (sectionId === 'account') {
      setProfileForm(savedProfile);
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
    }
  };

  const handleSelectSection = (nextSectionId) => {
    if (nextSectionId === activeSection) return;
    if (isSectionDirty(activeSection)) {
      const confirmed = window.confirm(
        'You have unsaved changes in this section. Discard them and switch sections?'
      );
      if (!confirmed) return;
      resetSection(activeSection);
    }
    setFeedback(null);
    setActiveSection(nextSectionId);
  };

  const handleSaveGeneral = async (event) => {
    event.preventDefault();
    setFeedback(null);

    const appName = generalForm.appName.trim();
    const companyName = generalForm.companyName.trim();
    if (appName.length < 2 || appName.length > 80) {
      setFeedback({
        type: 'error',
        message: 'Application name must be between 2 and 80 characters.',
      });
      return;
    }
    if (companyName.length < 2 || companyName.length > 120) {
      setFeedback({
        type: 'error',
        message: 'Company name must be between 2 and 120 characters.',
      });
      return;
    }

    setIsSavingGeneral(true);
    try {
      const response = await updateGeneralSettingsRequest({
        appName,
        companyName,
        timezone: generalForm.timezone,
        dateFormat: generalForm.dateFormat,
      });
      const updated = response?.data?.general || {
        appName,
        companyName,
        timezone: generalForm.timezone,
        dateFormat: generalForm.dateFormat,
      };
      setSavedGeneral(updated);
      setGeneralForm(updated);
      applyGeneralSettings(updated);
      setFeedback({
        type: 'success',
        message: 'General workspace settings saved to database.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error?.response?.data?.message ||
          'Failed to save general settings.',
      });
    } finally {
      setIsSavingGeneral(false);
    }
  };

  const handleSelectThemePreview = (nextTheme) => {
    const next = { ...appearanceForm, theme: nextTheme };
    setAppearanceForm(next);
    // Live preview theme while editing
    applyAppearance({ theme: nextTheme });
    setFeedback(null);
  };

  const handleSaveAppearance = async (event) => {
    event.preventDefault();
    setFeedback(null);
    setIsSavingAppearance(true);
    try {
      const response = await updateAppearanceSettingsRequest({
        theme: appearanceForm.theme,
        sidebarCollapsed: Boolean(appearanceForm.sidebarCollapsed),
      });
      const updatedAppearance = response?.data?.appearance || appearanceForm;
      const updatedUser = response?.data?.user || null;
      setSavedAppearance(updatedAppearance);
      setAppearanceForm(updatedAppearance);
      applyAppearance(updatedAppearance, updatedUser);
      setFeedback({
        type: 'success',
        message: 'Appearance preferences saved and applied across your account.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error?.response?.data?.message ||
          'Failed to save appearance preferences.',
      });
    } finally {
      setIsSavingAppearance(false);
    }
  };

  const handleSaveNotifications = async (event) => {
    event.preventDefault();
    setFeedback(null);
    setIsSavingNotifications(true);
    try {
      const response = await updateNotificationSettingsRequest(notificationForm);
      const updatedNotifs = response?.data?.notifications || notificationForm;
      const updatedUser = response?.data?.user || null;
      setSavedNotifications(updatedNotifs);
      setNotificationForm(updatedNotifs);
      applyNotifications(updatedNotifs, updatedUser);
      setFeedback({
        type: 'success',
        message: 'Notification category preferences updated successfully.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error?.response?.data?.message ||
          'Failed to update notification preferences.',
      });
    } finally {
      setIsSavingNotifications(false);
    }
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    setFeedback(null);

    const cleanName = profileForm.name.trim();
    const cleanEmail = profileForm.email.trim();
    const cleanPhone = profileForm.phone.trim();

    if (cleanName.length < 2) {
      setFeedback({
        type: 'error',
        message: 'Full name must be at least 2 characters long.',
      });
      return;
    }
    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setFeedback({
        type: 'error',
        message: 'Please provide a valid email address.',
      });
      return;
    }
    const digits = cleanPhone.replace(/\D/g, '').length;
    if (digits < 7 || digits > 15) {
      setFeedback({
        type: 'error',
        message: 'Phone number must contain 7 to 15 digits.',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      const response = await updateAccountProfileRequest({
        name: cleanName,
        email: cleanEmail,
        phone: cleanPhone,
      });
      const updatedProfile = response?.data?.profile || response?.data?.user;
      if (updatedProfile) {
        const nextProf = {
          name: updatedProfile.name,
          email: updatedProfile.email,
          phone: updatedProfile.phone,
        };
        setSavedProfile(nextProf);
        setProfileForm(nextProf);
        updateUser(response?.data?.user || updatedProfile);
      }
      setFeedback({
        type: 'success',
        message: 'Your profile details have been updated.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error?.response?.data?.message ||
          'Failed to update account profile.',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleChangePassword = async (event) => {
    event.preventDefault();
    setFeedback(null);

    if (!passwordForm.currentPassword) {
      setFeedback({
        type: 'error',
        message: 'Please enter your current password.',
      });
      return;
    }
    if (passwordForm.newPassword.length < 8) {
      setFeedback({
        type: 'error',
        message: 'New password must be at least 8 characters long.',
      });
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setFeedback({
        type: 'error',
        message: 'New password and confirmation password do not match.',
      });
      return;
    }

    setIsSavingPassword(true);
    try {
      await changeAccountPasswordRequest({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
        confirmPassword: passwordForm.confirmPassword,
      });
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: '',
      });
      setFeedback({
        type: 'success',
        message: 'Password changed successfully.',
      });
    } catch (error) {
      setFeedback({
        type: 'error',
        message:
          error?.response?.data?.message ||
          'Unable to change password. Please verify your current password.',
      });
    } finally {
      setIsSavingPassword(false);
    }
  };

  const activeMeta =
    sections.find((s) => s.id === activeSection) || sections[0];

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-20 rounded-xl border border-slate-200 bg-white p-5 lf-skeleton" />
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="h-64 rounded-xl border border-slate-200 bg-white lg:col-span-3 lf-skeleton" />
          <div className="h-96 rounded-xl border border-slate-200 bg-white lg:col-span-9 lf-skeleton" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="lf-card-enter flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-4 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-lg font-semibold text-slate-900">
              Workspace & Account Settings
            </h2>
            {hasAnyUnsaved && (
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
                Unsaved changes
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Configure {isAdmin ? 'system-wide defaults, ' : ''}interface
            appearance, notification preferences, and personal account security.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500">
          <Shield className="h-4 w-4 text-blue-600" />
          <span>
            Signed in as{' '}
            <strong className="font-semibold text-slate-800">
              {ROLE_LABELS[user?.role] || user?.role}
            </strong>
          </span>
        </div>
      </section>

      {loadError && (
        <div
          role="alert"
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
          <button
            type="button"
            onClick={loadSettings}
            className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Navigation Rail (Strict 4 sections max) */}
        <aside className="lg:col-span-3">
          <nav
            aria-label="Settings sections"
            className="lf-card-enter flex flex-row gap-1.5 overflow-x-auto rounded-xl border border-slate-200 bg-white p-2 shadow-xs lg:flex-col"
          >
            {sections.map((section) => {
              const Icon = section.icon;
              const isSelected = activeSection === section.id;
              const dirty = isSectionDirty(section.id);

              return (
                <button
                  key={section.id}
                  type="button"
                  onClick={() => handleSelectSection(section.id)}
                  className={`group flex shrink-0 items-center justify-between gap-2.5 rounded-lg px-3.5 py-2.5 text-left text-xs font-semibold transition-all duration-150 lg:w-full ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 shrink-0 ${
                        isSelected
                          ? 'text-white'
                          : 'text-slate-400 group-hover:text-blue-600'
                      }`}
                    />
                    <span className="whitespace-nowrap">{section.label}</span>
                  </span>
                  {dirty && (
                    <span
                      title="Unsaved changes"
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        isSelected ? 'bg-amber-300' : 'bg-amber-500'
                      }`}
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Active Settings Content Panel */}
        <div className="space-y-5 lg:col-span-9">
          <FeedbackBanner
            feedback={feedback}
            onDismiss={() => setFeedback(null)}
          />

          {/* 1. GENERAL SETTINGS (Admin only) */}
          {activeSection === 'general' && isAdmin && (
            <form
              onSubmit={handleSaveGeneral}
              className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="border-b border-slate-100 px-6 py-4">
                <h3 className="text-base font-semibold text-slate-900">
                  {activeMeta.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeMeta.description} Changes apply globally for all users
                  after saving.
                </p>
              </div>

              <div className="space-y-5 p-6">
                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="general-app-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Application Name
                    </label>
                    <input
                      id="general-app-name"
                      type="text"
                      value={generalForm.appName}
                      onChange={(e) =>
                        setGeneralForm((prev) => ({
                          ...prev,
                          appName: e.target.value,
                        }))
                      }
                      maxLength={80}
                      required
                      placeholder="LogisticsFlow"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="general-company-name"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Company Name
                    </label>
                    <input
                      id="general-company-name"
                      type="text"
                      value={generalForm.companyName}
                      onChange={(e) =>
                        setGeneralForm((prev) => ({
                          ...prev,
                          companyName: e.target.value,
                        }))
                      }
                      maxLength={120}
                      required
                      placeholder="LogisticsFlow Enterprise"
                      className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="general-timezone"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Default Timezone
                    </label>
                    <div className="relative mt-1.5">
                      <Globe className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <select
                        id="general-timezone"
                        value={generalForm.timezone}
                        onChange={(e) =>
                          setGeneralForm((prev) => ({
                            ...prev,
                            timezone: e.target.value,
                          }))
                        }
                        className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      >
                        {TIMEZONE_OPTIONS.map((tz) => (
                          <option key={tz.value} value={tz.value}>
                            {tz.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="general-date-format"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Date Format
                    </label>
                    <select
                      id="general-date-format"
                      value={generalForm.dateFormat}
                      onChange={(e) =>
                        setGeneralForm((prev) => ({
                          ...prev,
                          dateFormat: e.target.value,
                        }))
                      }
                      className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                    >
                      {DATE_FORMAT_OPTIONS.map((fmt) => (
                        <option key={fmt.value} value={fmt.value}>
                          {fmt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="rounded-lg border border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600">
                  <span className="font-semibold text-slate-700">
                    Active Timestamp Preview:{' '}
                  </span>
                  <span className="tabular-nums">
                    {formatDateTime(new Date().toISOString())}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                <button
                  type="button"
                  onClick={() => resetSection('general')}
                  disabled={!isGeneralDirty || isSavingGeneral}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Discard Changes
                </button>
                <button
                  type="submit"
                  disabled={isSavingGeneral}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSavingGeneral ? 'Saving Changes...' : 'Save General Settings'}
                </button>
              </div>
            </form>
          )}

          {/* 2. APPEARANCE SETTINGS */}
          {activeSection === 'appearance' && (
            <form
              onSubmit={handleSaveAppearance}
              className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="border-b border-slate-100 px-6 py-4">
                <h3 className="text-base font-semibold text-slate-900">
                  {activeMeta.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeMeta.description} Saved preferences persist across page
                  reloads and future logins.
                </p>
              </div>

              <div className="space-y-6 p-6">
                {/* Theme Selector */}
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Interface Theme
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Choose between the crisp Light workspace or high-contrast
                    Dark workspace.
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => handleSelectThemePreview('light')}
                      aria-pressed={appearanceForm.theme === 'light'}
                      className={`group flex flex-col gap-3 rounded-xl border p-4 text-left transition-all duration-150 ${
                        appearanceForm.theme === 'light'
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <Sun className="h-4 w-4 text-amber-500" />
                          Light Theme
                        </span>
                        {appearanceForm.theme === 'light' && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Selected
                          </span>
                        )}
                      </div>
                      <div className="flex h-16 w-full overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                        <div className="w-8 bg-[#0B172A]" />
                        <div className="flex-1 space-y-1.5 p-2">
                          <div className="h-2.5 w-1/2 rounded bg-slate-300" />
                          <div className="h-6 rounded border border-slate-200 bg-white" />
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleSelectThemePreview('dark')}
                      aria-pressed={appearanceForm.theme === 'dark'}
                      className={`group flex flex-col gap-3 rounded-xl border p-4 text-left transition-all duration-150 ${
                        appearanceForm.theme === 'dark'
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                          <Moon className="h-4 w-4 text-blue-500" />
                          Dark Theme
                        </span>
                        {appearanceForm.theme === 'dark' && (
                          <span className="rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                            Selected
                          </span>
                        )}
                      </div>
                      <div className="flex h-16 w-full overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
                        <div className="w-8 bg-[#0B172A] border-r border-slate-800" />
                        <div className="flex-1 space-y-1.5 p-2">
                          <div className="h-2.5 w-1/2 rounded bg-slate-700" />
                          <div className="h-6 rounded border border-slate-700 bg-slate-800" />
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Sidebar Preference */}
                <div>
                  <p className="text-xs font-semibold text-slate-700">
                    Default Sidebar State
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Choose whether the desktop navigation sidebar starts
                    expanded or collapsed.
                  </p>

                  <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() =>
                        setAppearanceForm((prev) => ({
                          ...prev,
                          sidebarCollapsed: false,
                        }))
                      }
                      aria-pressed={!appearanceForm.sidebarCollapsed}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-150 ${
                        !appearanceForm.sidebarCollapsed
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <PanelLeft className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Expanded Sidebar
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Full icon and label navigation
                          </p>
                        </div>
                      </div>
                      <Monitor className="h-4 w-4 text-slate-400" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setAppearanceForm((prev) => ({
                          ...prev,
                          sidebarCollapsed: true,
                        }))
                      }
                      aria-pressed={Boolean(appearanceForm.sidebarCollapsed)}
                      className={`flex items-center justify-between gap-3 rounded-xl border p-4 text-left transition-all duration-150 ${
                        appearanceForm.sidebarCollapsed
                          ? 'border-blue-600 bg-blue-50/40 ring-2 ring-blue-600/20'
                          : 'border-slate-200 hover:border-slate-300 hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100 text-slate-700">
                          <PanelLeftClose className="h-4 w-4" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-900">
                            Collapsed Sidebar
                          </p>
                          <p className="text-[11px] text-slate-500">
                            Compact icon rail for extra screen width
                          </p>
                        </div>
                      </div>
                      <Monitor className="h-4 w-4 text-slate-400" />
                    </button>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                <button
                  type="button"
                  onClick={() => resetSection('appearance')}
                  disabled={!isAppearanceDirty || isSavingAppearance}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Discard Changes
                </button>
                <button
                  type="submit"
                  disabled={isSavingAppearance}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSavingAppearance
                    ? 'Saving Preferences...'
                    : 'Save Appearance'}
                </button>
              </div>
            </form>
          )}

          {/* 3. NOTIFICATION SETTINGS */}
          {activeSection === 'notifications' && (
            <form
              onSubmit={handleSaveNotifications}
              className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white shadow-xs"
            >
              <div className="border-b border-slate-100 px-6 py-4">
                <h3 className="text-base font-semibold text-slate-900">
                  {activeMeta.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {activeMeta.description} Disabled categories will not create
                  new alerts in your notification feed.
                </p>
              </div>

              <div className="divide-y divide-slate-100 px-6">
                {NOTIFICATION_CATEGORIES.map((category) => (
                  <div
                    key={category.key}
                    className="flex items-center justify-between gap-4 py-4"
                  >
                    <div>
                      <label
                        htmlFor={`notif-toggle-${category.key}`}
                        className="cursor-pointer text-sm font-semibold text-slate-900"
                      >
                        {category.title}
                      </label>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {category.description}
                      </p>
                    </div>
                    <ToggleSwitch
                      id={`notif-toggle-${category.key}`}
                      label={category.title}
                      checked={Boolean(notificationForm[category.key])}
                      onChange={(nextVal) =>
                        setNotificationForm((prev) => ({
                          ...prev,
                          [category.key]: nextVal,
                        }))
                      }
                    />
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                <button
                  type="button"
                  onClick={() => resetSection('notifications')}
                  disabled={!isNotificationsDirty || isSavingNotifications}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Discard Changes
                </button>
                <button
                  type="submit"
                  disabled={isSavingNotifications}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                >
                  <Save className="h-3.5 w-3.5" />
                  {isSavingNotifications
                    ? 'Saving Preferences...'
                    : 'Save Notification Settings'}
                </button>
              </div>
            </form>
          )}

          {/* 4. ACCOUNT SETTINGS */}
          {activeSection === 'account' && (
            <div className="space-y-6">
              {/* Profile Details Form */}
              <form
                onSubmit={handleSaveProfile}
                className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-6 py-4">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">
                      Profile Information
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-500">
                      View your role status and update your personal contact
                      details.
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                      {ROLE_LABELS[user?.role] || user?.role}
                    </span>
                    <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                      {user?.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>

                <div className="space-y-4 p-6">
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="account-name"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Full Name
                      </label>
                      <input
                        id="account-name"
                        type="text"
                        value={profileForm.name}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            name: e.target.value,
                          }))
                        }
                        required
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="account-phone"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Phone Number
                      </label>
                      <input
                        id="account-phone"
                        type="text"
                        value={profileForm.phone}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            phone: e.target.value,
                          }))
                        }
                        required
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="account-email"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Email Address
                      </label>
                      <input
                        id="account-email"
                        type="email"
                        value={profileForm.email}
                        onChange={(e) =>
                          setProfileForm((prev) => ({
                            ...prev,
                            email: e.target.value,
                          }))
                        }
                        required
                        className="mt-1.5 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                    </div>

                    <div>
                      <span className="block text-xs font-semibold text-slate-700">
                        Account Created
                      </span>
                      <div className="mt-1.5 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-sm text-slate-600 tabular-nums">
                        {formatDateTime(user?.createdAt)}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                  <button
                    type="button"
                    onClick={() => setProfileForm(savedProfile)}
                    disabled={!isProfileDirty || isSavingProfile}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset Profile
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingProfile}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {isSavingProfile ? 'Saving Profile...' : 'Save Profile'}
                  </button>
                </div>
              </form>

              {/* Change Password Form */}
              <form
                onSubmit={handleChangePassword}
                className="lf-card-enter lf-surface-hover rounded-xl border border-slate-200 bg-white shadow-xs"
              >
                <div className="border-b border-slate-100 px-6 py-4">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-blue-600" />
                    <h3 className="text-base font-semibold text-slate-900">
                      Change Password
                    </h3>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Your current password is required before setting a new
                    password (minimum 8 characters).
                  </p>
                </div>

                <div className="space-y-4 p-6">
                  <div>
                    <label
                      htmlFor="current-password"
                      className="block text-xs font-semibold text-slate-700"
                    >
                      Current Password
                    </label>
                    <div className="relative mt-1.5">
                      <input
                        id="current-password"
                        type={showPasswords.current ? 'text' : 'password'}
                        value={passwordForm.currentPassword}
                        onChange={(e) =>
                          setPasswordForm((prev) => ({
                            ...prev,
                            currentPassword: e.target.value,
                          }))
                        }
                        autoComplete="current-password"
                        required
                        className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-10 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setShowPasswords((prev) => ({
                            ...prev,
                            current: !prev.current,
                          }))
                        }
                        aria-label="Toggle current password visibility"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        {showPasswords.current ? (
                          <EyeOff className="h-4 w-4" />
                        ) : (
                          <Eye className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="new-password"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        New Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="new-password"
                          type={showPasswords.next ? 'text' : 'password'}
                          value={passwordForm.newPassword}
                          onChange={(e) =>
                            setPasswordForm((prev) => ({
                              ...prev,
                              newPassword: e.target.value,
                            }))
                          }
                          autoComplete="new-password"
                          required
                          className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-10 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowPasswords((prev) => ({
                              ...prev,
                              next: !prev.next,
                            }))
                          }
                          aria-label="Toggle new password visibility"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPasswords.next ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="confirm-password"
                        className="block text-xs font-semibold text-slate-700"
                      >
                        Confirm New Password
                      </label>
                      <div className="relative mt-1.5">
                        <input
                          id="confirm-password"
                          type={showPasswords.confirm ? 'text' : 'password'}
                          value={passwordForm.confirmPassword}
                          onChange={(e) =>
                            setPasswordForm((prev) => ({
                              ...prev,
                              confirmPassword: e.target.value,
                            }))
                          }
                          autoComplete="new-password"
                          required
                          className="w-full rounded-lg border border-slate-200 py-2 pl-3 pr-10 text-sm text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/15"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setShowPasswords((prev) => ({
                              ...prev,
                              confirm: !prev.confirm,
                            }))
                          }
                          aria-label="Toggle confirmation password visibility"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                        >
                          {showPasswords.confirm ? (
                            <EyeOff className="h-4 w-4" />
                          ) : (
                            <Eye className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-6 py-4">
                  <button
                    type="button"
                    onClick={() =>
                      setPasswordForm({
                        currentPassword: '',
                        newPassword: '',
                        confirmPassword: '',
                      })
                    }
                    disabled={!isPasswordDirty || isSavingPassword}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Clear Fields
                  </button>
                  <button
                    type="submit"
                    disabled={isSavingPassword}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-blue-700 disabled:opacity-60"
                  >
                    <KeyRound className="h-3.5 w-3.5" />
                    {isSavingPassword ? 'Updating Password...' : 'Update Password'}
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default SettingsPage;
