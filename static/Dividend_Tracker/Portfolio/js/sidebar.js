fetch('../Sidebar/Sidebar.html')
    .then(response => {
        if (!response.ok) {
            throw new Error('Sidebar could not be loaded');
        }
        return response.text();
    })
    .then(html => {
        const sidebarContainer = document.getElementById('sidebar');

        if (!sidebarContainer) {
            throw new Error('Sidebar container not found');
        }

        sidebarContainer.innerHTML = html;

        if (!document.querySelector('#sidebar-styles')) {
            const link = document.createElement('link');
            link.id = 'sidebar-styles';
            link.rel = 'stylesheet';
            link.href = '../Sidebar/Sidebar.css';
            document.head.appendChild(link);
        }

        if (!document.querySelector('#sidebar-script')) {
            const script = document.createElement('script');
            script.id = 'sidebar-script';
            script.src = '../Sidebar/Sidebar.js';
            document.body.appendChild(script);
        }
    })
    .catch(error => console.warn(error.message));