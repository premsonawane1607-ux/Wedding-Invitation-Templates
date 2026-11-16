
document.addEventListener("DOMContentLoaded", () => {

    // 1. OPENING CARD

    const invitationCard =
        document.getElementById("invitationCard");

    const openButton =
        document.getElementById("openInvitation");

    const wrapper =
        document.querySelector(".invitation-wrapper");

    if (invitationCard && openButton && wrapper) {

        openButton.addEventListener("click", () => {

            if (invitationCard.classList.contains("is-open")) {
                return;
            }

            invitationCard.classList.add("is-open");

            openButton.setAttribute("aria-expanded", "true");

            wrapper.classList.remove("is-closed");

        });

    }


    // 2. SCROLL REVEAL ANIMATIONS

    const sections = document.querySelectorAll(
        ".invitation-section, .events-section, .venue-section, .rsvp-section, .footer-section"
    );

    const eventCards = document.querySelectorAll(".event-card");

    const revealElements = [
        ...sections,
        ...eventCards
    ];

    revealElements.forEach(element => {
        element.classList.add("reveal");
    });

    if ("IntersectionObserver" in window) {

        const observer = new IntersectionObserver((entries) => {

            entries.forEach(entry => {

                if (entry.isIntersecting) {

                    entry.target.classList.add("visible");

                    observer.unobserve(entry.target);

                }

            });

        }, {
            threshold: 0.15
        });

        revealElements.forEach(element => {
            observer.observe(element);
        });

    } else {

        revealElements.forEach(element => {
            element.classList.add("visible");
        });

    }

});
