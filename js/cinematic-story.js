
/* ============================================
   NOIR ÉTERNEL
   TEMPLATE 03 — CINEMATIC ANIMATION ENGINE
============================================ */

document.addEventListener("DOMContentLoaded", () => {

    const intro = document.querySelector("#introScreen");
    const enterButton = document.querySelector("#enterExperience");
    const main = document.querySelector("#mainExperience");

    if (!intro || !enterButton || !main) return;

    const reducedMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
    ).matches;

    const isMobile = window.matchMedia(
        "(max-width: 600px)"
    ).matches;

    let experienceStarted = false;

    // =========================================
    // INITIAL PAGE STATE
    // =========================================

    document.body.style.overflow = "hidden";

    // =========================================
    // ENTER EXPERIENCE
    // =========================================

    function enterExperience() {

        if (experienceStarted) return;

        experienceStarted = true;

        if (reducedMotion || typeof gsap === "undefined") {

            intro.style.display = "none";
            main.style.visibility = "visible";
            main.style.opacity = "1";

            document.body.style.overflow = "";

            initializeExperience(false);

            return;
        }

        const opening = gsap.timeline({
            onComplete: () => {
                intro.style.display = "none";
                document.body.style.overflow = "";
                initializeExperience(true);
            }
        });

        opening
            .to(".intro-title", {
                scale: 1.15,
                opacity: 0,
                duration: 0.65,
                ease: "power3.in"
            })

            .to(".intro-orbit", {
                scale: 2.5,
                opacity: 0,
                duration: 0.7
            }, "-=0.5")

            .to(".intro-screen", {
                clipPath: "inset(50% 0 50% 0)",
                duration: 1.1,
                ease: "power4.inOut"
            }, "-=0.2")

            .set(main, {
                visibility: "visible",
                opacity: 1
            });
    }

    enterButton.addEventListener("click", enterExperience);


    // =========================================
    // EXPERIENCE INITIALIZATION
    // =========================================

    function initializeExperience(useGSAP) {

        if (useGSAP && typeof gsap !== "undefined") {

            gsap.registerPlugin(ScrollTrigger);

            heroAnimation();
            sectionReveal();
            eventAnimation();
            galleryAnimation();
            featureAnimation();

        }

        initializeTilt();
        initializeNavigation();
    }


    // =========================================
    // HERO ANIMATION
    // =========================================

    function heroAnimation() {

        const timeline = gsap.timeline();

        timeline
            .from(".experience-nav", {
                y: -35,
                opacity: 0,
                duration: 1
            })

            .from(".hero-kicker", {
                y: 30,
                opacity: 0,
                duration: 0.8
            }, "-=0.4")

            .from(".name-bride", {
                y: 100,
                opacity: 0,
                rotateX: -35,
                duration: 1.3,
                ease: "power4.out"
            }, "-=0.3")

            .from(".name-amp", {
                scale: 0,
                opacity: 0,
                duration: 0.7
            }, "-=0.6")

            .from(".name-groom", {
                y: 100,
                opacity: 0,
                rotateX: 35,
                duration: 1.3,
                ease: "power4.out"
            }, "-=0.4")

            .from([
                ".hero-divider",
                ".hero-description",
                ".discover-link"
            ], {
                y: 25,
                opacity: 0,
                stagger: 0.2,
                duration: 0.9
            }, "-=0.5")

            .from([
                ".hero-topline",
                ".hero-bottomline",
                ".hero-side-label"
            ], {
                opacity: 0,
                duration: 1
            }, "-=0.7");

        // Slow cinematic background movement

        gsap.to(".hero-light", {
            scale: 1.12,
            duration: 6,
            repeat: -1,
            yoyo: true,
            ease: "sine.inOut"
        });

    }


    // =========================================
    // SCROLL REVEAL ANIMATIONS
    // =========================================

    function sectionReveal() {

        const sections = [
            ".story-heading",
            ".story-copy",
            ".story-bottom",
            ".celebration-heading",
            ".gallery-heading",
            ".venue-card",
            ".rsvp-section > *:not(.rsvp-orbit)"
        ];

        sections.forEach(selector => {

            gsap.utils.toArray(selector).forEach(element => {

                gsap.from(element, {
                    y: 65,
                    opacity: 0,
                    duration: 1.1,
                    ease: "power3.out",

                    scrollTrigger: {
                        trigger: element,
                        start: "top 85%",
                        once: true
                    }
                });

            });

        });

    }


    // =========================================
    // 3D EVENT CARD ANIMATION
    // =========================================

    function eventAnimation() {

        const cards = gsap.utils.toArray(".event-panel");

        cards.forEach((card, index) => {

            gsap.from(card, {

                y: 90,
                opacity: 0,
                rotateX: -12,
                duration: 1.1,
                delay: index * 0.12,
                ease: "power3.out",

                scrollTrigger: {
                    trigger: card,
                    start: "top 90%",
                    once: true
                }

            });

        });

    }


    // =========================================
    // GALLERY ANIMATION
    // =========================================

    function galleryAnimation() {

        const items = gsap.utils.toArray(".gallery-item");

        items.forEach((item, index) => {

            gsap.from(item, {

                y: 100,
                opacity: 0,
                scale: 0.9,
                rotateY: index % 2 === 0 ? -8 : 8,
                duration: 1.2,
                ease: "power3.out",

                scrollTrigger: {
                    trigger: item,
                    start: "top 85%",
                    once: true
                }

            });

        });

    }


    // =========================================
    // FEATURE PANEL ANIMATION
    // =========================================

    function featureAnimation() {

        gsap.from(".feature-panel", {

            scale: 0.88,
            opacity: 0,
            duration: 1.4,
            ease: "power3.out",

            scrollTrigger: {
                trigger: ".feature-section",
                start: "top 80%",
                once: true
            }

        });

        gsap.from(".feature-content", {

            x: -80,
            opacity: 0,
            duration: 1.2,
            delay: 0.25,

            scrollTrigger: {
                trigger: ".feature-panel",
                start: "top 75%",
                once: true
            }

        });

    }


    // =========================================
    // 3D TILT INTERACTION
    // =========================================

    function initializeTilt() {

        if (isMobile) return;

        const cards = document.querySelectorAll(
            ".event-panel, .feature-panel"
        );

        cards.forEach(card => {

            card.addEventListener("mousemove", event => {

                const rect = card.getBoundingClientRect();

                const x = event.clientX - rect.left;
                const y = event.clientY - rect.top;

                const centerX = rect.width / 2;
                const centerY = rect.height / 2;

                const rotateY = (x - centerX) / centerX * 3;
                const rotateX = (centerY - y) / centerY * 3;

                card.style.transform =
                    `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;

            });

            card.addEventListener("mouseleave", () => {

                card.style.transform = "";

            });

        });

    }


    // =========================================
    // NAVIGATION
    // =========================================

    function initializeNavigation() {

        const links = document.querySelectorAll(
            '.experience-nav a[href^="#"]'
        );

        links.forEach(link => {

            link.addEventListener("click", event => {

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

    }


    // =========================================
    // MOBILE SAFETY
    // =========================================

    window.addEventListener("resize", () => {

        if (window.innerWidth <= 600) {

            document.querySelectorAll(".event-panel").forEach(card => {
                card.style.transform = "";
            });

        }

    });

});
