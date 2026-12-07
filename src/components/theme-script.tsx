export function ThemeScript() {
  const code = `
(() => {
  try {
    const key = 'seller-dashboard-theme';
    const stored = localStorage.getItem(key);
    const theme = stored === 'light' || stored === 'dark' ? stored : 'dark';
    const root = document.documentElement;
    root.classList.remove('light', 'dark');
    root.classList.add(theme);
  } catch (_) {}
})();`;

  return <script dangerouslySetInnerHTML={{ __html: code }} />;
}
