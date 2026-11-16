
/* ==========================================
   MODERN ÉLÉGANCE
   ROYAL PALACE ANIMATION ENGINE
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const openingScreen = document.getElementById("openingScreen");
    const openButton = document.getElementById("openInvitation");
    const mainInvitation = document.getElementById("mainInvitation");

    if (!openingScreen || !openButton || !mainInvitation) {
        console.error("Modern Elegance: Required HTML elements are missing.");
        return;
    }

    let invitationOpened = false;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    // ======================================
    // 01. FLOATING PARTICLES
    // ======================================

    function createOpeningParticles() {

        const container = document.querySelector(".opening-particles");

        if (!container || reducedMotion) return;

        for (let i = 0; i < 22; i++) {

            const particle = document.createElement("span");

            particle.className = "opening-particle";

            particle.style.cssText = `
                position:absolute;
                width:${Math.random() * 4 + 2}px;
                height:${Math.random() * 4 + 2}px;
                left:${Math.random() * 100}%;
                top:${Math.random() * 100}%;
                border-radius:50%;
                background:#f2dfb2;
                opacity:${Math.random() * 0.5 + 0.2};
                box-shadow:0 0 12px #d6b36a;
                pointer-events:none;
            `;

            container.appendChild(particle);

            if (window.gsap) {
                gsap.to(particle, {
                    y: -45 - Math.random() * 65,
                    opacity: 0.1,
                    duration: 2 + Math.random() * 3,
                    repeat: -1,
                    yoyo: true,
                    delay: Math.random() * 3
                });
            }
        }
    }


    // ======================================
    // 02. FLOATING PALACE PETALS
    // ======================================

    function createPetals() {

        const container = document.querySelector(".floating-petals");

        if (!container || reducedMotion) return;

        for (let i = 0; i < 16; i++) {

            const petal = document.createElement("span");

            petal.className = "petal";

            petal.style.left = Math.random() * 100 + "%";

            petal.style.animationDuration =
                (8 + Math.random() * 9) + "s";

            petal.style.animationDelay =
                (-Math.random() * 15) + "s";

            petal.style.opacity =
                (0.25 + Math.random() * 0.5);

            container.appendChild(petal);
        }
    }


    // ======================================
    // 03. OPEN WEDDING INVITATION
    // ======================================

    function openWeddingInvitation() {

        if (invitationOpened) return;

        invitationOpened = true;

        openButton.disabled = true;

        openingScreen.classList.add("is-opening");

        const revealDelay = reducedMotion ? 0 : 1200;

        window.setTimeout(() => {

            openingScreen.style.display = "none";

            mainInvitation.hidden = false;
            mainInvitation.inert = false;

            window.scrollTo(0, 0);

            if (window.gsap && !reducedMotion) {
                animateMainInvitation();
            } else {
                mainInvitation.style.opacity = "1";
                mainInvitation.style.visibility = "visible";
            }

            createPetals();

            initializeScrollAnimations();

        }, revealDelay);
    }

    openButton.addEventListener("click", openWeddingInvitation);


    // ======================================
    // 04. MAIN PALACE REVEAL
    // ======================================

    function animateMainInvitation() {

        mainInvitation.style.visibility = "visible";

        gsap.fromTo(
            mainInvitation,
            {
                opacity: 0
            },
            {
                opacity: 1,
                duration: 1.4,
                ease: "power2.out"
            }
        );

        const timeline = gsap.timeline({
            defaults: {
                ease: "power3.out"
            }
        });

        timeline
            .from(".palace-sky", {
                scale: 1.2,
                duration: 2.5
            })
            .from(".palace-overlay", {
                opacity: 0,
                duration: 1.5
            }, "-=2")
            .from(".hero-frame", {
                y: 55,
                opacity: 0,
                scale: 0.96,
                duration: 1.4
            }, "-=1.3")
            .from(".hero-eyebrow, .hero-ornament, .hero-invitation", {
                y: 20,
                opacity: 0,
                stagger: 0.18,
                duration: 0.8
            }, "-=0.7")
            .from(".bride-name, .couple-ampersand, .groom-name", {
                y: 45,
                opacity: 0,
                stagger: 0.3,
                duration: 1.1
            }, "-=0.4")
            .from(".hero-caption, .hero-divider, .hero-date, .hero-location", {
                y: 20,
                opacity: 0,
                stagger: 0.2,
                duration: 0.8
            }, "-=0.4")
            .from(".hero-scroll", {
                y: 15,
                opacity: 0,
                duration: 0.7
            }, "-=0.2");

    }


    // ======================================
    // 05. SCROLL ANIMATIONS
    // ======================================

    function initializeScrollAnimations() {

        if (!window.gsap || reducedMotion) return;

        if (window.ScrollTrigger) {
            gsap.registerPlugin(ScrollTrigger);
        }

        if (!window.ScrollTrigger) return;

        // Story section

        gsap.from(".welcome-section > *", {
            scrollTrigger: {
                trigger: ".welcome-section",
                start: "top 80%"
            },
            y: 40,
            opacity: 0,
            stagger: 0.18,
            duration: 1,
            ease: "power3.out"
        });

        // Event cards

        gsap.from(".event-card", {
            scrollTrigger: {
                trigger: ".event-list",
                start: "top 80%"
            },
            y: 65,
            opacity: 0,
            stagger: 0.25,
            duration: 1,
            ease: "power3.out"
        });

        // Gallery

        gsap.from(".gallery-item", {
            scrollTrigger: {
                trigger: ".gallery-grid",
                start: "top 80%"
            },
            y: 50,
            opacity: 0,
            stagger: 0.2,
            duration: 1.1,
            ease: "power3.out"
        });

        // Venue

        gsap.from(".venue-frame", {
            scrollTrigger: {
                trigger: ".royal-venue",
                start: "top 80%"
            },
            scale: 0.93,
            opacity: 0,
            duration: 1.2,
            ease: "power3.out"
        });

        // RSVP

        gsap.from(".royal-rsvp > *", {
            scrollTrigger: {
                trigger: ".royal-rsvp",
                start: "top 80%"
            },
            y: 35,
            opacity: 0,
            stagger: 0.18,
            duration: 0.9,
            ease: "power3.out"
        });

        ScrollTrigger.refresh();
    }


    // ======================================
    // 06. IMAGE FALLBACK
    // ======================================

    document.querySelectorAll(".gallery-item img").forEach((img) => {

        img.addEventListener("error", () => {

            img.style.display = "none";

            const figure = img.closest(".gallery-item");

            if (figure) {
                figure.style.background =
                    "linear-gradient(135deg, #704958, #281923)";
            }

            console.warn("Gallery image could not load:", img.src);
        });

    });


    // ======================================
    // 07. NAVIGATION SMOOTH SCROLL
    // ======================================

    document.querySelectorAll(
        '.palace-nav a[href^="#"], .hero-scroll[href^="#"]'
    ).forEach((link) => {

        link.addEventListener("click", (event) => {

            const target = document.querySelector(
                link.getAttribute("href")
            );

            if (!target) return;

            event.preventDefault();

            target.scrollIntoView({
                behavior: reducedMotion ? "auto" : "smooth",
                block: "start"
            });

        });

    });


    // ======================================
    // 08. INITIALIZE
    // ======================================

    createOpeningParticles();

    console.log(
        "Modern Elegance initialized successfully."
    );

});
