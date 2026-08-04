/* ==========================================================================
   Inventive Mechanics Interaction Logic - app.js
   ========================================================================== */

document.addEventListener("DOMContentLoaded", () => {
    // 1. Initialize Lucide Icons
    if (typeof lucide !== 'undefined') {
        lucide.createIcons();
    }

    // 2. Mobile Menu Navigation Toggles
    const menuToggle = document.querySelector('.mobile-menu-toggle');
    const menuClose = document.querySelector('.mobile-menu-close');
    const navDrawer = document.querySelector('.mobile-nav-drawer');
    const drawerLinks = document.querySelectorAll('.mobile-nav-link');

    if (menuToggle && navDrawer) {
        menuToggle.addEventListener('click', () => {
            navDrawer.classList.add('active');
        });
    }

    if (menuClose && navDrawer) {
        menuClose.addEventListener('click', () => {
            navDrawer.classList.remove('active');
        });
    }

    drawerLinks.forEach(link => {
        link.addEventListener('click', () => {
            navDrawer.classList.remove('active');
        });
    });

    // 3. Hero Video Montage Crossfader
    const heroVideos = document.querySelectorAll('.hero-video');
    let currentVideoIdx = 0;

    if (heroVideos.length > 1) {
        setInterval(() => {
            heroVideos[currentVideoIdx].classList.remove('active');
            currentVideoIdx = (currentVideoIdx + 1) % heroVideos.length;
            heroVideos[currentVideoIdx].classList.add('active');
        }, 7000); // Crossfade every 7 seconds
    }

    // 4. Custom Canvas Particle System
    class ParticleSystem {
        constructor(canvasId, particleColor1, particleColor2) {
            this.canvas = document.getElementById(canvasId);
            if (!this.canvas) return;
            this.ctx = this.canvas.getContext('2d');
            this.particles = [];
            this.color1 = particleColor1; // e.g. '79, 70, 229' (indigo)
            this.color2 = particleColor2; // e.g. '6, 182, 212' (cyan)
            this.mouseX = 0;
            this.mouseY = 0;
            this.mouseActive = false;

            this.resizeCanvas();
            this.initParticles();
            this.bindEvents();
            this.animate();
        }

        resizeCanvas() {
            this.width = this.canvas.offsetWidth;
            this.height = this.canvas.offsetHeight;
            this.canvas.width = this.width;
            this.canvas.height = this.height;
        }

        initParticles() {
            const numParticles = Math.min(Math.floor((this.width * this.height) / 15000), 120);
            this.particles = [];
            for (let i = 0; i < numParticles; i++) {
                this.particles.push({
                    x: Math.random() * this.width,
                    y: Math.random() * this.height,
                    vx: (Math.random() - 0.5) * 0.4,
                    vy: (Math.random() - 0.5) * 0.4,
                    radius: Math.random() * 3 + 1,
                    alpha: Math.random() * 0.5 + 0.15,
                    color: Math.random() > 0.5 ? this.color1 : this.color2,
                    originalRadius: Math.random() * 3 + 1
                });
            }
        }

        bindEvents() {
            window.addEventListener('resize', () => {
                this.resizeCanvas();
                this.initParticles();
            });

            // Track cursor for hover attraction
            window.addEventListener('mousemove', (e) => {
                const rect = this.canvas.getBoundingClientRect();
                this.mouseX = e.clientX - rect.left;
                this.mouseY = e.clientY - rect.top;
                
                // Active if cursor inside or near section bounding box
                if (e.clientY >= rect.top && e.clientY <= rect.bottom &&
                    e.clientX >= rect.left && e.clientX <= rect.right) {
                    this.mouseActive = true;
                } else {
                    this.mouseActive = false;
                }
            });

            window.addEventListener('mouseleave', () => {
                this.mouseActive = false;
            });
        }

        animate() {
            this.ctx.clearRect(0, 0, this.width, this.height);

            this.particles.forEach(p => {
                // Update position
                p.x += p.vx;
                p.y += p.vy;

                // Mouse interaction (soft attraction)
                if (this.mouseActive) {
                    const dx = this.mouseX - p.x;
                    const dy = this.mouseY - p.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 180) {
                        const force = (180 - dist) / 180;
                        p.x += (dx / dist) * force * 0.5;
                        p.y += (dy / dist) * force * 0.5;
                        p.radius = p.originalRadius + force * 2;
                    } else {
                        p.radius = p.originalRadius;
                    }
                } else {
                    p.radius = p.originalRadius;
                }

                // Wrap boundary collision
                if (p.x < 0) p.x = this.width;
                if (p.x > this.width) p.x = 0;
                if (p.y < 0) p.y = this.height;
                if (p.y > this.height) p.y = 0;

                // Draw Particle
                this.ctx.beginPath();
                this.ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                this.ctx.fillStyle = `rgba(${p.color}, ${p.alpha})`;
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = `rgba(${p.color}, ${p.alpha})`;
                this.ctx.fill();
            });

            requestAnimationFrame(() => this.animate());
        }
    }

    // Launch Particle Backgrounds
    new ParticleSystem('hero-particles', '79, 70, 229', '6, 182, 212');
    new ParticleSystem('vision-particles', '139, 92, 246', '6, 182, 212');

    // 5. Interactive 3D Tilt Cards (Mouse Interaction)
    const tiltCards = document.querySelectorAll('.comparison-card, .studio-card, .video-card');
    
    tiltCards.forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            
            // Calculate tilt angle (max 10 degrees)
            const rotateX = ((centerY - y) / centerY) * 6;
            const rotateY = ((x - centerX) / centerX) * 6;
            
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.02, 1.02, 1.02)`;
        });
        
        card.addEventListener('mouseleave', () => {
            card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
        });
    });

    // 6. Split Screen AI-Human SVG Node Animation
    const activeNodes = document.querySelector('.collab-connections-svg');
    if (activeNodes) {
        const particle1 = document.querySelector('.moving-particle-1');
        const particle2 = document.querySelector('.moving-particle-2');
        const line1 = document.querySelector('.connection-line');
        const line2 = document.querySelector('.connection-line-2');

        if (particle1 && line1 && particle2 && line2) {
            let progress1 = 0;
            let progress2 = 0.5; // Offset start
            
            function animateNodes() {
                progress1 += 0.002;
                progress2 += 0.0015;
                if (progress1 > 1) progress1 = 0;
                if (progress2 > 1) progress2 = 0;

                try {
                    const point1 = line1.getPointAtLength(progress1 * line1.getTotalLength());
                    const point2 = line2.getPointAtLength(progress2 * line2.getTotalLength());
                    
                    particle1.setAttribute('cx', point1.x);
                    particle1.setAttribute('cy', point1.y);
                    
                    particle2.setAttribute('cx', point2.x);
                    particle2.setAttribute('cy', point2.y);
                } catch(e) {}
                
                requestAnimationFrame(animateNodes);
            }
            animateNodes();
        }
    }

    // 7. Intersection Observer for Scroll Reveals and Animations
    const animatedElements = document.querySelectorAll('.reveal-fade, .reveal-text, .reveal-left, .reveal-right, .reveal-up');
    
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('reveal-active');
                observer.unobserve(entry.target);
            }
        });
    }, {
        threshold: 0.15
    });

    animatedElements.forEach(el => revealObserver.observe(el));

    // 10. GSAP & ScrollTrigger Animations (If library successfully loaded)
    if (typeof gsap !== 'undefined' && typeof ScrollTrigger !== 'undefined') {
        gsap.registerPlugin(ScrollTrigger);

        // Hero Content animations
        const heroTimeline = gsap.timeline({ defaults: { ease: "power4.out" } });
        
        heroTimeline
            .fromTo(".hero-badge", { opacity: 0, y: -20 }, { opacity: 1, y: 0, duration: 1 })
            .fromTo(".hero-headline span", { opacity: 0, y: 50, filter: "blur(5px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: 1.2, stagger: 0.15 }, "-=0.8")
            .fromTo(".hero-subtext", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1 }, "-=0.8")
            .fromTo(".hero-actions", { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 1 }, "-=0.8");

        // Custom Parallax Scroll for Studio Room cards
        gsap.utils.toArray('.studio-card').forEach((card, index) => {
            const speed = card.getAttribute('data-speed') || 0.05;
            gsap.to(card, {
                y: -100 * speed,
                ease: "none",
                scrollTrigger: {
                    trigger: card,
                    start: "top bottom",
                    end: "bottom top",
                    scrub: true
                }
            });
        });
    } else {
        // Fallback for Hero Elements when GSAP is not available
        setTimeout(() => {
            const heroBadge = document.querySelector('.hero-badge');
            const heroHeadline = document.querySelector('.hero-headline');
            const heroSubtext = document.querySelector('.hero-subtext');
            const heroActions = document.querySelector('.hero-actions');
            
            if (heroBadge) heroBadge.classList.add('reveal-active');
            if (heroHeadline) heroHeadline.classList.add('reveal-active');
            if (heroSubtext) heroSubtext.classList.add('reveal-active');
            if (heroActions) heroActions.classList.add('reveal-active');
        }, 300);
    }

    // ==========================================================================
    // 11. Our Work Video Carousel Sliding and Playback Logic
    // ==========================================================================
    const track = document.querySelector('.carousel-track');
    const slides = Array.from(document.querySelectorAll('.carousel-slide'));
    const prevBtn = document.querySelector('.carousel-control.prev');
    const nextBtn = document.querySelector('.carousel-control.next');
    const dots = Array.from(document.querySelectorAll('.carousel-dots .dot'));
    
    let currentIndex = 0;
    
    function getVisibleSlidesCount() {
        if (window.innerWidth <= 600) return 1;
        if (window.innerWidth <= 992) return 2;
        return 3;
    }
    
    function updateCarousel() {
        if (!track || slides.length === 0) return;
        const visibleSlides = getVisibleSlidesCount();
        const maxIndex = Math.max(0, slides.length - visibleSlides);
        
        // Clamp current index
        if (currentIndex > maxIndex) {
            currentIndex = maxIndex;
        }
        
        const slideWidthPercentage = 100 / visibleSlides;
        const amountToTranslate = currentIndex * slideWidthPercentage;
        
        track.style.transform = `translateX(-${amountToTranslate}%)`;
        
        // Update control button states
        if (prevBtn) {
            if (currentIndex === 0) {
                prevBtn.style.opacity = '0.4';
                prevBtn.style.pointerEvents = 'none';
            } else {
                prevBtn.style.opacity = '1';
                prevBtn.style.pointerEvents = 'auto';
            }
        }
        
        if (nextBtn) {
            if (currentIndex === maxIndex) {
                nextBtn.style.opacity = '0.4';
                nextBtn.style.pointerEvents = 'none';
            } else {
                nextBtn.style.opacity = '1';
                nextBtn.style.pointerEvents = 'auto';
            }
        }
        
        // Update pagination dots
        dots.forEach((dot, idx) => {
            if (idx === currentIndex) {
                dot.classList.add('active');
            } else {
                dot.classList.remove('active');
            }
        });
    }
    
    if (nextBtn && prevBtn && track) {
        nextBtn.addEventListener('click', () => {
            const visibleSlides = getVisibleSlidesCount();
            const maxIndex = Math.max(0, slides.length - visibleSlides);
            if (currentIndex < maxIndex) {
                currentIndex++;
                updateCarousel();
            }
        });
        
        prevBtn.addEventListener('click', () => {
            if (currentIndex > 0) {
                currentIndex--;
                updateCarousel();
            }
        });
        
        dots.forEach((dot, idx) => {
            dot.addEventListener('click', () => {
                const visibleSlides = getVisibleSlidesCount();
                const maxIndex = Math.max(0, slides.length - visibleSlides);
                currentIndex = Math.min(idx, maxIndex);
                updateCarousel();
            });
        });
        
        window.addEventListener('resize', () => {
            updateCarousel();
        });
        
        // Initial load calculation
        updateCarousel();
    }
    
});
