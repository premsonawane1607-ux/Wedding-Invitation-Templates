/* ============================================================
   AYESHA & ARMAAN
   TEMPLATE 03 — CINEMATIC LUXURY
   Motion, 3D opening, countdown, RSVP and interaction layer
   ============================================================ */

(function () {
    "use strict";

    const doc = document;
    const root = doc.documentElement;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile = window.matchMedia("(max-width: 760px)").matches;

    const WEDDING_DATE = new Date("2026-12-20T18:00:00+05:30");

    /* Replace with a country-code WhatsApp number, for example: 919876543210.
       Leaving this blank opens WhatsApp with the message ready to forward. */
    const RSVP_WHATSAPP_NUMBER = "";

    const $ = (selector, context = doc) => context.querySelector(selector);
    const $$ = (selector, context = doc) => Array.from(context.querySelectorAll(selector));

    function onReady(callback) {
        if (doc.readyState === "loading") {
            doc.addEventListener("DOMContentLoaded", callback, { once: true });
        } else {
            callback();
        }
    }

    onReady(() => {
        initCountdown();
        initRsvp();
        initShare();
        initScrollChrome();
        createPetalFields();
        initMotion();
        initTilt3D();
        initThreeOpening();
    });

    /* ============================================================
       3D CARD TILT (event cards, arches, map card follow the pointer)
       ============================================================ */

    function initTilt3D() {
        const gsap = window.gsap;
        if (reducedMotion || !gsap) return;
        if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;

        const targets = $$("[data-frame], [data-wedding-arch], .map-card");

        targets.forEach((element) => {
            const strength = 9;

            element.addEventListener("pointermove", (event) => {
                const rect = element.getBoundingClientRect();
                const x = (event.clientX - rect.left) / rect.width - 0.5;
                const y = (event.clientY - rect.top) / rect.height - 0.5;

                gsap.to(element, {
                    rotationY: x * strength * 2,
                    rotationX: -y * strength * 1.6,
                    transformPerspective: 900,
                    transformOrigin: "center center",
                    duration: 0.55,
                    ease: "power2.out",
                    overwrite: "auto"
                });
            });

            element.addEventListener("pointerleave", () => {
                gsap.to(element, {
                    rotationX: 0,
                    rotationY: 0,
                    duration: 0.9,
                    ease: "power3.out",
                    overwrite: "auto"
                });
            });
        });
    }

    /* ============================================================
       COUNTDOWN
       ============================================================ */

    function initCountdown() {
        const daysEl = $("#countdownDays");
        const hoursEl = $("#countdownHours");
        const minutesEl = $("#countdownMinutes");
        const secondsEl = $("#countdownSeconds");
        const messageEl = $("#countdownMessage");
        const gridEl = $("#countdownGrid");

        if (!daysEl || !hoursEl || !minutesEl || !secondsEl) return;

        const previous = {
            days: null,
            hours: null,
            minutes: null,
            seconds: null
        };

        let timer = null;
        let complete = false;

        const pad = (value) => String(Math.max(0, value)).padStart(2, "0");

        function animateValue(el, key, value) {
            if (previous[key] === value) return;

            el.textContent = value;
            previous[key] = value;

            if (reducedMotion || typeof window.gsap === "undefined") return;

            window.gsap.fromTo(
                el,
                { y: -5, opacity: 0.45 },
                {
                    y: 0,
                    opacity: 1,
                    duration: 0.34,
                    ease: "power2.out",
                    overwrite: true
                }
            );
        }

        function updateCountdown() {
            const now = Date.now();
            const distance = WEDDING_DATE.getTime() - now;

            if (distance <= 0) {
                complete = true;
                animateValue(daysEl, "days", "00");
                animateValue(hoursEl, "hours", "00");
                animateValue(minutesEl, "minutes", "00");
                animateValue(secondsEl, "seconds", "00");

                if (messageEl) {
                    messageEl.textContent = "Today is the day — the celebration has begun.";
                }

                if (gridEl) gridEl.classList.add("is-complete");

                if (timer) {
                    window.clearInterval(timer);
                    timer = null;
                }
                return;
            }

            const totalSeconds = Math.floor(distance / 1000);
            const days = Math.floor(totalSeconds / 86400);
            const hours = Math.floor((totalSeconds % 86400) / 3600);
            const minutes = Math.floor((totalSeconds % 3600) / 60);
            const seconds = totalSeconds % 60;

            animateValue(daysEl, "days", pad(days));
            animateValue(hoursEl, "hours", pad(hours));
            animateValue(minutesEl, "minutes", pad(minutes));
            animateValue(secondsEl, "seconds", pad(seconds));
        }

        updateCountdown();

        if (!complete) {
            timer = window.setInterval(updateCountdown, 1000);
        }

        doc.addEventListener("visibilitychange", () => {
            if (doc.hidden) {
                if (timer) {
                    window.clearInterval(timer);
                    timer = null;
                }
                return;
            }

            if (!complete && !timer) {
                updateCountdown();
                timer = window.setInterval(updateCountdown, 1000);
            }
        });
    }

    /* ============================================================
       RSVP DIALOG
       ============================================================ */

    function initRsvp() {
        const dialog = $("#rsvpDialog");
        const form = $("#rsvpForm");
        const success = $("#rsvpSuccess");

        if (!dialog || !form || !success) return;

        const nameInput = $("#rsvpName");
        const guestsSelect = $("#rsvpGuests");
        const messageInput = $("#rsvpMessage");
        const eventsGroup = $("#eventsGroup");
        const eventInputs = $$('input[name="events"]', form);
        const attendanceInputs = $$('input[name="attending"]', form);
        const whatsappLink = $("#rsvpWhatsapp");
        const openButtons = $$("[data-open-rsvp]");
        const closeButtons = $$("[data-close-rsvp]");

        let lastFocused = null;

        function showError(input, message) {
            if (!input) return;

            const field = input.closest(".form-field");
            const error = field ? field.querySelector(`[data-error-for="${input.id}"]`) : null;

            if (field) field.classList.add("has-error");
            if (error) error.textContent = message;
            input.setAttribute("aria-invalid", "true");
        }

        function clearError(input) {
            if (!input) return;

            const field = input.closest(".form-field");
            const error = field ? field.querySelector(`[data-error-for="${input.id}"]`) : null;

            if (field) field.classList.remove("has-error");
            if (error) error.textContent = "";
            input.removeAttribute("aria-invalid");
        }

        function openDialog(event) {
            if (event) event.preventDefault();

            lastFocused = doc.activeElement;

            if (!success.hidden) {
                success.hidden = true;
                form.hidden = false;
            }

            if (typeof dialog.showModal === "function") {
                if (!dialog.open) {
                    try {
                        dialog.showModal();
                    } catch (error) {
                        dialog.setAttribute("open", "");
                    }
                }
            } else {
                dialog.setAttribute("open", "");
                dialog.classList.add("is-open");
            }

            doc.body.classList.add("dialog-open");

            window.setTimeout(() => {
                if (nameInput) {
                    try {
                        nameInput.focus({ preventScroll: true });
                    } catch (error) {
                        nameInput.focus();
                    }
                }
            }, 100);
        }

        function closeDialog() {
            if (typeof dialog.close === "function" && dialog.open) {
                dialog.close();
            } else {
                dialog.removeAttribute("open");
                dialog.classList.remove("is-open");
                doc.body.classList.remove("dialog-open");

                if (lastFocused && typeof lastFocused.focus === "function") {
                    try {
                        lastFocused.focus({ preventScroll: true });
                    } catch (error) {
                        lastFocused.focus();
                    }
                }
            }
        }

        function syncAttendance() {
            const checked = form.querySelector('input[name="attending"]:checked');
            const attending = checked ? checked.value === "Yes" : true;

            if (eventsGroup) {
                eventsGroup.classList.toggle("is-disabled", !attending);
            }

            eventInputs.forEach((input) => {
                input.disabled = !attending;
            });

            if (guestsSelect) {
                guestsSelect.disabled = !attending;
            }
        }

        openButtons.forEach((button) => {
            button.addEventListener("click", openDialog);
        });

        closeButtons.forEach((button) => {
            button.addEventListener("click", closeDialog);
        });

        dialog.addEventListener("click", (event) => {
            if (event.target === dialog) closeDialog();
        });

        dialog.addEventListener("close", () => {
            doc.body.classList.remove("dialog-open");
            if (lastFocused && typeof lastFocused.focus === "function") {
                try {
                    lastFocused.focus({ preventScroll: true });
                } catch (error) {
                    lastFocused.focus();
                }
            }
        });

        dialog.addEventListener("cancel", () => {
            doc.body.classList.remove("dialog-open");
        });

        attendanceInputs.forEach((input) => {
            input.addEventListener("change", syncAttendance);
        });

        if (nameInput) {
            nameInput.addEventListener("input", () => clearError(nameInput));
        }

        form.addEventListener("submit", (event) => {
            event.preventDefault();

            const name = nameInput ? nameInput.value.trim() : "";
            const checkedAttendance = form.querySelector('input[name="attending"]:checked');
            const attending = checkedAttendance ? checkedAttendance.value : "Yes";
            const guests = guestsSelect ? guestsSelect.value : "1";
            const note = messageInput ? messageInput.value.trim() : "";

            clearError(nameInput);

            if (name.length < 2) {
                showError(nameInput, "Please share your name.");
                if (nameInput) nameInput.focus();
                return;
            }

            const selectedEvents = attending === "Yes"
                ? eventInputs.filter((input) => input.checked).map((input) => input.value)
                : [];

            if (attending === "Yes" && selectedEvents.length === 0) {
                showToast("Please choose at least one event.");
                return;
            }

            const lines = [
                "RSVP — Ayesha & Armaan",
                "",
                `Name: ${name}`,
                `Attending: ${attending}`,
                `Guests: ${attending === "Yes" ? guests : "—"}`,
                `Events: ${attending === "Yes" ? selectedEvents.join(", ") : "—"}`,
                `Note: ${note || "—"}`
            ];

            const text = lines.join("\n");
            const encoded = encodeURIComponent(text);
            const url = RSVP_WHATSAPP_NUMBER
                ? `https://wa.me/${RSVP_WHATSAPP_NUMBER}?text=${encoded}`
                : `https://wa.me/?text=${encoded}`;

            if (whatsappLink) {
                whatsappLink.href = url;
            }

            form.hidden = true;
            success.hidden = false;

            window.setTimeout(() => {
                if (whatsappLink) {
                    try {
                        whatsappLink.focus({ preventScroll: true });
                    } catch (error) {
                        whatsappLink.focus();
                    }
                }
            }, 100);
        });

        syncAttendance();
    }

    /* ============================================================
       SHARE
       ============================================================ */

    function initShare() {
        const shareButton = $("#shareInvitation");
        if (!shareButton) return;

        shareButton.addEventListener("click", async () => {
            const shareData = {
                title: doc.title,
                text: "Ayesha & Armaan are getting married — join us for a royal celebration.",
                url: window.location.href
            };

            if (navigator.share) {
                try {
                    await navigator.share(shareData);
                    return;
                } catch (error) {
                    if (error && error.name === "AbortError") return;
                }
            }

            try {
                await copyText(window.location.href);
                showToast("Invitation link copied.");
            } catch (error) {
                showToast("Copy this page URL to share the invitation.");
            }
        });
    }

    async function copyText(text) {
        if (navigator.clipboard && window.isSecureContext) {
            await navigator.clipboard.writeText(text);
            return;
        }

        return new Promise((resolve, reject) => {
            const textarea = doc.createElement("textarea");
            textarea.value = text;
            textarea.setAttribute("readonly", "");
            textarea.style.position = "fixed";
            textarea.style.top = "-9999px";
            textarea.style.opacity = "0";
            doc.body.appendChild(textarea);
            textarea.focus();
            textarea.select();

            try {
                const successful = doc.execCommand("copy");
                doc.body.removeChild(textarea);
                if (successful) resolve();
                else reject(new Error("Copy command was rejected."));
            } catch (error) {
                doc.body.removeChild(textarea);
                reject(error);
            }
        });
    }

    let toastTimer = null;

    function showToast(message) {
        const toast = $("#toast");
        if (!toast) return;

        toast.textContent = message;
        toast.classList.add("is-visible");

        if (toastTimer) window.clearTimeout(toastTimer);
        toastTimer = window.setTimeout(() => {
            toast.classList.remove("is-visible");
        }, 3200);
    }

    /* ============================================================
       SCROLL CHROME
       ============================================================ */

    function initScrollChrome() {
        const header = $("#siteHeader");
        const progress = $("#scrollProgress");
        let lastY = window.scrollY;
        let ticking = false;

        function update() {
            const y = window.scrollY;
            const max = Math.max(0, root.scrollHeight - window.innerHeight);
            const progressValue = max > 0 ? Math.min(1, Math.max(0, y / max)) : 0;

            if (progress) {
                progress.style.transform = `scaleX(${progressValue})`;
            }

            if (header) {
                const delta = y - lastY;
                const dialogOpen = doc.body.classList.contains("dialog-open");

                if (!dialogOpen && y > 180 && delta > 5) {
                    header.classList.add("is-hidden");
                } else if (delta < -5 || y < 80) {
                    header.classList.remove("is-hidden");
                }
            }

            lastY = y;
            ticking = false;
        }

        function requestUpdate() {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(update);
        }

        window.addEventListener("scroll", requestUpdate, { passive: true });
        window.addEventListener("resize", requestUpdate, { passive: true });

        if (header) {
            header.addEventListener("focusin", () => {
                header.classList.remove("is-hidden");
            });
        }

        update();
    }

    /* ============================================================
       FLOATING PETALS
       ============================================================ */

    function createPetalFields() {
        if (reducedMotion) return;

        const fields = $$(".petal-field");
        if (!fields.length) return;

        const count = isMobile ? 8 : 14;

        const palettes = {
            default: ["#e7c87f", "#f1d99b", "#c98a67", "#9b2036", "#78a789"],
            mint: ["#d9a33b", "#f1c44d", "#c98a67", "#78a789", "#b8863b"],
            gold: ["#e7c87f", "#f6dfa2", "#c99a4b", "#d9a33b", "#e6f6ed"]
        };

        fields.forEach((field) => {
            const palette = field.classList.contains("petal-field-mint")
                ? palettes.mint
                : field.classList.contains("petal-field-gold")
                    ? palettes.gold
                    : palettes.default;

            const fragment = doc.createDocumentFragment();

            for (let index = 0; index < count; index += 1) {
                const petal = doc.createElement("span");
                const size = 6 + Math.random() * 8;
                const color = palette[Math.floor(Math.random() * palette.length)];

                petal.className = "petal";
                petal.setAttribute("aria-hidden", "true");
                petal.style.setProperty("--x", `${Math.random() * 100}%`);
                petal.style.setProperty("--size", `${size.toFixed(1)}px`);
                petal.style.setProperty("--duration", `${10 + Math.random() * 11}s`);
                petal.style.setProperty("--delay", `${-Math.random() * 20}s`);
                petal.style.setProperty("--drift", `${-45 + Math.random() * 130}px`);
                petal.style.setProperty("--rotate", `${Math.random() * 360}deg`);
                petal.style.setProperty("--petal-color", color);

                fragment.appendChild(petal);
            }

            field.appendChild(fragment);
        });
    }

    /* ============================================================
       GSAP CHOREOGRAPHY
       ============================================================ */

    function initMotion() {
        const gsap = window.gsap;
        const ScrollTrigger = window.ScrollTrigger;

        if (reducedMotion || !gsap || !ScrollTrigger) return;

        gsap.registerPlugin(ScrollTrigger);
        ScrollTrigger.config({ ignoreMobileResize: true });

        gsap.context(() => {
            const openingTimeline = gsap.timeline({
                defaults: { ease: "power3.out" }
            });

            openingTimeline
                .from(".opening-overline", {
                    y: 20,
                    autoAlpha: 0,
                    duration: 1
                })
                .from(".opening-ornament", {
                    scale: 0.7,
                    autoAlpha: 0,
                    duration: 0.85
                }, "-=0.55")
                .from(".opening-name", {
                    yPercent: 115,
                    autoAlpha: 0,
                    duration: 1.25,
                    stagger: 0.15
                }, "-=0.45")
                .from(".opening-amp", {
                    scale: 0.4,
                    rotate: -22,
                    autoAlpha: 0,
                    duration: 0.8
                }, "-=0.7")
                .from(".opening-date, .opening-sanskrit", {
                    y: 18,
                    autoAlpha: 0,
                    duration: 0.85,
                    stagger: 0.14
                }, "-=0.45")
                .from(".scroll-cue", {
                    y: 16,
                    autoAlpha: 0,
                    duration: 0.8
                }, "-=0.35")
                .from(".opening-bottom span", {
                    autoAlpha: 0,
                    duration: 0.8,
                    stagger: 0.12
                }, "-=0.55");

            gsap.from(".site-header", {
                y: -18,
                autoAlpha: 0,
                duration: 0.8,
                delay: 0.35,
                ease: "power2.out",
                clearProps: "transform"
            });

            gsap.to(".opening-content", {
                yPercent: -10,
                autoAlpha: 0,
                ease: "none",
                scrollTrigger: {
                    trigger: ".opening-scene",
                    start: "top top",
                    end: "bottom top",
                    scrub: true
                }
            });

            gsap.to(".opening-frame, .opening-side-copy, .opening-bottom", {
                autoAlpha: 0,
                ease: "none",
                scrollTrigger: {
                    trigger: ".opening-scene",
                    start: "top top",
                    end: "70% top",
                    scrub: true
                }
            });

            $$("[data-reveal]").forEach((element) => {
                if (element.closest(".opening-scene")) return;

                gsap.from(element, {
                    y: 38,
                    autoAlpha: 0,
                    duration: 0.95,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: element,
                        start: "top 88%",
                        once: true
                    }
                });
            });

            $$("[data-frame], [data-wedding-arch]").forEach((frame) => {
                gsap.from(frame, {
                    y: 52,
                    scale: 0.92,
                    autoAlpha: 0,
                    duration: 1.15,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: frame,
                        start: "top 88%",
                        once: true
                    }
                });
            });

            $$(".event-art-svg").forEach((art) => {
                const frame = art.closest("[data-frame], [data-wedding-arch]");
                if (!frame) return;

                gsap.from(art, {
                    scale: 1.14,
                    duration: 1.8,
                    ease: "power3.out",
                    scrollTrigger: {
                        trigger: frame,
                        start: "top 82%",
                        once: true
                    }
                });
            });

            const route = $(".map-route-path");
            if (route) {
                const routeLength = route.getTotalLength();

                route.style.strokeDasharray = "10 9";
                route.style.strokeDashoffset = String(routeLength);

                gsap.to(route, {
                    strokeDashoffset: 0,
                    duration: 3,
                    ease: "none",
                    scrollTrigger: {
                        trigger: ".map-card",
                        start: "top 78%",
                        once: true
                    }
                });
            }

            $$("[data-parallax]").forEach((element) => {
                const speed = Number.parseFloat(element.dataset.parallax) || 0.08;
                const trigger = element.closest("section") || element;
                const target = element.querySelector("svg") || element;

                /* The decorative wrapper has its own CSS drift. Move the SVG
                   inside it so the parallax and the ambient float can coexist. */
                gsap.to(target, {
                    yPercent: speed * 100,
                    ease: "none",
                    scrollTrigger: {
                        trigger,
                        start: "top bottom",
                        end: "bottom top",
                        scrub: true
                    }
                });
            });

            gsap.from(".photo-oval img", {
                scale: 1.08,
                duration: 1.8,
                ease: "power3.out",
                scrollTrigger: {
                    trigger: ".photo-frame",
                    start: "top 80%",
                    once: true
                }
            });


        }, doc.body);

        const refresh = () => {
            if (window.ScrollTrigger) window.ScrollTrigger.refresh();
        };

        window.addEventListener("load", refresh, { once: true });
        window.setTimeout(refresh, 800);

        if (doc.fonts && doc.fonts.ready) {
            doc.fonts.ready.then(refresh).catch(() => {});
        }
    }

    /* ============================================================
       THREE.JS ROYAL OPENING
       ============================================================ */

    async function initThreeOpening() {
        if (reducedMotion) return;

        const canvas = $("#royalCanvas");
        if (!canvas) return;

        let THREE;

        try {
            THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js");
        } catch (error) {
            console.warn("[Cinematic Luxury] Three.js could not load. The original SVG opening scene remains visible.", error);
            return;
        }

        if (!THREE || !THREE.WebGLRenderer) return;

        let renderer;

        try {
            renderer = new THREE.WebGLRenderer({
                canvas,
                antialias: !isMobile,
                alpha: true,
                powerPreference: "high-performance"
            });
        } catch (error) {
            console.warn("[Cinematic Luxury] WebGL is unavailable. The original SVG opening scene remains visible.", error);
            return;
        }

        try {
            buildRoyalScene(THREE, renderer, canvas);
        } catch (error) {
            console.warn("[Cinematic Luxury] The 3D opening could not be built. The SVG opening remains visible.", error);
            if (renderer) renderer.dispose();
        }
    }

    function buildRoyalScene(THREE, renderer, canvas) {
        const scene = new THREE.Scene();
        const clock = new THREE.Clock();

        const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 100);
        let cameraDistance = 10.4;
        let cameraHeight = 2.45;
        let cameraTargetY = 1.68;
        let ringBaseY = 0.05;
        let ringBaseZ = 4;
        camera.position.set(0, cameraHeight, cameraDistance);

        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.8));
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.12;
        renderer.shadowMap.enabled = !isMobile;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;

        scene.fog = new THREE.FogExp2(0x052833, 0.021);

        const hemisphere = new THREE.HemisphereLight(0x8cd8cf, 0x03141f, 1.15);
        scene.add(hemisphere);

        const ambient = new THREE.AmbientLight(0x3f7378, 1.05);
        scene.add(ambient);

        const keyLight = new THREE.DirectionalLight(0xffe2b3, 2.6);
        keyLight.position.set(5.5, 9, 6.5);
        keyLight.castShadow = !isMobile;
        keyLight.shadow.mapSize.set(isMobile ? 512 : 1024, isMobile ? 512 : 1024);
        keyLight.shadow.camera.near = 1;
        keyLight.shadow.camera.far = 24;
        keyLight.shadow.camera.left = -6;
        keyLight.shadow.camera.right = 6;
        keyLight.shadow.camera.top = 7;
        keyLight.shadow.camera.bottom = -4;
        scene.add(keyLight);

        const warmLight = new THREE.PointLight(0xffbb6e, 24, 12, 2);
        warmLight.position.set(0, 2.7, 3.2);
        scene.add(warmLight);

        const tealLight = new THREE.PointLight(0x6ed8ce, 14, 16, 2);
        tealLight.position.set(-4.5, 3.4, -3);
        scene.add(tealLight);

        const moonLight = new THREE.PointLight(0xffe2a5, 9, 18, 2);
        moonLight.position.set(-3.8, 4.6, -5.5);
        scene.add(moonLight);

        const materials = {
            sandstone: new THREE.MeshStandardMaterial({
                color: 0xe8d1a2,
                roughness: 0.82,
                metalness: 0.04
            }),
            sandstoneLight: new THREE.MeshStandardMaterial({
                color: 0xf7e8c8,
                roughness: 0.76,
                metalness: 0.03
            }),
            sandstoneShadow: new THREE.MeshStandardMaterial({
                color: 0xbfa06d,
                roughness: 0.9,
                metalness: 0.02
            }),
            gold: new THREE.MeshStandardMaterial({
                color: 0xd8b36a,
                roughness: 0.28,
                metalness: 0.9
            }),
            goldEmissive: new THREE.MeshStandardMaterial({
                color: 0xf2ca78,
                emissive: 0x6d3f13,
                emissiveIntensity: 0.55,
                roughness: 0.34,
                metalness: 0.68
            }),
            window: new THREE.MeshBasicMaterial({
                color: 0xffd27a,
                toneMapped: false
            }),
            darkTeal: new THREE.MeshStandardMaterial({
                color: 0x0a3038,
                roughness: 0.94,
                metalness: 0.04
            }),
            rock: new THREE.MeshStandardMaterial({
                color: 0x092830,
                roughness: 1,
                metalness: 0
            }),
            leaf: new THREE.MeshStandardMaterial({
                color: 0x18574f,
                roughness: 0.92,
                metalness: 0.02
            }),
            leafLight: new THREE.MeshStandardMaterial({
                color: 0x2e7967,
                roughness: 0.9,
                metalness: 0.02
            }),
            diamond: new THREE.MeshStandardMaterial({
                color: 0xf9fdff,
                emissive: 0x7fc8cd,
                emissiveIntensity: 0.4,
                roughness: 0.08,
                metalness: 0.25
            })
        };

        const palace = new THREE.Group();
        palace.position.y = -0.35;
        palace.scale.setScalar(1.16);
        scene.add(palace);

        const addMesh = (geometry, material, options = {}) => {
            const mesh = new THREE.Mesh(geometry, material);
            mesh.position.set(options.x || 0, options.y || 0, options.z || 0);

            if (options.rotation) {
                mesh.rotation.set(
                    options.rotation.x || 0,
                    options.rotation.y || 0,
                    options.rotation.z || 0
                );
            }

            if (options.scale) {
                mesh.scale.set(
                    options.scale.x || 1,
                    options.scale.y || 1,
                    options.scale.z || 1
                );
            }

            mesh.castShadow = !isMobile && options.castShadow !== false;
            mesh.receiveShadow = !isMobile && options.receiveShadow !== false;
            palace.add(mesh);
            return mesh;
        };

        /* floating island */
        addMesh(
            new THREE.CylinderGeometry(3.18, 2.72, 0.5, isMobile ? 24 : 36),
            materials.rock,
            { y: 0 }
        );

        addMesh(
            new THREE.CylinderGeometry(3.26, 3.14, 0.16, isMobile ? 24 : 36),
            materials.sandstoneShadow,
            { y: 0.27 }
        );

        addMesh(
            new THREE.CylinderGeometry(3.12, 3.12, 0.08, isMobile ? 24 : 36),
            materials.sandstone,
            { y: 0.38 }
        );

        addMesh(
            new THREE.ConeGeometry(2.72, 1.7, 8),
            materials.rock,
            {
                y: -1.02,
                rotation: { x: Math.PI }
            }
        );

        /* rocky clusters beneath the island */
        const rockGeometry = new THREE.IcosahedronGeometry(0.36, 0);
        [
            [-2.25, -0.8, 0.2, 1.4],
            [1.9, -0.68, 0.6, 1.1],
            [0.5, -1.18, -0.8, 0.9],
            [-0.8, -0.88, 1.1, 0.75],
            [2.45, -0.98, -0.8, 0.8]
        ].forEach(([x, y, z, scale]) => {
            addMesh(rockGeometry, materials.rock, {
                x,
                y,
                z,
                scale: { x: scale, y: scale * 0.75, z: scale }
            });
        });

        /* garden trees on the island rim */
        const treePositions = [
            [-2.46, 0.40, 0.78, 1.1],
            [2.38, 0.40, 1.08, 1.25],
            [-1.96, 0.40, -1.15, 0.9],
            [2.0, 0.40, -1.2, 0.85],
            [-2.7, 0.40, -0.22, 0.75]
        ];

        treePositions.forEach(([x, y, z, scale]) => {
            const trunk = addMesh(
                new THREE.CylinderGeometry(0.055 * scale, 0.075 * scale, 0.34 * scale, 7),
                materials.sandstoneShadow,
                { x, y: y + 0.24, z }
            );
            trunk.castShadow = false;

            addMesh(
                new THREE.ConeGeometry(0.27 * scale, 0.8 * scale, 8),
                materials.leaf,
                { x, y: y + 0.75, z }
            );

            addMesh(
                new THREE.ConeGeometry(0.2 * scale, 0.56 * scale, 8),
                materials.leafLight,
                { x, y: y + 1.1, z }
            );
        });

        /* little gold lanterns */
        [[-2.0, 0.5, 1.55], [1.92, 0.5, 1.44], [-2.82, 0.44, 0.42], [2.75, 0.44, 0.55]].forEach(([x, y, z]) => {
            addMesh(
                new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8),
                materials.gold,
                { x, y: y + 0.12, z }
            );
            addMesh(
                new THREE.SphereGeometry(0.075, 12, 8),
                materials.goldEmissive,
                { x, y: y + 0.28, z }
            );
        });

        /* central palace */
        addMesh(
            new THREE.BoxGeometry(2.28, 1.38, 1.66),
            materials.sandstone,
            { y: 1.2 }
        );

        addMesh(
            new THREE.BoxGeometry(2.48, 0.14, 1.86),
            materials.gold,
            { y: 1.94 }
        );

        addMesh(
            new THREE.BoxGeometry(2.6, 0.1, 1.98),
            materials.sandstoneShadow,
            { y: 2.02 }
        );

        /* wings */
        addMesh(
            new THREE.BoxGeometry(0.84, 0.88, 1.2),
            materials.sandstoneShadow,
            { x: -1.48, y: 0.98 }
        );

        addMesh(
            new THREE.BoxGeometry(0.84, 0.88, 1.2),
            materials.sandstoneShadow,
            { x: 1.48, y: 0.98 }
        );

        addMesh(
            new THREE.BoxGeometry(0.98, 0.1, 1.34),
            materials.gold,
            { x: -1.48, y: 1.45 }
        );

        addMesh(
            new THREE.BoxGeometry(0.98, 0.1, 1.34),
            materials.gold,
            { x: 1.48, y: 1.45 }
        );

        /* grand drum and dome */
        addMesh(
            new THREE.CylinderGeometry(0.76, 0.82, 0.26, isMobile ? 24 : 32),
            materials.sandstoneShadow,
            { y: 2.1 }
        );

        addMesh(
            new THREE.SphereGeometry(0.8, isMobile ? 24 : 36, isMobile ? 16 : 24, 0, Math.PI * 2, 0, Math.PI / 2),
            materials.sandstoneLight,
            {
                y: 2.2,
                scale: { x: 1, y: 1.12, z: 1 }
            }
        );

        addMesh(
            new THREE.TorusGeometry(0.79, 0.05, 10, isMobile ? 24 : 36),
            materials.gold,
            {
                y: 2.22,
                rotation: { x: Math.PI / 2 }
            }
        );

        addMesh(
            new THREE.CylinderGeometry(0.055, 0.08, 0.34, 10),
            materials.gold,
            { y: 3.17 }
        );

        addMesh(
            new THREE.SphereGeometry(0.1, 12, 8),
            materials.goldEmissive,
            { y: 3.36 }
        );

        /* corner minarets */
        const towerPositions = [
            [-1.68, 0.68],
            [1.68, 0.68],
            [-1.62, -0.7],
            [1.62, -0.7]
        ];

        towerPositions.forEach(([x, z]) => {
            addMesh(
                new THREE.CylinderGeometry(0.16, 0.2, 1.95, 12),
                materials.sandstone,
                { x, y: 1.6, z }
            );

            addMesh(
                new THREE.CylinderGeometry(0.3, 0.24, 0.1, 16),
                materials.gold,
                { x, y: 2.08, z }
            );

            addMesh(
                new THREE.CylinderGeometry(0.11, 0.15, 0.56, 12),
                materials.sandstoneLight,
                { x, y: 2.38, z }
            );

            addMesh(
                new THREE.SphereGeometry(0.23, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2),
                materials.sandstoneShadow,
                {
                    x,
                    y: 2.66,
                    z,
                    scale: { x: 1, y: 1.1, z: 1 }
                }
            );

            addMesh(
                new THREE.CylinderGeometry(0.025, 0.035, 0.18, 8),
                materials.gold,
                { x, y: 2.88, z }
            );

            addMesh(
                new THREE.SphereGeometry(0.055, 10, 8),
                materials.goldEmissive,
                { x, y: 3.0, z }
            );

            addMesh(
                new THREE.BoxGeometry(0.12, 0.42, 0.05),
                materials.window,
                { x, y: 1.38, z: z + 0.18 }
            );
        });

        /* side domes */
        addMesh(
            new THREE.SphereGeometry(0.38, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
            materials.sandstoneLight,
            {
                x: -1.48,
                y: 1.66,
                scale: { x: 1, y: 1.08, z: 1 }
            }
        );

        addMesh(
            new THREE.SphereGeometry(0.38, 20, 14, 0, Math.PI * 2, 0, Math.PI / 2),
            materials.sandstoneLight,
            {
                x: 1.48,
                y: 1.66,
                scale: { x: 1, y: 1.08, z: 1 }
            }
        );

        addMesh(
            new THREE.CylinderGeometry(0.03, 0.04, 0.22, 8),
            materials.gold,
            { x: -1.48, y: 2.12 }
        );

        addMesh(
            new THREE.CylinderGeometry(0.03, 0.04, 0.22, 8),
            materials.gold,
            { x: 1.48, y: 2.12 }
        );

        /* outer steps */
        [
            { x: 0, y: 0.34, z: 1.48, width: 1.26, depth: 0.24 },
            { x: 0, y: 0.25, z: 1.74, width: 1.48, depth: 0.24 },
            { x: 0, y: 0.16, z: 2.0, width: 1.72, depth: 0.24 }
        ].forEach((step) => {
            addMesh(
                new THREE.BoxGeometry(step.width, 0.12, step.depth),
                materials.sandstoneShadow,
                { x: step.x, y: step.y, z: step.z }
            );
        });

        /* juliet balcony */
        addMesh(
            new THREE.BoxGeometry(2.52, 0.09, 0.36),
            materials.gold,
            { y: 1.58, z: 0.94 }
        );

        for (let index = -5; index <= 5; index += 1) {
            addMesh(
                new THREE.CylinderGeometry(0.022, 0.022, 0.24, 6),
                materials.gold,
                { x: index * 0.22, y: 1.72, z: 0.94 }
            );
        }

        /* arch helper */
        const archShape = (width, height) => {
            const shape = new THREE.Shape();
            shape.moveTo(-width / 2, 0);
            shape.lineTo(width / 2, 0);
            shape.lineTo(width / 2, height * 0.5);
            shape.quadraticCurveTo(width / 2, height * 0.82, 0, height);
            shape.quadraticCurveTo(-width / 2, height * 0.82, -width / 2, height * 0.5);
            shape.closePath();
            return shape;
        };

        const addArchWindow = (options) => {
            const {
                x = 0,
                y = 0,
                z = 0,
                width = 0.4,
                height = 0.7,
                rotationY = 0
            } = options;

            const group = new THREE.Group();
            group.position.set(x, y, z);
            group.rotation.y = rotationY;

            const frame = new THREE.Mesh(
                new THREE.ShapeGeometry(archShape(width * 1.2, height * 1.06)),
                materials.gold
            );
            frame.position.z = 0;

            const recess = new THREE.Mesh(
                new THREE.ShapeGeometry(archShape(width, height)),
                materials.darkTeal
            );
            recess.position.z = 0.012;

            const glow = new THREE.Mesh(
                new THREE.ShapeGeometry(archShape(width * 0.7, height * 0.72)),
                materials.window
            );
            glow.position.z = 0.024;

            group.add(frame, recess, glow);
            palace.add(group);
        };

        /* main entrance and windows */
        addArchWindow({
            x: 0,
            y: 0.57,
            z: 0.845,
            width: 0.78,
            height: 1.16
        });

        addArchWindow({
            x: -0.83,
            y: 0.94,
            z: 0.845,
            width: 0.28,
            height: 0.52
        });

        addArchWindow({
            x: 0.83,
            y: 0.94,
            z: 0.845,
            width: 0.28,
            height: 0.52
        });

        addArchWindow({
            x: 0.83,
            y: 0.85,
            z: 0.36,
            width: 0.26,
            height: 0.5,
            rotationY: Math.PI / 2
        });

        addArchWindow({
            x: -0.83,
            y: 0.85,
            z: 0.36,
            width: 0.26,
            height: 0.5,
            rotationY: -Math.PI / 2
        });

        /* jali-inspired dot pattern on the facade */
        for (let row = 0; row < 3; row += 1) {
            for (let column = -3; column <= 3; column += 1) {
                if (Math.abs(column) < 2 && row < 2) continue;

                addMesh(
                    new THREE.CircleGeometry(0.022, 10),
                    materials.goldEmissive,
                    {
                        x: column * 0.28,
                        y: 1.42 + row * 0.13,
                        z: 0.84,
                        castShadow: false,
                        receiveShadow: false
                    }
                );
            }
        }

        /* glowing perimeter windows */
        [-1.48, 1.48].forEach((x) => {
            [-0.34, 0.34].forEach((zOffset) => {
                addMesh(
                    new THREE.BoxGeometry(0.1, 0.32, 0.07),
                    materials.window,
                    {
                        x,
                        y: 1.02,
                        z: zOffset + 0.61,
                        castShadow: false,
                        receiveShadow: false
                    }
                );
            });
        });

        /* outer feather flags */
        const flagMaterial = new THREE.MeshStandardMaterial({
            color: 0xe7c87f,
            roughness: 0.5,
            metalness: 0.2,
            side: THREE.DoubleSide
        });

        [-1, 1].forEach((side) => {
            addMesh(
                new THREE.CylinderGeometry(0.018, 0.018, 0.82, 6),
                materials.gold,
                { x: side * 2.15, y: 1.35, z: -0.58 }
            );

            const flag = addMesh(
                new THREE.PlaneGeometry(0.34, 0.16),
                flagMaterial,
                {
                    x: side * 2.33,
                    y: 1.65,
                    z: -0.58,
                    rotation: { y: side * -0.15 }
                }
            );
            flag.castShadow = false;
        });

        /* floating miniature islands */
        const createMiniIsland = (x, y, z, scale) => {
            const group = new THREE.Group();
            group.position.set(x, y, z);
            group.scale.setScalar(scale);
            group.userData.baseY = y;
            palace.add(group);

            const base = new THREE.Mesh(
                new THREE.CylinderGeometry(0.55, 0.42, 0.18, 12),
                materials.rock
            );
            base.position.y = -0.04;
            base.castShadow = !isMobile;
            base.receiveShadow = !isMobile;
            group.add(base);

            const top = new THREE.Mesh(
                new THREE.CylinderGeometry(0.56, 0.52, 0.07, 12),
                materials.sandstoneShadow
            );
            top.position.y = 0.07;
            top.castShadow = !isMobile;
            top.receiveShadow = !isMobile;
            group.add(top);

            const tree = new THREE.Mesh(
                new THREE.ConeGeometry(0.2, 0.5, 7),
                materials.leafLight
            );
            tree.position.y = 0.4;
            tree.castShadow = !isMobile;
            group.add(tree);

            const finial = new THREE.Mesh(
                new THREE.SphereGeometry(0.04, 8, 6),
                materials.goldEmissive
            );
            finial.position.y = 0.7;
            group.add(finial);

            return group;
        };

        const miniIslands = [
            createMiniIsland(-3.25, 1.45, -1.45, 0.8),
            createMiniIsland(3.3, 0.75, -1.7, 0.65),
            createMiniIsland(2.95, 0.15, 1.9, 0.55)
        ];

        /* floating diamond ring */
        const ringGroup = new THREE.Group();
        ringGroup.position.set(0, ringBaseY, 4);
        ringGroup.scale.setScalar(0.78);
        scene.add(ringGroup);

        const band = new THREE.Mesh(
            new THREE.TorusGeometry(0.62, 0.07, isMobile ? 12 : 18, isMobile ? 40 : 72),
            materials.gold
        );
        band.castShadow = !isMobile;
        ringGroup.add(band);

        const diamond = new THREE.Mesh(
            new THREE.OctahedronGeometry(0.2, 0),
            materials.diamond
        );
        diamond.position.y = 0.66;
        diamond.scale.y = 1.35;
        diamond.castShadow = false;
        ringGroup.add(diamond);

        const prongGeometry = new THREE.CylinderGeometry(0.014, 0.018, 0.17, 6);
        [-0.1, 0.1].forEach((x) => {
            const prong = new THREE.Mesh(prongGeometry, materials.gold);
            prong.position.set(x, 0.55, 0);
            prong.rotation.z = x > 0 ? -0.24 : 0.24;
            ringGroup.add(prong);
        });

        const haloTexture = makeRadialTexture(THREE, "rgba(255,232,176,0.95)", "rgba(255,214,125,0)");
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({
            map: haloTexture,
            color: 0xffe0a0,
            transparent: true,
            opacity: 0.5,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        halo.position.set(0, 0.66, -0.05);
        halo.scale.set(1.5, 1.5, 1);
        ringGroup.add(halo);

        const ringLight = new THREE.PointLight(0xffdf9e, 6, 4.5, 2);
        ringLight.position.set(0, 0.7, 0.4);
        ringGroup.add(ringLight);

        /* sprite-based stars and clouds */
        const starCount = isMobile ? 520 : 900;
        const starPositions = new Float32Array(starCount * 3);

        for (let index = 0; index < starCount; index += 1) {
            const radius = 4 + Math.random() * 13;
            const theta = Math.random() * Math.PI * 2;
            const phi = Math.acos(2 * Math.random() - 1);

            starPositions[index * 3] = radius * Math.sin(phi) * Math.cos(theta);
            starPositions[index * 3 + 1] = 1.8 + radius * Math.cos(phi) * 0.58;
            starPositions[index * 3 + 2] = -4 - Math.random() * 10;
        }

        const starGeometry = new THREE.BufferGeometry();
        starGeometry.setAttribute("position", new THREE.BufferAttribute(starPositions, 3));

        const starMaterial = new THREE.PointsMaterial({
            color: 0xffe4aa,
            size: isMobile ? 0.045 : 0.038,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.86,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        });

        const stars = new THREE.Points(starGeometry, starMaterial);
        scene.add(stars);

        const dustCount = isMobile ? 70 : 140;
        const dustPositions = new Float32Array(dustCount * 3);

        for (let index = 0; index < dustCount; index += 1) {
            dustPositions[index * 3] = -4.5 + Math.random() * 9;
            dustPositions[index * 3 + 1] = -0.2 + Math.random() * 4.8;
            dustPositions[index * 3 + 2] = -2.5 + Math.random() * 5.5;
        }

        const dustGeometry = new THREE.BufferGeometry();
        dustGeometry.setAttribute("position", new THREE.BufferAttribute(dustPositions, 3));

        const dust = new THREE.Points(dustGeometry, new THREE.PointsMaterial({
            color: 0xffd27a,
            size: isMobile ? 0.03 : 0.022,
            sizeAttenuation: true,
            transparent: true,
            opacity: 0.55,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        scene.add(dust);

        const cloudTexture = makeCloudTexture(THREE);
        const cloudLayers = [];

        const cloudCount = isMobile ? 9 : 15;

        for (let index = 0; index < cloudCount; index += 1) {
            const material = new THREE.SpriteMaterial({
                map: cloudTexture,
                color: 0xf7efd9,
                transparent: true,
                opacity: 0.2 + Math.random() * 0.24,
                depthWrite: false
            });

            const cloud = new THREE.Sprite(material);
            const foreground = index % 4 === 0;

            cloud.position.set(
                -7 + Math.random() * 14,
                foreground ? -1.1 + Math.random() * 0.5 : 0.2 + Math.random() * 3.2,
                foreground ? 2.4 + Math.random() * 1.2 : -5.5 + Math.random() * 4.5
            );

            const scale = foreground ? 3.8 + Math.random() * 2.2 : 2.2 + Math.random() * 2.8;
            cloud.scale.set(scale, scale * 0.55, 1);
            cloud.userData.speed = 0.01 + Math.random() * 0.022;
            cloud.userData.baseY = cloud.position.y;
            cloud.userData.phase = Math.random() * Math.PI * 2;
            scene.add(cloud);
            cloudLayers.push(cloud);
        }

        /* crescent moon sprite */
        const moonTexture = makeCrescentTexture(THREE);
        const moon = new THREE.Sprite(new THREE.SpriteMaterial({
            map: moonTexture,
            color: 0xffe4ac,
            transparent: true,
            opacity: 0.95,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        moon.position.set(-3.65, 4.35, -5.6);
        moon.scale.set(2.35, 2.35, 1);
        scene.add(moon);

        const moonHalo = new THREE.Sprite(new THREE.SpriteMaterial({
            map: haloTexture,
            color: 0xffe0a0,
            transparent: true,
            opacity: 0.28,
            depthWrite: false,
            blending: THREE.AdditiveBlending
        }));
        moonHalo.position.copy(moon.position);
        moonHalo.position.z -= 0.1;
        moonHalo.scale.set(4.6, 4.6, 1);
        scene.add(moonHalo);

        /* ----------------------------------------------------------
           FULL-3D UPGRADE: floating lanterns, gold fireflies
           ---------------------------------------------------------- */
        const lanternCount = isMobile ? 16 : 32;
        const lanternBodyGeometry = new THREE.CylinderGeometry(0.085, 0.07, 0.2, 10);
        const lanterns = [];

        for (let index = 0; index < lanternCount; index += 1) {
            const group = new THREE.Group();

            const body = new THREE.Mesh(
                lanternBodyGeometry,
                new THREE.MeshBasicMaterial({ color: 0xffc468, toneMapped: false })
            );

            const glow = new THREE.Sprite(new THREE.SpriteMaterial({
                map: haloTexture,
                color: 0xffb455,
                transparent: true,
                opacity: 0.6,
                depthWrite: false,
                blending: THREE.AdditiveBlending
            }));
            glow.scale.set(0.85, 0.85, 1);

            group.add(body, glow);

            const side = Math.random() < 0.5 ? -1 : 1;
            group.position.set(
                side * (3.1 + Math.random() * 5.2),
                -1.6 + Math.random() * 8.2,
                -6.5 + Math.random() * 11
            );

            const size = 0.6 + Math.random() * 0.9;
            group.scale.setScalar(size);
            group.userData = {
                baseX: group.position.x,
                speed: 0.12 + Math.random() * 0.2,
                sway: 0.2 + Math.random() * 0.45,
                phase: Math.random() * Math.PI * 2
            };

            scene.add(group);
            lanterns.push(group);
        }

        /* 3D intro: the camera glides in from far away */
        const introDuration = 3.6;
        let scrollSmooth = 0;
        const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

        /* pointer + scroll camera response */
        const pointer = { x: 0, y: 0, targetX: 0, targetY: 0 };
        let isVisible = true;

        window.addEventListener("pointermove", (event) => {
            if (event.pointerType === "touch") return;

            pointer.targetX = (event.clientX / window.innerWidth) * 2 - 1;
            pointer.targetY = (event.clientY / window.innerHeight) * 2 - 1;
        }, { passive: true });

        window.addEventListener("pointerleave", () => {
            pointer.targetX = 0;
            pointer.targetY = 0;
        }, { passive: true });

        if ("IntersectionObserver" in window) {
            const observer = new IntersectionObserver((entries) => {
                entries.forEach((entry) => {
                    isVisible = entry.isIntersecting;
                });
            }, { threshold: 0.01 });

            observer.observe(canvas);
        }

        function resize() {
            const width = canvas.clientWidth || window.innerWidth;
            const height = canvas.clientHeight || window.innerHeight;

            if (!width || !height) return;

            const aspect = width / height;
            const narrowPhone = aspect < 0.62;
            const portrait = aspect < 0.95;

            camera.aspect = aspect;
            cameraDistance = narrowPhone ? 13.8 : portrait ? 12.2 : 10.4;
            cameraHeight = narrowPhone ? 2.75 : portrait ? 2.6 : 2.45;
            cameraTargetY = narrowPhone ? 1.55 : portrait ? 1.62 : 1.68;
            camera.position.set(0, cameraHeight, cameraDistance);

            palace.scale.setScalar(portrait ? 0.82 : 1.16);
            ringGroup.scale.setScalar(narrowPhone ? 0.72 : portrait ? 0.75 : 0.78);
            ringBaseZ = narrowPhone ? 3.2 : portrait ? 3.55 : 4;
            ringGroup.position.z = ringBaseZ;
            ringBaseY = narrowPhone ? 0.12 : 0.05;
            ringGroup.position.y = ringBaseY;

            moon.position.x = narrowPhone ? -2.15 : portrait ? -2.8 : -3.65;
            moonHalo.position.x = moon.position.x;
            moonHalo.position.z = moon.position.z - 0.1;

            camera.updateProjectionMatrix();
            renderer.setSize(width, height, false);
        }

        resize();

        if ("ResizeObserver" in window) {
            const resizeObserver = new ResizeObserver(resize);
            resizeObserver.observe(canvas);
        } else {
            window.addEventListener("resize", resize, { passive: true });
        }

        renderer.render(scene, camera);
        root.classList.add("webgl-ready");

        function render() {
            const delta = Math.min(clock.getDelta(), 0.05);
            const elapsed = clock.elapsedTime;

            if (isVisible) {
                pointer.x += (pointer.targetX - pointer.x) * 0.035;
                pointer.y += (pointer.targetY - pointer.y) * 0.035;

                const scrollProgress = Math.min(1, window.scrollY / Math.max(1, window.innerHeight * 1.1));
                scrollSmooth += (scrollProgress - scrollSmooth) * 0.07;

                /* intro: camera glides in from far + above, then the scroll
                   takes over: the camera orbits and flies toward the palace */
                const intro = easeOutCubic(Math.min(1, elapsed / introDuration));
                const orbit = scrollSmooth * 0.62;
                const dist = cameraDistance * (1 + (1 - intro) * 0.6) - scrollSmooth * cameraDistance * 0.4;

                const targetCamX = Math.sin(orbit) * dist + pointer.x * 0.55;
                const targetCamY = cameraHeight + (1 - intro) * 1.4 - pointer.y * 0.3 + scrollSmooth * 0.95;
                const targetCamZ = Math.cos(orbit) * dist;

                camera.position.x += (targetCamX - camera.position.x) * 0.05;
                camera.position.y += (targetCamY - camera.position.y) * 0.05;
                camera.position.z += (targetCamZ - camera.position.z) * 0.05;
                camera.lookAt(0, cameraTargetY + scrollSmooth * 0.55, 0);

                palace.position.y = -0.35 + Math.sin(elapsed * 0.42) * 0.035;
                palace.rotation.y = Math.sin(elapsed * 0.16) * 0.025 + pointer.x * 0.1 - scrollSmooth * 0.2;

                /* the ring floats toward the viewer as you scroll */
                ringGroup.position.y = ringBaseY + Math.sin(elapsed * 0.72) * 0.085 + (1 - intro) * -0.6 + scrollSmooth * 0.35;
                ringGroup.position.z = ringBaseZ - scrollSmooth * 1.6;
                ringGroup.rotation.y = Math.sin(elapsed * 0.36) * 0.4 + scrollSmooth * Math.PI * 1.2;
                ringGroup.rotation.z = Math.sin(elapsed * 0.28) * 0.06;
                diamond.rotation.y += delta * 0.45;

                /* lanterns drift upward in real 3D space */
                lanterns.forEach((lantern) => {
                    const data = lantern.userData;
                    lantern.position.y += data.speed * delta;
                    lantern.position.x = data.baseX + Math.sin(elapsed * 0.5 + data.phase) * data.sway;

                    if (lantern.position.y > 6.8) {
                        lantern.position.y = -1.8;
                    }
                });

                stars.rotation.y += delta * 0.008;
                starMaterial.opacity = 0.72 + Math.sin(elapsed * 0.8) * 0.14;

                dust.rotation.y -= delta * 0.012;
                dust.position.y = Math.sin(elapsed * 0.4) * 0.08;

                cloudLayers.forEach((cloud) => {
                    cloud.position.x += cloud.userData.speed * delta;
                    cloud.position.y = cloud.userData.baseY + Math.sin(elapsed * 0.22 + cloud.userData.phase) * 0.08;

                    if (cloud.position.x > 8) cloud.position.x = -8;
                });

                miniIslands.forEach((island, index) => {
                    island.position.y = island.userData.baseY + Math.sin(elapsed * 0.55 + index * 1.3) * 0.06;
                    island.rotation.y += delta * (0.05 + index * 0.015);
                });

                moon.position.y = 4.35 + Math.sin(elapsed * 0.35) * 0.06;
                moonHalo.position.y = moon.position.y;

                renderer.render(scene, camera);
            }

            window.requestAnimationFrame(render);
        }

        window.requestAnimationFrame(render);
    }

    /* ============================================================
       CANVAS TEXTURE HELPERS
       ============================================================ */

    function makeRadialTexture(THREE, innerColor, outerColor) {
        const size = 256;
        const canvas = doc.createElement("canvas");
        canvas.width = size;
        canvas.height = size;

        const context = canvas.getContext("2d");
        const gradient = context.createRadialGradient(
            size / 2,
            size / 2,
            0,
            size / 2,
            size / 2,
            size / 2
        );

        gradient.addColorStop(0, innerColor);
        gradient.addColorStop(0.35, innerColor.replace(/0\.\d+\)$/, "0.55)"));
        gradient.addColorStop(1, outerColor);

        context.fillStyle = gradient;
        context.fillRect(0, 0, size, size);

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    function makeCloudTexture(THREE) {
        const width = 256;
        const height = 160;
        const canvas = doc.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const context = canvas.getContext("2d");
        context.clearRect(0, 0, width, height);

        const clouds = [
            [64, 92, 48],
            [110, 72, 62],
            [160, 88, 54],
            [198, 104, 38],
            [130, 112, 46]
        ];

        clouds.forEach(([x, y, radius]) => {
            const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
            gradient.addColorStop(0, "rgba(255,250,238,0.72)");
            gradient.addColorStop(0.55, "rgba(255,246,228,0.35)");
            gradient.addColorStop(1, "rgba(255,246,228,0)");
            context.fillStyle = gradient;
            context.beginPath();
            context.arc(x, y, radius, 0, Math.PI * 2);
            context.fill();
        });

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

    function makeCrescentTexture(THREE) {
        const size = 256;
        const canvas = doc.createElement("canvas");
        canvas.width = size;
        canvas.height = size;

        const context = canvas.getContext("2d");
        const center = size / 2;

        context.clearRect(0, 0, size, size);

        const glow = context.createRadialGradient(center, center, 20, center, center, 120);
        glow.addColorStop(0, "rgba(255,244,196,1)");
        glow.addColorStop(0.62, "rgba(255,225,150,0.9)");
        glow.addColorStop(1, "rgba(255,214,126,0)");

        context.fillStyle = glow;
        context.beginPath();
        context.arc(center, center, 108, 0, Math.PI * 2);
        context.fill();

        context.globalCompositeOperation = "destination-out";
        context.beginPath();
        context.arc(center + 38, center - 14, 88, 0, Math.PI * 2);
        context.fill();

        context.globalCompositeOperation = "source-over";

        const texture = new THREE.CanvasTexture(canvas);
        texture.colorSpace = THREE.SRGBColorSpace;
        return texture;
    }

})();
