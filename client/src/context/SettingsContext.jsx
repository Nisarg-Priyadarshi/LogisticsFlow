import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { useAuth } from './AuthContext';
import { getSettingsRequest } from '../services/settingsService';
import { setDateDisplayConfig } from '../utils/deliveryFormatters';

const DEFAULT_GENERAL_SETTINGS = {
  appName: 'LogisticsFlow',
  companyName: 'LogisticsFlow Enterprise',
  timezone: 'Asia/Kolkata',
  dateFormat: 'MMM D, YYYY',
};

const DEFAULT_APPEARANCE = {
  theme: 'light',
  sidebarCollapsed: false,
};

const DEFAULT_NOTIFICATIONS = {
  newAssignments: true,
  assignmentResponses: true,
  deliveryStatusUpdates: true,
  failedDeliveries: true,
  successfulDeliveries: true,
  returnedDeliveries: true,
};

const SettingsContext = createContext(null);

const applyDocumentTheme = (theme) => {
  if (typeof document === 'undefined') return;
  const resolved = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = resolved;
  document.documentElement.classList.toggle('dark', resolved === 'dark');
  document.documentElement.style.colorScheme = resolved;
};

export function SettingsProvider({ children }) {
  const { user, isAuthenticated, updateUser } = useAuth();

  const [generalSettings, setGeneralSettings] = useState(
    DEFAULT_GENERAL_SETTINGS
  );
  const [appearance, setAppearance] = useState(DEFAULT_APPEARANCE);
  const [notifications, setNotifications] = useState(DEFAULT_NOTIFICATIONS);
  const [isLoadingSettings, setIsLoadingSettings] = useState(false);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);

  // Immediately hydrate user appearance/notification defaults from AuthContext user
  useEffect(() => {
    if (!isAuthenticated || !user) {
      setGeneralSettings(DEFAULT_GENERAL_SETTINGS);
      setAppearance(DEFAULT_APPEARANCE);
      setNotifications(DEFAULT_NOTIFICATIONS);
      setHasUnsavedChanges(false);
      applyDocumentTheme('light');
      setDateDisplayConfig({
        timezone: DEFAULT_GENERAL_SETTINGS.timezone,
        dateFormat: DEFAULT_GENERAL_SETTINGS.dateFormat,
      });
      return;
    }

    const prefs = user.preferences || {};
    if (prefs.appearance) {
      setAppearance({
        theme: prefs.appearance.theme === 'dark' ? 'dark' : 'light',
        sidebarCollapsed: Boolean(prefs.appearance.sidebarCollapsed),
      });
    }
    if (prefs.notifications) {
      setNotifications({
        ...DEFAULT_NOTIFICATIONS,
        ...prefs.notifications,
      });
    }
  }, [isAuthenticated, user]);

  // Fetch authoritative persisted general + user settings from MongoDB when authenticated
  useEffect(() => {
    if (!isAuthenticated || !user?.id) return;

    let isMounted = true;
    setIsLoadingSettings(true);

    getSettingsRequest()
      .then((res) => {
        if (!isMounted) return;
        const data = res?.data;
        if (data?.general) {
          setGeneralSettings({
            ...DEFAULT_GENERAL_SETTINGS,
            ...data.general,
          });
        }
        if (data?.appearance) {
          setAppearance({
            theme: data.appearance.theme === 'dark' ? 'dark' : 'light',
            sidebarCollapsed: Boolean(data.appearance.sidebarCollapsed),
          });
        }
        if (data?.notifications) {
          setNotifications({
            ...DEFAULT_NOTIFICATIONS,
            ...data.notifications,
          });
        }
      })
      .catch(() => {
        // Keep defaults / user preferences already hydrated if fetch transiently fails
      })
      .finally(() => {
        if (isMounted) setIsLoadingSettings(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isAuthenticated, user?.id]);

  // Apply theme attribute to document root
  useEffect(() => {
    applyDocumentTheme(appearance.theme);
  }, [appearance.theme]);

  // Apply general branding & date formatting globally
  useEffect(() => {
    if (typeof document !== 'undefined') {
      const appName = generalSettings.appName || DEFAULT_GENERAL_SETTINGS.appName;
      const companyName =
        generalSettings.companyName || DEFAULT_GENERAL_SETTINGS.companyName;
      document.title = `${appName} — ${companyName}`;
    }

    setDateDisplayConfig({
      timezone: generalSettings.timezone,
      dateFormat: generalSettings.dateFormat,
    });
  }, [
    generalSettings.appName,
    generalSettings.companyName,
    generalSettings.timezone,
    generalSettings.dateFormat,
  ]);

  // Warn before browser refresh / tab close when Settings has unsaved changes
  useEffect(() => {
    if (!hasUnsavedChanges) return undefined;
    const handleBeforeUnload = (event) => {
      event.preventDefault();
      event.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [hasUnsavedChanges]);

  const confirmLeaveUnsaved = useCallback(() => {
    if (!hasUnsavedChanges) return true;
    return window.confirm(
      'You have unsaved changes in Settings. Leave without saving?'
    );
  }, [hasUnsavedChanges]);

  const applyGeneralSettings = useCallback((nextGeneral) => {
    setGeneralSettings((prev) => ({ ...prev, ...nextGeneral }));
  }, []);

  const applyAppearance = useCallback(
    (nextAppearance, updatedUser = null) => {
      setAppearance((prev) => ({
        theme:
          nextAppearance?.theme === 'dark'
            ? 'dark'
            : nextAppearance?.theme === 'light'
              ? 'light'
              : prev.theme,
        sidebarCollapsed:
          typeof nextAppearance?.sidebarCollapsed === 'boolean'
            ? nextAppearance.sidebarCollapsed
            : prev.sidebarCollapsed,
      }));
      if (updatedUser) {
        updateUser(updatedUser);
      }
    },
    [updateUser]
  );

  const applyNotifications = useCallback(
    (nextNotifications, updatedUser = null) => {
      setNotifications((prev) => ({ ...prev, ...nextNotifications }));
      if (updatedUser) {
        updateUser(updatedUser);
      }
    },
    [updateUser]
  );

  const value = useMemo(
    () => ({
      generalSettings,
      appearance,
      notifications,
      isLoadingSettings,
      hasUnsavedChanges,
      setHasUnsavedChanges,
      confirmLeaveUnsaved,
      applyGeneralSettings,
      applyAppearance,
      applyNotifications,
    }),
    [
      generalSettings,
      appearance,
      notifications,
      isLoadingSettings,
      hasUnsavedChanges,
      confirmLeaveUnsaved,
      applyGeneralSettings,
      applyAppearance,
      applyNotifications,
    ]
  );

  return (
    <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within a SettingsProvider');
  }
  return context;
}
