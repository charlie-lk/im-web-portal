/**
 * Home Page Controller - AI Course Landing Page
 */

app.controller('HomeController', [
  '$scope', '$interval', '$location', 'courseService', 'authService',
  function($scope, $interval, $location, courseService, authService) {
    
    $scope.loading = true;
    $scope.featuredCourses = [];
    $scope.isLoggedIn = authService.isLoggedIn();
    $scope.isStudent = authService.isStudent();
    $scope.isAdmin = authService.isAdmin();

    // ----------------------------------------------------
    // 1. Cinematic Hero Slideshow (3 Visually Distinct Slides)
    // ----------------------------------------------------
    $scope.slides = [
      {
        id: 1,
        image: 'assets/image/banner_1.png',
        alt: 'AI අධ්‍යාපනය සහ අනාගත තාක්ෂණය',
        badge: '🇱🇰 ශ්‍රී ලාංකික සිසුන් වෙනුවෙන්ම වෙන්වූ වීඩියෝ අධ්‍යාපන පද්ධතිය',
        headline: 'අනාගත තාක්ෂණයේ මංපෙත් හෙළිකරන AI අධ්‍යාපන පද්ධතිය',
        description: 'ශ්‍රී ලාංකික සිසුන් සහ වෘත්තිකයින් උදෙසාම සකස් කළ උසස්ම ප්‍රමිතියේ වීඩියෝ පාඩම් මාලා, ඔබේම මව්බසින් සරලව හා ප්‍රායෝගිකව හදාරන්න.'
      },
      {
        id: 2,
        image: 'assets/image/banner_2.png',
        alt: 'ප්‍රායෝගික පාඨමාලා සහ සැබෑ කුසලතා',
        badge: '✨ ප්‍රායෝගික දැනුම සහ සැබෑ ලෝකයේ කුසලතා',
        headline: 'ප්‍රායෝගික දැනුමෙන් සවිමත් වන නවීන විෂය ධාරාවන්',
        description: 'A/L ICT, Combined Maths, Web Development සහ කෘතිම බුද්ධිය ඇතුළු ප්‍රමුඛ ක්ෂේත්‍ර රැසක වීඩියෝ පාඩම් ඔබට පහසු ඕනෑම වේලාවක නරඹන්න.'
      },
      {
        id: 3,
        image: 'assets/image/banner_3.png',
        alt: 'නැවතුණු තැන සිටම අඛණ්ඩ ඉගෙනුම',
        badge: '⚡ Smart Progress Tracking & Buffer-Free Streaming',
        headline: 'ඔබ නතර කළ තැන සිටම අඛණ්ඩව ඉගෙනුම අරඹන්න',
        description: 'Phone Number එකෙන් ක්ෂණික OTP පිවිසුම, Smart Progress Tracking සහ Buffer-free වීඩියෝ තාක්ෂණයෙන් යුත් අසමසම අධ්‍යාපනික අත්දැකීමක්.'
      }
    ];

    $scope.currentSlide = 0;
    $scope.prevSlideIndex = -1;
    var slideInterval = null;

    function startAutoSlide() {
      stopAutoSlide();
      slideInterval = $interval(function() {
        $scope.nextSlide();
      }, 3500); // Continuous right-to-left transition every 3.5 seconds
    }

    function stopAutoSlide() {
      if (slideInterval) {
        $interval.cancel(slideInterval);
        slideInterval = null;
      }
    }

    $scope.nextSlide = function() {
      $scope.prevSlideIndex = $scope.currentSlide;
      $scope.currentSlide = ($scope.currentSlide + 1) % $scope.slides.length;
    };

    $scope.prevSlide = function() {
      $scope.prevSlideIndex = $scope.currentSlide;
      $scope.currentSlide = ($scope.currentSlide - 1 + $scope.slides.length) % $scope.slides.length;
    };

    startAutoSlide();

    // Clean up timer on view destruction
    $scope.$on('$destroy', function() {
      stopAutoSlide();
      if (evolutionObserver) {
        evolutionObserver.disconnect();
        evolutionObserver = null;
      }
      if (evolutionParticlesInstance) {
        evolutionParticlesInstance.destroy();
        evolutionParticlesInstance = null;
      }
    });

    // ----------------------------------------------------
    // 2. Section Two: AI Tool Logos (8 tools surrounding central figure)
    // ----------------------------------------------------
    $scope.aiTools = [
      {
        name: 'ChatGPT',
        vendor: 'OpenAI',
        logo: 'assets/image/logo_2.jpg',
        tag: 'Conversational AI & Code',
        color: '#10a37f'
      },
      {
        name: 'Gemini',
        vendor: 'Google DeepMind',
        logo: 'assets/image/logo_4.jpg',
        tag: 'Multimodal AI',
        color: '#2563eb'
      },
      {
        name: 'Claude',
        vendor: 'Anthropic',
        logo: 'assets/image/logo_1.png',
        tag: 'Reasoning & Writing',
        color: '#d97706'
      },
      {
        name: 'Grok',
        vendor: 'xAI',
        logo: 'assets/image/logo_3.jpg',
        tag: 'Real-time Intelligence',
        color: '#18181b'
      },
      {
        name: 'Canva',
        vendor: 'Canva',
        logo: 'assets/image/logo_5.jpg',
        tag: 'Visual Design & Graphics',
        color: '#7c3aed'
      },
      {
        name: 'Higgsfield',
        vendor: 'Higgsfield AI',
        logo: 'assets/image/logo_7.png',
        tag: 'Video & Animation',
        color: '#a3e635'
      },
      {
        name: 'Perplexity',
        vendor: 'Perplexity AI',
        logo: 'assets/image/logo_6.jpg',
        tag: 'Deep Research & Search',
        color: '#0f172a'
      },
      {
        name: 'ElevenLabs',
        vendor: 'ElevenLabs',
        logo: 'assets/image/logo_8.png',
        tag: 'Voice & Audio AI',
        color: '#000000'
      }
    ];

    // Audiences & Use Cases (Matching reference design & requirements)
    $scope.audienceUseCases = [
      {
        title: 'Creators & Designers',
        description: 'Accelerate your creative process, generate visual assets, and draft copy in seconds.'
      },
      {
        title: 'Entrepreneurs & Marketers',
        description: 'Automate workflows, launch campaigns, and analyze user behavior with ease.'
      },
      {
        title: 'Developers & Tech Teams',
        description: 'Co-write code, debug in real time, and build sophisticated applications faster.'
      },
      {
        title: 'Students & Educators',
        description: 'Summarize complex information, develop ideas, and discover new ways of learning.'
      }
    ];

    // Target Audience Categories (Exact visual hierarchy as reference design)
    $scope.targetAudience = [
      {
        title: 'Creators & Writers',
        titleSi: 'නිර්මාණකරුවන් සහ ලේඛකයින්',
        description: 'Generate, edit, and refine content effortlessly.',
        color: '#06b6d4', // Cyan
        icon: '✍️'
      },
      {
        title: 'Designers & Artists',
        titleSi: 'නිර්මාණශීලී ශිල්පීන්',
        description: 'Visualize ideas and produce stunning assets in seconds.',
        color: '#3b82f6', // Royal Blue
        icon: '🎨'
      },
      {
        title: 'Developers & Engineers',
        titleSi: 'ක්‍රමලේඛකයින් සහ ඉංජිනේරුවන්',
        description: 'Accelerate coding, debug, and build smarter.',
        color: '#6366f1', // Indigo
        icon: '💻'
      },
      {
        title: 'Entrepreneurs & Freelancers',
        titleSi: 'ව්‍යවසායකයින් සහ Freelancers',
        description: 'Automate repetitive workflows, scale client deliverables.',
        color: '#10b981', // Emerald
        icon: '🚀'
      },
      {
        title: 'Teams & Marketers',
        titleSi: 'කණ්ඩායම් සහ අලෙවිකරුවන්',
        description: 'Automate workflows and scale campaigns seamlessly.',
        color: '#ec4899', // Pink
        icon: '📊'
      }
    ];

    // ----------------------------------------------------
    // AI Impact Survey — Simplified Job Role Inquiry
    // ----------------------------------------------------
    $scope.impactForm = {
      profession: ''
    };

    $scope.impactValidation = {
      professionError: ''
    };

    $scope.impactResult = null;
    $scope.hasSearchedImpact = false;

    // Predefined 5 professions list for dropdown
    $scope.professionsList = [
      { id: 'teacher', name: 'ගුරුවරයා / ගුරුවරිය', icon: '👨‍🏫' },
      { id: 'doctor', name: 'වෛද්‍යවරයා / වෛද්‍යවරිය', icon: '🩺' },
      { id: 'office', name: 'කාර්යාල සේවකයා / සේවිකාව', icon: '💼' },
      { id: 'designer', name: 'ග්‍රැෆික් නිර්මාණකරු / නිර්මාණකාරිය', icon: '🎨' },
      { id: 'marketer', name: 'අලෙවිකරණ නිලධාරියා / නිලධාරිනිය', icon: '📈' }
    ];

    // Predefined local Sinhala descriptions for each profession
    $scope.professionsData = {
      teacher: {
        id: 'teacher',
        name: 'ගුරුවරයා / ගුරුවරිය',
        icon: '👨‍🏫',
        badge: 'Education & Teaching',
        description: 'AI තාක්ෂණය මඟින් පාඩම් සැලසුම් සකස් කිරීම, ඉගෙනුම් ද්‍රව්‍ය නිර්මාණය, ප්‍රශ්න පත්‍ර සම්පාදනය සහ විවිධ මට්ටම්වල සිසුන් සඳහා පුද්ගලාරෝපිත ඉගෙනුම් සහාය ලබාදීම පහසු කර ඇත. එමඟින් ගුරුවරුන්ට පරිපාලන කාර්යයන් සඳහා වැයවන කාලය අවම කර සිසුන්ගේ අධ්‍යාපනික ප්‍රගතිය කෙරෙහි වැඩි අවධානයක් යොමු කළ හැකිය.'
      },
      doctor: {
        id: 'doctor',
        name: 'වෛද්‍යවරයා / වෛද්‍යවරිය',
        icon: '🩺',
        badge: 'Healthcare & Medicine',
        description: 'AI තාක්ෂණය මඟින් වෛද්‍ය වාර්තා සාරාංශ කිරීම, රෝග විනිශ්චය සඳහා වෛද්‍ය රූප විශ්ලේෂණයට සහාය වීම සහ නවතම පර්යේෂණ තොරතුරු කඩිනමින් සොයාගැනීම පහසු කර ඇත. එමඟින් වෛද්‍යවරුන්ට පරිපාලනමය කාර්යයන් පහසු කරමින් රෝගී සත්කාර සහ නිවැරදි සායනික තීරණ සඳහා වඩාත් කාලය යෙදවිය හැකිය.'
      },
      office: {
        id: 'office',
        name: 'කාර්යාල සේවකයා / සේවිකාව',
        icon: '💼',
        badge: 'Administration & Office',
        description: 'AI තාක්ෂණය මඟින් ඊමේල් ලිවීම, ලේඛන සාරාංශ කිරීම, දත්ත විශ්ලේෂණය සහ දෛනික පරිපාලන කාර්යයන් ස්වයංක්‍රීයව සිදුකිරීම පහසු කර ඇත. එමඟින් කාර්යාල සේවකයන්ට නැවත නැවත සිදුකරන වෙහෙසකර කාර්යයන් අවම කරමින් වඩාත් වැදගත් සහ උපායමාර්ගික කාර්යයන් කෙරෙහි අවධානය යොමු කළ හැකිය.'
      },
      designer: {
        id: 'designer',
        name: 'ග්‍රැෆික් නිර්මාණකරු / නිර්මාණකාරිය',
        icon: '🎨',
        badge: 'Creative & Graphic Design',
        description: 'AI තාක්ෂණය මඟින් නිර්මාණ අදහස් සොයාගැනීම, රූප නිර්මාණය කිරීම, වර්ණ සංයෝජන යෝජනා කිරීම සහ විවිධ නිර්මාණ සංකල්ප වේගයෙන් අත්හදා බැලීම පහසු කර ඇත. එමඟින් නිර්මාණකරුවන්ට කාලය ඉතිරි කරමින් වඩාත් නිර්මාණශීලී කාර්යයන් සඳහා අවධානය යොමු කළ හැකිය.'
      },
      marketer: {
        id: 'marketer',
        name: 'අලෙවිකරණ නිලධාරියා / නිලධාරිනිය',
        icon: '📈',
        badge: 'Marketing & Digital Strategy',
        description: 'AI තාක්ෂණය මඟින් ප්‍රචාරණ අන්තර්ගත සහ දැන්වීම් පිටපත් සැකසීම, පාරිභෝගික දත්ත විශ්ලේෂණය, වෙළඳපල ප්‍රවණතා හඳුනාගැනීම සහ campaign ideas වේගයෙන් නිර්මාණය කිරීම පහසු කර ඇත. එමඟින් අලෙවිකරුවන්ට වඩාත් සාර්ථක සන්නාම උපායමාර්ග සැලසුම් කිරීමට සහ ඉලක්කගත ප්‍රේක්ෂකයින් වෙත කාර්යක්ෂමව ළඟාවීමට හැකියාව ලැබේ.'
      }
    };

    // Form submit handler
    $scope.submitImpactFinder = function() {
      $scope.impactValidation.professionError = '';

      if (!$scope.impactForm.profession) {
        $scope.impactValidation.professionError = 'කරුණාකර ඔබේ රැකියාව තෝරන්න.';
        return;
      }

      const prof = $scope.professionsData[$scope.impactForm.profession];
      if (prof) {
        $scope.impactResult = {
          profession: prof,
          description: prof.description
        };
        $scope.hasSearchedImpact = true;
      }
    };

    // Reset handler
    $scope.resetImpactFinder = function() {
      $scope.impactResult = null;
      $scope.hasSearchedImpact = false;
      $scope.impactForm.profession = '';
      $scope.impactValidation.professionError = '';
    };

    // ----------------------------------------------------
    // Section 3: THE EVOLUTION — Artistic Scroll-Based Visual Experience
    // Pure Visuals (case_1 to case_5), Randomized Order & Layout Variant,
    // Multi-style Scroll-Triggered Animations via IntersectionObserver
    // ----------------------------------------------------
    var evolutionSourceImages = [
      { id: 'case_1', src: 'assets/image/case_1.jpg', alt: 'The Evolution - Case 1' },
      { id: 'case_2', src: 'assets/image/case_2.jpg', alt: 'The Evolution - Case 2' },
      { id: 'case_3', src: 'assets/image/case_3.jpg', alt: 'The Evolution - Case 3' },
      { id: 'case_4', src: 'assets/image/case_4.jpg', alt: 'The Evolution - Case 4' },
      { id: 'case_5', src: 'assets/image/case_5.jpg', alt: 'The Evolution - Case 5' }
    ];

    // 5 Distinct Animation Styles for the 5 Slots:
    // Slot 1: Cinematic Zoom & Glow Unveil
    // Slot 2: Left Horizon Kinetic Slide & 3D Tilt
    // Slot 3: Right Kinetic Slide & Soft Zoom
    // Slot 4: Aperture Shutter Geometric Mask Reveal
    // Slot 5: Majestic Parallax Floating Rise
    var evolutionAnimStyles = [
      'evo-anim-zoom-unveil',
      'evo-anim-slide-left-tilt',
      'evo-anim-slide-right-tilt',
      'evo-anim-aperture-reveal',
      'evo-anim-float-rise'
    ];

    var evolutionSlotClasses = [
      'evo-slot-1',
      'evo-slot-2',
      'evo-slot-3',
      'evo-slot-4',
      'evo-slot-5'
    ];

    // Composition layout variants (Zenith, Nadir, Apex)
    var layoutVariants = ['variant-zenith', 'variant-nadir', 'variant-apex'];
    $scope.evolutionLayoutVariant = layoutVariants[Math.floor(Math.random() * layoutVariants.length)];

    // True Fisher-Yates shuffle algorithm to guarantee unbiased non-sequential arrangement
    function shuffleEvolutionShowcase(sourceList) {
      var arr = sourceList.slice();
      for (var i = arr.length - 1; i > 0; i--) {
        var j = Math.floor(Math.random() * (i + 1));
        var temp = arr[i];
        arr[i] = arr[j];
        arr[j] = temp;
      }

      // Guarantee it never matches original sequential order case_1..case_5
      var isSequential = true;
      for (var k = 0; k < arr.length; k++) {
        if (arr[k].id !== sourceList[k].id) {
          isSequential = false;
          break;
        }
      }
      if (isSequential && arr.length > 1) {
        var swapItem = arr[0];
        arr[0] = arr[1];
        arr[1] = swapItem;
      }

      return arr.map(function(item, idx) {
        return {
          id: item.id,
          src: item.src,
          alt: item.alt,
          slotClass: evolutionSlotClasses[idx],
          animClass: evolutionAnimStyles[idx]
        };
      });
    }

    $scope.evolutionImages = shuffleEvolutionShowcase(evolutionSourceImages);

    // Scroll-triggered IntersectionObserver for smooth entrance animations
    var evolutionObserver = null;

    function initEvolutionObserver() {
      var items = document.querySelectorAll('.evolution-showcase-item');
      if (!items || items.length === 0) return;

      if (!('IntersectionObserver' in window)) {
        for (var i = 0; i < items.length; i++) {
          items[i].classList.add('is-revealed');
        }
        return;
      }

      var observerOptions = {
        root: null,
        rootMargin: '0px 0px -40px 0px',
        threshold: 0.12
      };

      evolutionObserver = new IntersectionObserver(function(entries, obs) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      }, observerOptions);

      items.forEach(function(el) {
        var rect = el.getBoundingClientRect();
        if (rect.top < (window.innerHeight || document.documentElement.clientHeight) && rect.bottom > 0) {
          el.classList.add('is-revealed');
        } else {
          evolutionObserver.observe(el);
        }
      });
    }

    // Schedule observer and particle initialization after DOM compilation
    setTimeout(function() {
      initEvolutionObserver();
      initEvolutionParticles();
    }, 120);

    // ----------------------------------------------------
    // Section 3 Canvas Particle Background System
    // Rich, colorful, multi-sized glowing floating particles
    // Reusing the project's Canvas Particle architecture
    // ----------------------------------------------------
    var evolutionParticlesInstance = null;

    function initEvolutionParticles() {
      var canvas = document.getElementById('evolution-particles');
      if (!canvas) return;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;

      var particles = [];
      var animationId = null;
      var isRunning = true;
      var mouse = { x: -9999, y: -9999, active: false };

      // Multi-color palette: Purple, Violet, Indigo, Cyan, Light blue, Soft pink
      var colorPalette = [
        '168, 85, 247', // Purple
        '139, 92, 246', // Violet
        '79, 70, 229',  // Indigo
        '6, 182, 212',  // Cyan
        '56, 189, 248', // Light blue
        '244, 114, 182' // Soft pink
      ];

      function resize() {
        var parent = canvas.parentElement;
        if (!parent) return;
        canvas.width = parent.offsetWidth;
        canvas.height = parent.offsetHeight;
      }

      function createParticles() {
        var width = canvas.width || 1200;
        var height = canvas.height || 1000;
        // Dense collection scaled dynamically to section area (50 - 150 particles)
        var count = Math.min(Math.max(Math.floor((width * height) / 14000), 50), 150);
        particles = [];

        for (var i = 0; i < count; i++) {
          var baseRadius = Math.random() * 3.6 + 1.2; // 1.2px to 4.8px
          // Occasional larger glowing ambient floater
          if (Math.random() < 0.1) {
            baseRadius = Math.random() * 3.2 + 4.5; // 4.5px to 7.7px
          }

          var speed = Math.random() * 0.45 + 0.15; // Slow, natural drift
          var angle = Math.random() * Math.PI * 2;
          var colorIndex = Math.floor(Math.random() * colorPalette.length);

          particles.push({
            x: Math.random() * width,
            y: Math.random() * height,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            baseRadius: baseRadius,
            radius: baseRadius,
            color: colorPalette[colorIndex],
            baseAlpha: Math.random() * 0.45 + 0.25, // 0.25 to 0.70
            alpha: 0.5,
            pulseSpeed: Math.random() * 0.025 + 0.01,
            pulseAngle: Math.random() * Math.PI * 2
          });
        }
      }

      function onMouseMove(e) {
        var rect = canvas.getBoundingClientRect();
        if (
          e.clientX >= rect.left && e.clientX <= rect.right &&
          e.clientY >= rect.top && e.clientY <= rect.bottom
        ) {
          mouse.x = e.clientX - rect.left;
          mouse.y = e.clientY - rect.top;
          mouse.active = true;
        } else {
          mouse.active = false;
        }
      }

      function onMouseLeave() {
        mouse.active = false;
      }

      function onResize() {
        resize();
        createParticles();
      }

      window.addEventListener('resize', onResize);
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseleave', onMouseLeave);

      var prefersReducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      function render() {
        if (!isRunning) return;
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        var width = canvas.width;
        var height = canvas.height;

        for (var i = 0; i < particles.length; i++) {
          var p = particles[i];

          if (!prefersReducedMotion) {
            // Natural breathing and floating
            p.pulseAngle += p.pulseSpeed;
            p.radius = p.baseRadius + Math.sin(p.pulseAngle) * 0.6;
            p.alpha = Math.min(Math.max(p.baseAlpha + Math.sin(p.pulseAngle) * 0.15, 0.15), 0.85);

            p.x += p.vx;
            p.y += p.vy;

            // Subtle mouse interaction (soft attraction)
            if (mouse.active) {
              var dx = mouse.x - p.x;
              var dy = mouse.y - p.y;
              var dist = Math.sqrt(dx * dx + dy * dy);
              if (dist < 180 && dist > 0) {
                var force = (180 - dist) / 180;
                p.x += (dx / dist) * force * 0.5;
                p.y += (dy / dist) * force * 0.5;
              }
            }

            // Smooth wrapping around canvas edges
            var margin = p.radius + 15;
            if (p.x < -margin) p.x = width + margin;
            if (p.x > width + margin) p.x = -margin;
            if (p.y < -margin) p.y = height + margin;
            if (p.y > height + margin) p.y = -margin;
          }

          // Draw Glowing Particle
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(p.radius, 0.5), 0, Math.PI * 2);
          ctx.fillStyle = 'rgba(' + p.color + ',' + p.alpha + ')';
          ctx.shadowBlur = p.radius * 3;
          ctx.shadowColor = 'rgba(' + p.color + ',' + (p.alpha * 0.85) + ')';
          ctx.fill();
        }

        if (!prefersReducedMotion) {
          animationId = requestAnimationFrame(render);
        }
      }

      resize();
      createParticles();
      render();

      evolutionParticlesInstance = {
        destroy: function() {
          isRunning = false;
          if (animationId) cancelAnimationFrame(animationId);
          window.removeEventListener('resize', onResize);
          window.removeEventListener('mousemove', onMouseMove);
          window.removeEventListener('mouseleave', onMouseLeave);
        }
      };
    }

    // ----------------------------------------------------
    // 3. Section Three: Course Highlights ("What You'll Achieve")
    // ----------------------------------------------------
    $scope.achieveCards = [
      {
        id: 1,
        title: 'Save Time, Work Faster',
        description: 'Complete tasks that normally take days in significantly less time.',
        gradientClass: 'icon-grad-cyan-blue',
        icon: 'speedometer'
      },
      {
        id: 2,
        title: 'Automate Repetitive Tasks',
        description: 'Reduce manual work by learning how to automate everyday tasks.',
        gradientClass: 'icon-grad-purple-indigo',
        icon: 'gear'
      },
      {
        id: 3,
        title: 'Work Smarter with AI',
        description: 'Discover how AI tools can simplify complex tasks and improve your workflow.',
        gradientClass: 'icon-grad-pink-rose',
        icon: 'sparkles'
      },
      {
        id: 4,
        title: 'Learn Practical Skills',
        description: 'Gain useful skills that you can apply directly to real-world tasks.',
        gradientClass: 'icon-grad-emerald-teal',
        icon: 'target'
      },
      {
        id: 5,
        title: 'Improve Your Workflow',
        description: 'Find faster and more effective ways to complete everyday work.',
        gradientClass: 'icon-grad-amber-orange',
        icon: 'workflow'
      },
      {
        id: 6,
        title: 'Simplify Complex Tasks',
        description: 'Break down challenging work into easier, more manageable steps.',
        gradientClass: 'icon-grad-blue-violet',
        icon: 'puzzle'
      }
    ];

    $scope.totalLessonsCount = 0;
    $scope.totalDurationMinutes = 0;

    $scope.formatDuration = function(seconds) {
      if (!seconds) return '0m';
      var totalSecs = parseInt(seconds, 10);
      var hours = Math.floor(totalSecs / 3600);
      var mins = Math.floor((totalSecs % 3600) / 60);
      if (hours > 0) {
        return hours + 'h ' + (mins > 0 ? mins + 'm' : '');
      }
      return mins + 'm';
    };

    // Helper: Map course to relevant tags (inspired by reference cards)
    $scope.getCourseTags = function(course) {
      if (!course) return ['AI & Tech', 'Practical Skills'];
      var cat = (course.category || '').toLowerCase();
      var title = (course.title || '').toLowerCase();

      if (cat.indexOf('information') !== -1 || title.indexOf('ict') !== -1) {
        return ['Python 3', 'MySQL DB', 'Data Structures'];
      }
      if (cat.indexOf('web') !== -1 || title.indexOf('web') !== -1) {
        return ['Full-Stack', 'Node.js', 'REST APIs'];
      }
      if (title.indexOf('calculus') !== -1 || title.indexOf('combined') !== -1) {
        return ['Calculus', 'Limits & Derivs', 'Integration'];
      }
      if (cat.indexOf('math') !== -1) {
        return ['Trigonometry', 'Algebraic Proofs', 'Geometry'];
      }
      if (cat.indexOf('english') !== -1) {
        return ['Grammar Core', 'Vocabulary', 'Spoken English'];
      }
      return ['Practical Skills', 'Core Theory', 'Real-World'];
    };

    // Helper: Map course to themed card color/icon
    $scope.getCourseMeta = function(course, index) {
      var iconStyles = [
        { bg: '#eff6ff', color: '#2563eb', icon: 'code' },
        { bg: '#f5f3ff', color: '#7c3aed', icon: 'zap' },
        { bg: '#ecfeff', color: '#0891b2', icon: 'layout' },
        { bg: '#ecfdf5', color: '#059669', icon: 'book' },
        { bg: '#fff7ed', color: '#ea580c', icon: 'cpu' }
      ];
      return iconStyles[index % iconStyles.length];
    };

    courseService.getPublishedCourses()
      .then(function(res) {
        if (res.data && res.data.data) {
          $scope.featuredCourses = res.data.data.courses || [];
          
          // Calculate genuine aggregated statistics
          var totalLessons = 0;
          var totalSecs = 0;
          $scope.featuredCourses.forEach(function(c) {
            totalLessons += (c.lesson_count || 0);
            totalSecs += parseInt(c.total_duration_seconds || 0, 10);
          });
          $scope.totalLessonsCount = totalLessons;
          $scope.totalDurationMinutes = Math.round(totalSecs / 60);
        }
      })
      .catch(function(err) {
        console.error('Failed to load courses for home:', err);
      })
      .finally(function() {
        $scope.loading = false;
      });

  }
]);
