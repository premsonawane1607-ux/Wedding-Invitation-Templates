
/* ==========================================
   TEMPLATE 02 - FLORAL LUXURY
   CINEMATIC ANIMATION ENGINE
========================================== */

document.addEventListener("DOMContentLoaded", () => {

    const envelope = document.querySelector(".envelope");
    const flap = document.querySelector(".envelope-flap");
    const seal = document.querySelector(".wax-seal");
    const letter = document.querySelector(".invitation-letter");

    const openButton = document.getElementById("openInvitation");
    const openingScreen = document.querySelector(".opening-screen");
    const content = document.getElementById("invitationContent");

    const petalContainer = document.querySelector(".petal-container");

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    let isOpened = false;

    /* =====================================
       1. FLOATING ROSE PETALS
    ===================================== */

    const petals = ["✿", "❀", "❁", "✧"];

    function createPetals() {

        if (reducedMotion || !petalContainer) return;

        for (let i = 0; i < 22; i++) {

            const petal = document.createElement("span");

            petal.className = "petal";
            petal.textContent =
                petals[Math.floor(Math.random() * petals.length)];

            petal.style.left = Math.random() * 100 + "%";
            petal.style.fontSize =
                (12 + Math.random() * 18) + "px";

            petal.style.animationDuration =
                (8 + Math.random() * 12) + "s";

            petal.style.animationDelay =
                (-Math.random() * 15) + "s";

            petalContainer.appendChild(petal);
        }
    }

    createPetals();

    /* =====================================
       2. ENVELOPE OPENING
    ===================================== */

    function openEnvelope() {

        if (isOpened) return;

        isOpened = true;

        openButton.disabled = true;
        openButton.textContent = "Opening Your Invitation...";

        if (reducedMotion || typeof gsap === "undefined") {

            flap.style.transform = "rotateX(180deg)";
            seal.style.opacity = "0";
            letter.style.transform = "translateY(-130px)";

            setTimeout(showInvitation, 900);

            return;
        }

        const timeline = gsap.timeline({
            defaults: {
                ease: "power3.inOut"
            }
        });

        /* Wax seal disappears */

        timeline.to(seal, {
            scale: 0,
            rotation: 180,
            opacity: 0,
            duration: 0.5
        });

        /* Envelope flap opens */

        timeline.to(flap, {
            rotateX: 180,
            duration: 1,
            transformOrigin: "top center",
            ease: "power2.inOut"
        }, "-=0.1");

        /* Letter slides upward */

        timeline.to(letter, {
            y: -130,
            duration: 1.1,
            ease: "power3.out"
        }, "-=0.3");

        /* Envelope exits */

        timeline.to(envelope, {
            scale: 0.85,
            opacity: 0,
            y: -80,
            duration: 0.8
        }, "+=0.3");

        timeline.call(showInvitation);
    }

    /* =====================================
       3. SHOW MAIN INVITATION
    ===================================== */

    function showInvitation() {

        openingScreen.style.display = "none";

        content.classList.add("is-visible");

        window.scrollTo({
            top: 0,
            behavior: reducedMotion ? "instant" : "smooth"
        });

        if (!reducedMotion && typeof gsap !== "undefined") {

            const hero = document.querySelector(".floral-hero");

            const heroElements = [
                hero.querySelector(".eyebrow"),
                hero.querySelector(".hero-names"),
                hero.querySelector(".hero-date"),
                hero.querySelector(".hero-message")
            ];

            gsap.fromTo(
                heroElements,
                {
                    opacity: 0,
                    y: 45,
                    filter: "blur(8px)"
                },
                {
                    opacity: 1,
                    y: 0,
                    filter: "blur(0px)",
                    duration: 1.3,
                    stagger: 0.3,
                    ease: "power3.out"
                }
            );
        }

        setupScrollAnimations();
    }

    openButton.addEventListener("click", openEnvelope);

    /* =====================================
       4. SCROLL REVEAL ANIMATIONS
    ===================================== */

    function setupScrollAnimations() {

        const revealElements = document.querySelectorAll(
            ".story-section, .celebration-section, " +
            ".venue-section, .rsvp-section, footer"
        );

        if (reducedMotion) {
            revealElements.forEach(el => {
                el.style.opacity = "1";
            });
            return;
        }

        if (typeof gsap === "undefined" ||
            typeof ScrollTrigger === "undefined") {

            revealElements.forEach(el => {
                el.style.opacity = "1";
            });

            return;
        }

        gsap.registerPlugin(ScrollTrigger);

        revealElements.forEach(section => {

            const heading = section.querySelector("h2");
            const eyebrow = section.querySelector(".eyebrow");
            const paragraph = section.querySelector("p");

            const elements = [
                eyebrow,
                heading,
                paragraph
            ].filter(Boolean);

            gsap.fromTo(
                elements,
                {
                    opacity: 0,
                    y: 55,
                    filter: "blur(5px)"
                },
                {
                    opacity: 1,
                    y: 0,
                    filter: "blur(0px)",
                    duration: 1.2,
                    stagger: 0.2,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: section,
                        start: "top 80%",
                        once: true
                    }
                }
            );
        });

        /* Event cards appear one after another */

        gsap.fromTo(
            ".floral-event",
            {
                opacity: 0,
                y: 100,
                rotateX: -15,
                scale: 0.9
            },
            {
                opacity: 1,
                y: 0,
                rotateX: 0,
                scale: 1,
                duration: 1.1,
                stagger: 0.25,
                ease: "back.out(1.4)",
                scrollTrigger: {
                    trigger: ".event-grid",
                    start: "top 80%",
                    once: true
                }
            }
        );

    }

});
