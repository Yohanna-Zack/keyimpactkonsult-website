
document.addEventListener("DOMContentLoaded", function () {

    // Automatically update the copyright year.
    const yearElement = document.getElementById("currentYear");

    if (yearElement) {
        yearElement.textContent = new Date().getFullYear();
    }

    // Close the mobile menu after clicking a navigation link.
    const navigation = document.getElementById("mainNavigation");

    const navigationLinks = document.querySelectorAll(
        "#mainNavigation .nav-link, #mainNavigation .btn-brand"
    );

    navigationLinks.forEach(function (link) {
        link.addEventListener("click", function () {

            if (
                navigation &&
                window.innerWidth < 992 &&
                navigation.classList.contains("show") &&
                window.bootstrap
            ) {
                window.bootstrap.Collapse
                    .getOrCreateInstance(navigation)
                    .hide();
            }
        });
    });

    // Keep the Khalifa and Rapha descriptions independent.
    const partnerDescriptionButtons = document.querySelectorAll(
        '[data-bs-target="#khalifaMedicalServicesDescription"],' +
        '[data-bs-target="#raphaSpecialistHospitalDescription"]'
    );

    partnerDescriptionButtons.forEach(function (button) {
        const description = document.querySelector(
            button.dataset.bsTarget
        );

        if (!description) {
            return;
        }

        description.addEventListener("shown.bs.collapse", function () {
            button.textContent = "Read less";
        });

        description.addEventListener("hidden.bs.collapse", function () {
            button.textContent = "Read more";
        });
    });

    // Highlight the active homepage section while scrolling.
    const sections = document.querySelectorAll(
        "header[id], section[id]"
    );

    const navLinks = document.querySelectorAll(
        "#mainNavigation .nav-link"
    );

    if ("IntersectionObserver" in window) {
        const observer = new IntersectionObserver(
            function (entries) {
                entries.forEach(function (entry) {

                    if (!entry.isIntersecting) {
                        return;
                    }

                    navLinks.forEach(function (link) {
                        const isCurrent =
                            link.getAttribute("href") ===
                            "#" + entry.target.id;

                        link.classList.toggle("active", isCurrent);

                        if (isCurrent) {
                            link.setAttribute("aria-current", "location");
                        } else {
                            link.removeAttribute("aria-current");
                        }
                    });
                });
            },
            {
                rootMargin: "-25% 0px -60% 0px"
            }
        );

        sections.forEach(function (section) {
            observer.observe(section);
        });
    }

    // Portfolio category filtering.
    const filterButtons = document.querySelectorAll(
        ".portfolio-filter"
    );

    const portfolioItems = document.querySelectorAll(
        ".portfolio-item"
    );

    const emptyMessage = document.getElementById("portfolioEmpty");

    filterButtons.forEach(function (button) {

        button.addEventListener("click", function () {

            const selectedCategory = button.dataset.filter;
            let visibleItems = 0;

            // Update the selected filter button.
            filterButtons.forEach(function (filterButton) {
                const isActive = filterButton === button;

                filterButton.classList.toggle("active", isActive);
                filterButton.setAttribute(
                    "aria-pressed",
                    String(isActive)
                );
            });

            // Show only matching portfolio cards.
            portfolioItems.forEach(function (item) {

                const matches =
                    selectedCategory === "all" ||
                    item.dataset.category === selectedCategory;

                item.hidden = !matches;

                if (matches) {
                    visibleItems++;
                }
            });

            // Display a message if no projects match.
            if (emptyMessage) {
                emptyMessage.hidden = visibleItems > 0;
            }
        });
    });

});
