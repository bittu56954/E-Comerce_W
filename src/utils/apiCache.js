let settingsCachePromise = null;
let cachedSettings = null;

export const getCachedSettings = async () => {
  if (cachedSettings) {
    return cachedSettings;
  }
  if (!settingsCachePromise) {
    settingsCachePromise = fetch('/api/settings')
      .then(async (res) => {
        if (res.ok) {
          const data = await res.json();
          cachedSettings = data.settings || {};
          return cachedSettings;
        }
        return {};
      })
      .catch((err) => {
        console.error('Error in getCachedSettings:', err);
        return {};
      })
      .finally(() => {
        settingsCachePromise = null;
      });
  }
  return settingsCachePromise;
};

export const invalidateSettingsCache = () => {
  cachedSettings = null;
  settingsCachePromise = null;
};
