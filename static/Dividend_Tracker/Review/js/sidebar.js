// Load the existing shared sidebar after the Review page shell is ready.
export async function loadSidebar() {
  const container = document.getElementById('sidebar');
  if (!container) return;

  try {
    const response = await fetch('../Sidebar/Sidebar.html');
    if (!response.ok) throw new Error(`Sidebar HTML: ${response.status} ${response.statusText}`);
    container.innerHTML = await response.text();

    if (!document.getElementById('sidebar-styles')) {
      const link = document.createElement('link');
      link.id = 'sidebar-styles';
      link.rel = 'stylesheet';
      link.href = '../Sidebar/Sidebar.css';
      document.head.appendChild(link);
    }

    if (!document.getElementById('sidebar-script')) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.id = 'sidebar-script';
        script.src = '../Sidebar/Sidebar.js';
        script.onload = resolve;
        script.onerror = () => reject(new Error('Sidebar JavaScript could not be loaded'));
        document.body.appendChild(script);
      });
    }
  } catch (error) {
    // The research page can still be used if the optional sidebar is unavailable.
    console.warn('Sidebar could not be initialized:', error.message);
  }
}
