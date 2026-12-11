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
            throw new Error('Sidebar container #sidebar was not found');
        }

        // Inject sidebar HTML
        sidebarContainer.innerHTML = html;

        // Load CSS
        if (!document.querySelector('#sidebar-styles')) {

            const link = document.createElement('link');

            link.id = 'sidebar-styles';
            link.rel = 'stylesheet';
            link.href = '../Sidebar/Sidebar.css';

            document.head.appendChild(link);

        }

        // Load sidebar JS after HTML has been inserted
        if (!document.querySelector('#sidebar-script')) {

            const script = document.createElement('script');

            script.id = 'sidebar-script';
            script.src = '../Sidebar/Sidebar.js';

            script.onload = () => {
                console.log('Sidebar initialized');
            };

            script.onerror = () => {
                console.error('Sidebar JavaScript could not be loaded');
            };

            document.body.appendChild(script);

        }

    })
    .catch(error => console.warn(error.message));