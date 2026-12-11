(() => {

    const sidenav = document.getElementById("sidenav");
    const toggleBtn = document.getElementById("sidebarToggle");
    const closeBtn = document.getElementById("sidebarClose");
    const overlay = document.getElementById("sidebarOverlay");

    if (!sidenav || !toggleBtn || !overlay) {
        console.error("Sidebar elements were not found.");
        return;
    }

    const toggleIcon = toggleBtn.querySelector(".toggle-icon");
    const links = [...sidenav.querySelectorAll(".nav-link")];

    // =====================================
    // OPEN
    // =====================================

    function openSidebar() {

        sidenav.classList.add("open");
        overlay.classList.add("visible");

        toggleBtn.setAttribute("aria-expanded", "true");
        toggleBtn.setAttribute("aria-label", "Close navigation");

        if (toggleIcon) toggleIcon.textContent = "×";

        document.body.classList.add("sidebar-open");

    }

    // =====================================
    // CLOSE
    // =====================================

    function closeSidebar() {

        sidenav.classList.remove("open");
        overlay.classList.remove("visible");

        toggleBtn.setAttribute("aria-expanded", "false");
        toggleBtn.setAttribute("aria-label", "Open navigation");

        if (toggleIcon) toggleIcon.textContent = "☰";

        document.body.classList.remove("sidebar-open");

    }

    // =====================================
    // TOGGLE
    // =====================================

    toggleBtn.addEventListener("click", () => {

        if (sidenav.classList.contains("open")) {
            closeSidebar();
        } else {
            openSidebar();
        }

    });

    // =====================================
    // CLOSE BUTTON
    // =====================================

    if (closeBtn) {
        closeBtn.addEventListener("click", closeSidebar);
    }

    // =====================================
    // OVERLAY
    // =====================================

    overlay.addEventListener("click", closeSidebar);

    // =====================================
    // CLICK OUTSIDE
    // =====================================

    document.addEventListener("click", (e) => {

        if (!sidenav.classList.contains("open")) return;

        if (sidenav.contains(e.target)) return;
        if (toggleBtn.contains(e.target)) return;

        closeSidebar();

    });

    // =====================================
    // ESCAPE
    // =====================================

    document.addEventListener("keydown", (e) => {

        if (e.key === "Escape" &&
            sidenav.classList.contains("open")) {

            closeSidebar();

        }

    });

    // =====================================
    // ACTIVE PAGE
    // =====================================

    links.forEach(link => {

        const href = link.getAttribute("href");

        if (!href || href.startsWith("http")) return;

        try {

            const linkPath = new URL(
                href,
                window.location.href
            ).pathname;

            if (window.location.pathname === linkPath) {

                link.classList.add("active");
                link.setAttribute("aria-current", "page");

            }

        } catch (error) {

            console.warn("Could not resolve sidebar link:", href);

        }

    });

    console.log("Sidebar successfully initialized.");

})();


