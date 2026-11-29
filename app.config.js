// Extends app.json. When EXPO_PUBLIC_BASE_URL is set (GitHub Pages build), the web app is served from that sub-path.
module.exports = ({ config }) => {
  const baseUrl = process.env.EXPO_PUBLIC_BASE_URL;
  if (!baseUrl) return config;
  return { ...config, experiments: { ...config.experiments, baseUrl } };
};
