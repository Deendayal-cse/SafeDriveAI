/**
 * SafeDriveAI — AI Driver Drowsiness Detection System
 * Landing page interactivity: navigation, scroll animations,
 * counter effects, and contact form handling.
 */

(function () {
  'use strict';

  // ===== DOM Element Cache =====
  const elements = {};

  /**
   * Cache frequently accessed DOM elements for performance.
   */
  function cacheElements() {
    elements.navbar = document.getElementById('navbar');
    elements.navLinks = document.getElementById('navLinks');
    elements.navToggle = document.getElementById('navToggle');
    elements.navLinkItems = document.querySelectorAll('.nav-link');
    elements.contactForm = document.getElementById('contactForm');
    elements.toastContainer = document.getElementById('toastContainer');
    elements.revealItems = document.querySelectorAll('.reveal');
    elements.counterValues = document.querySelectorAll('.hero-stat-value[data-count]');
  }

  // ===== Navigation =====

  /**
   * Initialize sticky navbar, mobile menu toggle, and smooth scroll links.
   */
  function initNavigation() {
    // Sticky navbar background on scroll
    window.addEventListener('scroll', handleNavbarScroll, { passive: true });
    handleNavbarScroll();

    // Mobile menu toggle
    elements.navToggle.addEventListener('click', toggleMobileMenu);

    // Smooth scroll + active link highlighting
    elements.navLinkItems.forEach(link => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        const targetId = link.getAttribute('href').slice(1);
        const target = document.getElementById(targetId);

        if (target) {
          target.scrollIntoView({ behavior: 'smooth' });
          closeMobileMenu();
        }
      });
    });

    // Close mobile menu when clicking outside
    document.addEventListener('click', (e) => {
      if (
        elements.navLinks.classList.contains('open') &&
        !elements.navLinks.contains(e.target) &&
        !elements.navToggle.contains(e.target)
      ) {
        closeMobileMenu();
      }
    });

    // Highlight active nav link on scroll
    window.addEventListener('scroll', debounce(updateActiveNavLink, 50), { passive: true });
  }

  /** Apply scrolled class to navbar when page is scrolled past threshold. */
  function handleNavbarScroll() {
    elements.navbar.classList.toggle('scrolled', window.scrollY > 50);
  }

  /** Toggle mobile navigation drawer open/closed. */
  function toggleMobileMenu() {
    const isOpen = elements.navLinks.classList.toggle('open');
    elements.navToggle.classList.toggle('active', isOpen);
    elements.navToggle.setAttribute('aria-expanded', isOpen);
  }

  /** Close the mobile navigation drawer. */
  function closeMobileMenu() {
    elements.navLinks.classList.remove('open');
    elements.navToggle.classList.remove('active');
    elements.navToggle.setAttribute('aria-expanded', 'false');
  }

  /**
   * Update the active state on nav links based on current scroll position.
   */
  function updateActiveNavLink() {
    const sections = ['home', 'features', 'dashboard', 'simulation', 'timeline', 'about'];
    const scrollPos = window.scrollY + 120;

    let currentSection = 'home';

    sections.forEach(id => {
      const section = document.getElementById(id);
      if (section && section.offsetTop <= scrollPos) {
        currentSection = id;
      }
    });

    elements.navLinkItems.forEach(link => {
      const href = link.getAttribute('href').slice(1);
      link.classList.toggle('active', href === currentSection);
    });
  }

  // ===== Scroll Reveal Animations =====

  /**
   * Initialize Intersection Observer for scroll-triggered reveal animations.
   * Staggers child elements within grids for a cascading effect.
   */
  function initScrollReveal() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );

    elements.revealItems.forEach((item, index) => {
      // Stagger animation delay for grid items
      const parent = item.parentElement;
      if (parent && (parent.classList.contains('features-grid') ||
          parent.classList.contains('team-grid'))) {
        const siblings = Array.from(parent.querySelectorAll('.reveal'));
        const siblingIndex = siblings.indexOf(item);
        item.style.transitionDelay = `${siblingIndex * 0.1}s`;
      }

      observer.observe(item);
    });
  }

  // ===== Hero Counter Animation =====

  /**
   * Animate numeric counters in the hero stats section.
   * Triggered when the hero section enters the viewport.
   */
  function initCounterAnimation() {
    const heroSection = document.getElementById('home');
    if (!heroSection) return;

    let animated = false;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !animated) {
          animated = true;
          elements.counterValues.forEach(counter => {
            animateCounter(counter, parseInt(counter.dataset.count, 10));
          });
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(heroSection);
  }

  /**
   * Animate a single counter element from 0 to its target value.
   * @param {HTMLElement} element - The counter span element
   * @param {number} target - The final numeric value
   * @param {number} duration - Animation duration in milliseconds
   */
  function animateCounter(element, target, duration = 1800) {
    const startTime = performance.now();

    function update(currentTime) {
      const elapsed = currentTime - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 4);
      element.textContent = Math.round(target * eased);

      if (progress < 1) {
        requestAnimationFrame(update);
      }
    }

    requestAnimationFrame(update);
  }

  // ===== Contact Form =====

  /**
   * Initialize contact form validation and submission handling.
   */
  function initContactForm() {
    if (!elements.contactForm) return;

    elements.contactForm.addEventListener('submit', (e) => {
      e.preventDefault();

      const formData = {
        name: document.getElementById('name'),
        email: document.getElementById('email'),
        subject: document.getElementById('subject'),
        message: document.getElementById('message')
      };

      // Clear previous error states
      Object.values(formData).forEach(field => field.classList.remove('error'));

      // Validate all fields
      let isValid = true;
      Object.values(formData).forEach(field => {
        if (!field.value.trim()) {
          field.classList.add('error');
          isValid = false;
        }
      });

      // Email format validation
      const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (formData.email.value && !emailPattern.test(formData.email.value)) {
        formData.email.classList.add('error');
        isValid = false;
        showToast('Please enter a valid email address.', 'error');
        return;
      }

      if (!isValid) {
        showToast('Please fill in all required fields.', 'error');
        return;
      }

      // Simulate successful submission
      showToast('Message sent successfully! We\'ll get back to you soon.', 'success');
      elements.contactForm.reset();
    });
  }

  // ===== Toast Notifications =====

  /**
   * Display a temporary toast notification.
   * @param {string} message - Message text to display
   * @param {string} type - Toast type: 'success' or 'error'
   */
  function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    elements.toastContainer.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = '0.3s ease';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  // ===== Utility: Debounce =====

  /**
   * Debounce a function to limit execution frequency.
   * @param {Function} fn - Function to debounce
   * @param {number} delay - Delay in milliseconds
   * @returns {Function} Debounced function
   */
  function debounce(fn, delay) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  // ===== Initialize Application =====

  /**
   * Bootstrap all modules when DOM is ready.
   */
  function init() {
    cacheElements();
    initNavigation();
    initScrollReveal();
    initCounterAnimation();
    initContactForm();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/**
 * SafeDriveAI — Vehicle Simulation, Emergency Response, Location,
 * Timeline, AI Report & Presentation Demo Module
 */
(function () {
  'use strict';

  // ===== Configuration =====
  const SIM_CONFIG = {
    SPEED_MIN: 60,
    SPEED_MAX: 80,
    SPEED_RING_MAX: 364.4,
    TREE_COUNT: 8,
    SIM_ADDRESSES: [
      'NH-48, Near Electronic City, Bangalore, Karnataka 560100',
      'Outer Ring Road, Marathahalli, Bangalore, Karnataka 560037',
      'Mumbai-Pune Expressway, Khandala, Maharashtra 410301',
      'Delhi-Jaipur Highway, Manesar, Haryana 122051'
    ]
  };

  // ===== DOM Cache =====
  const sim = {};

  function cacheSimElements() {
    sim.startDemoBtn = document.getElementById('startFullDemoBtn');
    sim.demoStatus = document.getElementById('demoStatus');
    sim.vehicleSceneWrap = document.getElementById('vehicleSceneWrap');
    sim.vehicleScene = document.getElementById('vehicleScene');
    sim.roadLanes = document.getElementById('roadLanes');
    sim.sceneCar = document.getElementById('sceneCar');
    sim.treesLeft = document.getElementById('treesLeft');
    sim.treesRight = document.getElementById('treesRight');
    sim.safeStopBanner = document.getElementById('safeStopBanner');
    sim.vehicleHud = document.getElementById('vehicleHud');
    sim.speedValue = document.getElementById('speedValue');
    sim.speedRing = document.getElementById('speedRing');
    sim.steeringWheel = document.getElementById('steeringWheel');
    sim.steeringValue = document.getElementById('steeringValue');
    sim.vehicleStatus = document.getElementById('vehicleStatus');
    sim.aiVehicleStatus = document.getElementById('aiVehicleStatus');
    sim.hazardStatus = document.getElementById('hazardStatus');
    sim.hudAiBadge = document.getElementById('hudAiBadge');
    sim.emergencyCards = document.querySelectorAll('.emergency-card');
    sim.locationLoading = document.getElementById('locationLoading');
    sim.locationGrid = document.getElementById('locationGrid');
    sim.locLatitude = document.getElementById('locLatitude');
    sim.locLongitude = document.getElementById('locLongitude');
    sim.locAddress = document.getElementById('locAddress');
    sim.locAccuracy = document.getElementById('locAccuracy');
    sim.locSource = document.getElementById('locSource');
    sim.timelineSteps = document.querySelectorAll('.timeline-step');
    sim.timelineLineFill = document.getElementById('timelineLineFill');
    sim.reportLoading = document.getElementById('reportLoading');
    sim.reportContent = document.getElementById('reportContent');
    sim.driverStatus = document.getElementById('driverStatus');
    sim.dashboard = document.getElementById('dashboard');

    // Cached elements for dashboard status updates during demo
    sim.fatigueRing = document.getElementById('fatigueRing');
    sim.fatigueValue = document.getElementById('fatigueValue');
    sim.fatigueLevelLabel = document.getElementById('fatigueLevelLabel');
    sim.attentionValue = document.getElementById('attentionValue');
    sim.attentionBar = document.getElementById('attentionBar');
    sim.eyeStatus = document.getElementById('eyeStatus');
    sim.drowsyOverlay = document.getElementById('drowsyOverlay');
    sim.obstacleCar = document.getElementById('obstacleCar');
    sim.crashFlash = document.getElementById('crashFlashOverlay');

    // Case 2 Elements
    sim.startAccidentDemoBtn = document.getElementById('startAccidentDemoBtn');
    sim.hudSirenIcon = document.getElementById('hudSirenIcon');
    sim.hospitalHud = document.getElementById('hospitalHud');
    sim.rescueScene = document.getElementById('rescueScene');
    sim.vTimelineSteps = document.querySelectorAll('.v-timeline-step');
    sim.vTimelineLineFill = document.getElementById('vTimelineLineFill');
    sim.reportContentCase2 = document.getElementById('reportContentCase2');
    sim.phoneNotification = document.getElementById('phoneNotification');
    sim.etaTimer = document.getElementById('etaTimer');
    sim.rescueAmbulance = document.getElementById('rescueAmbulance');
    sim.rescuePolice = document.getElementById('rescuePolice');
  }

  // ===== Vehicle & Simulation State =====
  let vehicleState = 'alert'; // alert | warning | drowsy | slowing | parking | stopped
  let currentSpeed = 72;
  let demoRunning = false;
  let demoTimeouts = [];
  let activeAnimationFrames = [];
  let locationData = null;
  let reportMetrics = {
    detectionTime: null,
    maxFatigue: 0,
    attentionSamples: [],
    alarmTriggered: false
  };

  // Web Audio Alarm Simulation
  let simAudioContext = null;
  let simAlarmOsc = null;
  let simAlarmGain = null;
  let simAlarmActive = false;

  // Speed fluctuation
  let fluctuationActive = false;

  // ===== Utility =====

  /** Promise-based delay for demo sequencing */
  function delay(ms) {
    return new Promise(resolve => {
      const id = setTimeout(resolve, ms);
      demoTimeouts.push(id);
    });
  }

  /** Clear all pending demo timers */
  function clearDemoTimers() {
    demoTimeouts.forEach(id => clearTimeout(id));
    demoTimeouts = [];
  }

  /** Update speedometer ring stroke offset based on speed (0–120 km/h scale) */
  function updateSpeedRing(speed) {
    if (!sim.speedRing) return;
    const pct = Math.min(speed / 120, 1);
    sim.speedRing.style.strokeDashoffset = SIM_CONFIG.SPEED_RING_MAX * (1 - pct);
  }

  /** Set displayed speed with smooth number transition */
  function setSpeed(speed) {
    currentSpeed = Math.round(Math.max(0, Math.min(120, speed)));
    if (sim.speedValue) sim.speedValue.textContent = currentSpeed;
    updateSpeedRing(currentSpeed);
  }

  /** Animate a numeric value over duration */
  function animateValue(start, end, duration, onUpdate) {
    return new Promise(resolve => {
      const startTime = performance.now();
      let frameId;
      function step(now) {
        const progress = Math.min((now - startTime) / duration, 1);
        const val = start + (end - start) * progress;
        onUpdate(val, progress);
        if (progress < 1) {
          frameId = requestAnimationFrame(step);
          activeAnimationFrames.push(frameId);
        } else {
          resolve();
        }
      }
      frameId = requestAnimationFrame(step);
      activeAnimationFrames.push(frameId);
    });
  }

  // ===== Web Audio Alarm player =====
  function startSimAlarm() {
    if (simAlarmActive) return;
    simAlarmActive = true;
    try {
      simAudioContext = simAudioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (simAudioContext.state === 'suspended') {
        simAudioContext.resume();
      }
      simAlarmOsc = simAudioContext.createOscillator();
      simAlarmGain = simAudioContext.createGain();

      simAlarmOsc.type = 'square';
      simAlarmOsc.frequency.setValueAtTime(880, simAudioContext.currentTime);
      simAlarmGain.gain.setValueAtTime(0.3, simAudioContext.currentTime);

      const pulse = () => {
        if (!simAlarmActive || !simAlarmGain) return;
        const t = simAudioContext.currentTime;
        simAlarmGain.gain.setValueAtTime(0.1, t);
        simAlarmGain.gain.linearRampToValueAtTime(0.4, t + 0.15);
        simAlarmGain.gain.linearRampToValueAtTime(0.1, t + 0.3);
        const timeoutId = setTimeout(pulse, 300);
        demoTimeouts.push(timeoutId);
      };

      simAlarmOsc.connect(simAlarmGain);
      simAlarmGain.connect(simAudioContext.destination);
      simAlarmOsc.start();
      pulse();
    } catch (err) {
      console.warn('Simulation audio alarm failed:', err);
    }
  }

  function stopSimAlarm() {
    simAlarmActive = false;
    if (simAlarmOsc) {
      try {
        simAlarmOsc.stop();
        simAlarmOsc.disconnect();
      } catch (e) {}
      simAlarmOsc = null;
    }
    if (simAlarmGain) {
      try {
        simAlarmGain.disconnect();
      } catch (e) {}
      simAlarmGain = null;
    }
  }

  function playCrashSound() {
    try {
      const ctx = simAudioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      
      // Create noise buffer for the impact sound
      const bufferSize = ctx.sampleRate * 1.5; // 1.5 seconds
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      
      // Fill with random noise (white noise)
      for (let i = 0; i < bufferSize; i++) {
        data[i] = Math.random() * 2 - 1;
      }
      
      const noiseNode = ctx.createBufferSource();
      noiseNode.buffer = buffer;
      
      // Create a lowpass filter for a deeper crash sound
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(300, ctx.currentTime);
      filter.frequency.exponentialRampToValueAtTime(10, ctx.currentTime + 1.2);
      
      // Create gain node for decay
      const gainNode = ctx.createGain();
      gainNode.gain.setValueAtTime(0.8, ctx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 1.2);
      
      noiseNode.connect(filter);
      filter.connect(gainNode);
      gainNode.connect(ctx.destination);
      noiseNode.start();
      
      // Synthesize low frequency rumble oscillator
      const rumble = ctx.createOscillator();
      const rumbleGain = ctx.createGain();
      rumble.type = 'sawtooth';
      rumble.frequency.setValueAtTime(120, ctx.currentTime);
      rumble.frequency.linearRampToValueAtTime(10, ctx.currentTime + 0.8);
      
      rumbleGain.gain.setValueAtTime(0.5, ctx.currentTime);
      rumbleGain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.8);
      
      rumble.connect(rumbleGain);
      rumbleGain.connect(ctx.destination);
      rumble.start();
      rumble.stop(ctx.currentTime + 0.8);
    } catch (err) {
      console.warn('Simulation crash sound failed:', err);
    }
  }

  // ===== Speed Fluctuation Loop =====
  function startSpeedFluctuationLoop() {
    fluctuationActive = true;
    const startTime = performance.now();
    function tick(now) {
      if (!fluctuationActive) return;
      const elapsed = now - startTime;
      // Oscillate speed smoothly between 72 and 78 km/h
      const speed = Math.round(75 + 3 * Math.sin(elapsed / 800));
      setSpeed(speed);
      const frameId = requestAnimationFrame(tick);
      activeAnimationFrames.push(frameId);
    }
    const frameId = requestAnimationFrame(tick);
    activeAnimationFrames.push(frameId);
  }

  function stopSpeedFluctuationLoop() {
    fluctuationActive = false;
  }

  // ===== Tree Generation =====

  /** Populate roadside trees with staggered scroll animations */
  function initTrees() {
    [sim.treesLeft, sim.treesRight].forEach((container, side) => {
      if (!container) return;
      container.innerHTML = '';
      for (let i = 0; i < SIM_CONFIG.TREE_COUNT; i++) {
        const tree = document.createElement('div');
        tree.className = 'roadside-tree';
        tree.style.left = `${10 + Math.random() * 60}%`;
        tree.style.animationDuration = `${2.5 + Math.random() * 2}s`;
        tree.style.animationDelay = `${-(i * 0.6)}s`;
        if (side === 1) tree.style.transform = `scaleX(-1)`;
        container.appendChild(tree);
      }
    });
  }

  // ===== Reset & Helpers =====

  function resetSimulation() {
    // 1. Clear all timeouts, intervals and animation frames
    clearDemoTimers();
    stopSpeedFluctuationLoop();
    stopSimAlarm();

    activeAnimationFrames.forEach(id => cancelAnimationFrame(id));
    activeAnimationFrames = [];

    // 2. Reset timeline track
    resetTimeline();

    // 3. Reset emergency cards
    resetEmergencyCards();

    // 4. Reset report
    resetReport();

    // 5. Reset dashboard classes
    if (sim.dashboard) {
      sim.dashboard.classList.remove('dashboard-drowsy', 'dashboard-warning');
    }
    if (sim.vehicleHud) {
      sim.vehicleHud.classList.remove('hud-red', 'hud-blue');
    }
    if (sim.sceneCar) {
      sim.sceneCar.className = 'scene-car'; // remove hazards, brake lights, shoulder pull-overs
      sim.sceneCar.style.bottom = '';
      sim.sceneCar.style.left = '';
      sim.sceneCar.style.transform = '';
    }
    if (sim.obstacleCar) {
      sim.obstacleCar.className = 'scene-obstacle-car';
      sim.obstacleCar.style.bottom = '';
      sim.obstacleCar.style.left = '';
      sim.obstacleCar.style.transform = '';
    }
    if (sim.vehicleScene) {
      sim.vehicleScene.classList.remove('crash-shake');
    }
    if (sim.crashFlash) {
      sim.crashFlash.classList.remove('active');
    }
    if (sim.roadLanes) {
      sim.roadLanes.className = 'road-lanes';
      sim.roadLanes.style.animationPlayState = 'running';
      sim.roadLanes.style.animationDuration = '0.6s';
    }
    if (sim.safeStopBanner) {
      sim.safeStopBanner.classList.remove('active');
      sim.safeStopBanner.setAttribute('aria-hidden', 'true');
    }
    if (sim.drowsyOverlay) {
      sim.drowsyOverlay.classList.remove('active');
      sim.drowsyOverlay.setAttribute('aria-hidden', 'true');
    }

    // 6. Reset steering wheel
    if (sim.steeringWheel) {
      sim.steeringWheel.className = 'steering-wheel';
    }
    if (sim.steeringValue) sim.steeringValue.textContent = 'Center';

    // 7. Reset values and status fields
    setSpeed(72);
    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'Alert';
      sim.driverStatus.className = 'status-value status-ok';
    }
    if (sim.vehicleStatus) {
      sim.vehicleStatus.textContent = 'Driving Normally';
      sim.vehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'Monitoring — All Clear';
      sim.aiVehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.hazardStatus) sim.hazardStatus.textContent = 'Off';
    if (sim.hudAiBadge) sim.hudAiBadge.textContent = 'AI Active';

    // 8. Reset fatigue elements
    if (sim.fatigueValue) sim.fatigueValue.textContent = '0';
    if (sim.fatigueRing) {
      sim.fatigueRing.style.strokeDashoffset = '326.73';
      sim.fatigueRing.classList.remove('level-yellow', 'level-red');
    }
    if (sim.fatigueLevelLabel) {
      sim.fatigueLevelLabel.textContent = 'Low';
      sim.fatigueLevelLabel.classList.remove('level-yellow', 'level-red');
    }

    // 9. Reset attention elements
    if (sim.attentionValue) sim.attentionValue.textContent = '100';
    if (sim.attentionBar) {
      sim.attentionBar.style.width = '100%';
      sim.attentionBar.classList.remove('low');
    }

    // 10. Reset eye status
    if (sim.eyeStatus) sim.eyeStatus.textContent = 'Alert (EAR: 0.28)';

    // 11. Reset tree animations
    document.querySelectorAll('.roadside-tree').forEach(tree => {
      tree.style.animationPlayState = 'running';
      tree.style.animationDuration = `${2.5 + Math.random() * 2}s`;
    });

    // 12. Case 2 Emergency resets
    if (sim.rescueScene) sim.rescueScene.style.display = 'none';
    if (sim.vehicleScene) sim.vehicleScene.style.display = 'block';
    if (sim.hospitalHud) sim.hospitalHud.style.display = 'none';
    if (sim.vehicleHud) sim.vehicleHud.style.display = 'block';
    
    // Toggle correct emergency cards back to Case 1 defaults
    const gpsCard = document.querySelector('[data-emergency="gps"]');
    const hospitalCard = document.querySelector('[data-emergency="hospital"]');
    const ambulanceCard = document.querySelector('[data-emergency="ambulance"]');
    const policeCard = document.querySelector('[data-emergency="police"]');
    if (gpsCard) gpsCard.style.display = 'block';
    if (hospitalCard) hospitalCard.style.display = 'none';
    if (ambulanceCard) ambulanceCard.style.display = 'block';
    if (policeCard) policeCard.style.display = 'block';

    const msgEl = document.getElementById('familyNotificationMessage');
    if (msgEl) {
      msgEl.style.display = 'none';
    }
    setFamilyMessageCase1();

    // Reset emergency cards text to Case 1 defaults
    sim.emergencyCards.forEach(card => {
      const steps = card.querySelectorAll('.emergency-step');
      if (steps.length >= 3) {
        steps[1].textContent = 'Processing...';
        steps[2].textContent = 'Sent Successfully ✅';
      }
    });

    // Restore horizontal timeline step titles and text back to their default drowsiness detection flow
    const steps = sim.timelineSteps;
    if (steps && steps.length >= 9) {
      const s6Title = steps[6].querySelector('h4');
      const s6Text = steps[6].querySelector('p');
      if (s6Title) s6Title.textContent = 'Location Shared';
      if (s6Text) s6Text.textContent = 'GPS coordinates sent to emergency contacts.';

      const s7Title = steps[7].querySelector('h4');
      const s7Text = steps[7].querySelector('p');
      if (s7Title) s7Title.textContent = 'Emergency Services Notified';
      if (s7Text) s7Text.textContent = 'Ambulance, police, and family alerted automatically.';

      const s8Title = steps[8].querySelector('h4');
      const s8Text = steps[8].querySelector('p');
      if (s8Title) s8Title.textContent = 'Driver Protected';
      if (s8Text) s8Text.textContent = 'Mission complete — potential accident prevented.';
    }

    // Restore the report labels in CASE 1's report back to their defaults
    const metrics = document.querySelectorAll('#reportContent .report-metric');
    if (metrics.length >= 8) {
      const label4 = metrics[3].querySelector('.report-label');
      const val4 = metrics[3].querySelector('.report-value');
      if (label4) label4.textContent = 'Average Attention Score';
      if (val4) val4.textContent = '—';

      const label5 = metrics[4].querySelector('.report-label');
      const val5 = metrics[4].querySelector('.report-value');
      if (label5) label5.textContent = 'Alarm Status';
      if (val5) val5.textContent = '—';

      const label7 = metrics[6].querySelector('.report-label');
      const val7 = metrics[6].querySelector('.report-value');
      if (label7) label7.textContent = 'Emergency Status';
      if (val7) val7.textContent = '—';
    }

    if (sim.reportBadge) {
      const badgeText = sim.reportBadge.querySelector('.report-badge-text');
      if (badgeText) {
        badgeText.innerHTML = `
          <strong>MISSION SUCCESSFUL</strong>
          <span>Driver Protected Successfully</span>
        `;
      }
    }

    // Hide Case 2 timelines and reports
    if (sim.vTimelineSteps) {
      sim.vTimelineSteps.forEach(step => step.classList.remove('active', 'complete'));
    }
    if (sim.vTimelineLineFill) sim.vTimelineLineFill.style.height = '0%';
    
    const timelineTrack = document.getElementById('timelineTrack');
    const rescueTimelineTrack = document.getElementById('rescueTimelineTrack');
    if (timelineTrack) timelineTrack.style.display = 'block';
    if (rescueTimelineTrack) rescueTimelineTrack.style.display = 'none';

    if (sim.reportContentCase2) {
      sim.reportContentCase2.hidden = true;
      sim.reportContentCase2.style.display = 'none';
    }

    if (sim.phoneNotification) {
      sim.phoneNotification.style.display = 'none';
    }

    if (sim.hudSirenIcon) {
      sim.hudSirenIcon.style.display = 'none';
      sim.hudSirenIcon.classList.remove('pulsing');
    }

    // Reset Hospital HUD text fields
    const fields2 = {
      patientStatus: 'Monitoring...',
      driverCondition: 'Trauma Detected',
      bloodPressure: '120/80 mmHg',
      pulseRate: '75 bpm',
      oxygenLevel: '98%',
      hospitalEta: '05:00',
      hospitalReady: 'Standby'
    };
    Object.entries(fields2).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) {
        el.textContent = val;
        if (id === 'patientStatus') el.style.color = '#f59e0b';
        if (id === 'driverCondition') el.style.color = '#ef4444';
        if (id === 'hospitalReady') el.style.color = '#10b981';
      }
    });
  }

  // ===== Emergency Response Cards =====

  /** Reset all emergency cards to Waiting state */
  function resetEmergencyCards() {
    sim.emergencyCards.forEach(card => {
      card.classList.remove('active', 'complete');
      const steps = card.querySelectorAll('.emergency-step');
      steps.forEach((step, i) => {
        step.classList.toggle('active', i === 0);
      });
    });
  }

  /**
   * Animate a single emergency card: Waiting → Processing → Sent
   * @param {HTMLElement} card - Emergency card element
   */
  async function animateEmergencyCard(card) {
    const steps = card.querySelectorAll('.emergency-step');
    card.classList.add('active');

    // Waiting (already active)
    await delay(600);

    // Processing
    steps[0].classList.remove('active');
    steps[1].classList.add('active');
    await delay(1200);

    // Sent Successfully
    steps[1].classList.remove('active');
    steps[2].classList.add('active');
    card.classList.remove('active');
    card.classList.add('complete');
    await delay(400);
  }

  // ===== Live Location =====

  /** Simulated coordinates near Bangalore */
  function generateSimulatedLocation() {
    const baseLat = 12.9716 + (Math.random() - 0.5) * 0.05;
    const baseLng = 77.5946 + (Math.random() - 0.5) * 0.05;
    return {
      latitude: baseLat,
      longitude: baseLng,
      accuracy: Math.round(15 + Math.random() * 35),
      address: SIM_CONFIG.SIM_ADDRESSES[Math.floor(Math.random() * SIM_CONFIG.SIM_ADDRESSES.length)],
      source: 'Simulated GPS'
    };
  }

  /** Display location data in the panel */
  function displayLocation(data) {
    locationData = data;
    if (sim.locLatitude) sim.locLatitude.textContent = data.latitude.toFixed(6) + '°';
    if (sim.locLongitude) sim.locLongitude.textContent = data.longitude.toFixed(6) + '°';
    if (sim.locAddress) sim.locAddress.textContent = data.address;
    if (sim.locAccuracy) sim.locAccuracy.textContent = '±' + data.accuracy + ' meters';
    if (sim.locSource) sim.locSource.textContent = data.source;
    if (sim.locationLoading) sim.locationLoading.classList.add('hidden');
  }

  /** Request browser geolocation or fall back to simulated coords */
  function initLocation() {
    if (!sim.locationLoading) return;
    sim.locationLoading.classList.remove('hidden');
    displayLocation(generateSimulatedLocation());
  }

  // ===== Timeline =====

  /** Reset timeline to initial state */
  function resetTimeline() {
    sim.timelineSteps.forEach(step => step.classList.remove('active', 'complete'));
    if (sim.timelineLineFill) sim.timelineLineFill.style.height = '0%';
  }

  /** Activate a timeline step by index (0–8) */
  function activateTimelineStep(index) {
    const total = sim.timelineSteps.length;
    sim.timelineSteps.forEach((step, i) => {
      step.classList.remove('active');
      if (i < index) step.classList.add('complete');
      else step.classList.remove('complete');
      if (i === index) step.classList.add('active');
    });
    if (sim.timelineLineFill && total > 1) {
      sim.timelineLineFill.style.height = `${(index / (total - 1)) * 100}%`;
    }
  }

  /** Mark all timeline steps complete */
  function completeTimeline() {
    sim.timelineSteps.forEach(step => {
      step.classList.remove('active');
      step.classList.add('complete');
    });
    if (sim.timelineLineFill) sim.timelineLineFill.style.height = '100%';
  }

  // ===== AI Report =====

  /** Reset report panel to loading state */
  function resetReport() {
    if (sim.reportLoading) sim.reportLoading.classList.remove('hidden');
    if (sim.reportContent) sim.reportContent.hidden = true;
  }

  /** Generate and display AI report with demo metrics */
  function showReport() {
    const now = new Date();
    const detectionTime = reportMetrics.detectionTime || now;
    const reactionMs = 920;
    const maxFatigue = 88;
    const avgAttention = 42;

    const fields = {
      reportDetectionTime: detectionTime.toLocaleTimeString('en-US', { hour12: false }),
      reportReactionTime: reactionMs + ' ms',
      reportMaxFatigue: maxFatigue + '%',
      reportAvgAttention: avgAttention + '%',
      reportAlarmStatus: 'Activated ✓',
      reportVehicleStatus: 'Parked Safely ✓',
      reportEmergencyStatus: 'All Alerts Sent ✓',
      reportAccuracy: '98.7%'
    };

    Object.entries(fields).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    if (sim.reportLoading) sim.reportLoading.classList.add('hidden');
    if (sim.reportContent) {
      sim.reportContent.hidden = false;
      sim.reportContent.style.display = 'block'; // ensure visible
    }
  }

  /** Append a timestamped entry to the live AI log panel. */
  function addLog(message, type = '') {
    const aiLog = document.getElementById('aiLog');
    if (!aiLog) return;
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour12: false });
    const entry = document.createElement('div');
    entry.className = `ai-log-entry${type ? ' ' + type : ''}`;
    entry.innerHTML = `<time>[${timeStr}]</time> ${message}`;
    aiLog.appendChild(entry);
    aiLog.scrollTop = aiLog.scrollHeight;
  }

  function setFamilyMessageCase1() {
    const msgEl = document.getElementById('familyNotificationMessage');
    if (msgEl) {
      msgEl.innerHTML = `
        <p style="margin: 0 0 0.4rem 0; color: var(--white); font-weight: 600;">Message:</p>
        <p style="margin: 0 0 0.2rem 0;">Driver drowsiness detected.</p>
        <p style="margin: 0 0 0.2rem 0;">The AI safely parked the vehicle.</p>
        <p style="margin: 0 0 0.2rem 0;">Live GPS location has been shared.</p>
        <p style="margin: 0; color: var(--danger); font-weight: 500;">Please contact the driver immediately.</p>
      `;
    }
  }

  function setFamilyMessageCase2() {
    const msgEl = document.getElementById('familyNotificationMessage');
    if (msgEl) {
      msgEl.innerHTML = `
        <p style="margin: 0 0 0.4rem 0; color: var(--white); font-weight: 600;">Message:</p>
        <p style="margin: 0 0 0.2rem 0; color: var(--danger); font-weight: bold;">Driver Drowsiness Detected.</p>
        <p style="margin: 0 0 0.2rem 0; color: var(--danger); font-weight: bold;">Accident Detected.</p>
        <p style="margin: 0 0 0.2rem 0;">Live GPS location and nearby hospital location have been shared.</p>
        <p style="margin: 0; color: var(--warning); font-weight: 500;">Ambulance dispatched to pick up the victim.</p>
      `;
    }
  }

  // ===== Case 1 Helper Functions =====

  function resetSimulationCase1() {
    // 1. Clear all timeouts, intervals and animation frames
    clearDemoTimers();
    stopSpeedFluctuationLoop();
    stopSimAlarm();

    activeAnimationFrames.forEach(id => cancelAnimationFrame(id));
    activeAnimationFrames = [];

    // 2. Reset timeline track
    resetTimeline();

    // 3. Reset emergency cards
    resetEmergencyCards();
    const msgEl = document.getElementById('familyNotificationMessage');
    if (msgEl) {
      msgEl.style.display = 'none';
    }
    setFamilyMessageCase1();

    // 4. Reset report
    resetReportCase1();

    // 5. Reset dashboard classes
    if (sim.dashboard) {
      sim.dashboard.classList.remove('dashboard-drowsy', 'dashboard-warning');
    }
    if (sim.vehicleHud) {
      sim.vehicleHud.classList.remove('hud-red', 'hud-blue');
    }
    if (sim.sceneCar) {
      sim.sceneCar.className = 'scene-car'; // remove hazards, brake lights, shoulder pull-overs
      sim.sceneCar.style.bottom = '';
      sim.sceneCar.style.left = '';
      sim.sceneCar.style.transform = '';
    }
    if (sim.obstacleCar) {
      sim.obstacleCar.style.display = 'none'; // Case 1: Hide obstacle car completely
    }
    if (sim.vehicleScene) {
      sim.vehicleScene.classList.remove('crash-shake');
    }
    if (sim.crashFlash) {
      sim.crashFlash.classList.remove('active');
    }
    if (sim.roadLanes) {
      sim.roadLanes.className = 'road-lanes';
      sim.roadLanes.style.animationPlayState = 'running';
      sim.roadLanes.style.animationDuration = '0.6s';
    }
    if (sim.safeStopBanner) {
      sim.safeStopBanner.classList.remove('active');
      sim.safeStopBanner.setAttribute('aria-hidden', 'true');
    }
    if (sim.drowsyOverlay) {
      sim.drowsyOverlay.classList.remove('active');
      sim.drowsyOverlay.setAttribute('aria-hidden', 'true');
    }

    // 6. Reset steering wheel
    if (sim.steeringWheel) {
      sim.steeringWheel.className = 'steering-wheel';
      sim.steeringWheel.style.transform = '';
    }
    if (sim.steeringValue) sim.steeringValue.textContent = 'Center';

    // 7. Reset values and status fields
    setSpeed(72);
    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'Alert';
      sim.driverStatus.className = 'status-value status-ok';
    }
    if (sim.vehicleStatus) {
      sim.vehicleStatus.textContent = 'Driving Normally';
      sim.vehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'Monitoring — All Clear';
      sim.aiVehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.hazardStatus) sim.hazardStatus.textContent = 'Off';
    if (sim.hudAiBadge) sim.hudAiBadge.textContent = 'AI Active';

    // 8. Reset fatigue elements
    if (sim.fatigueValue) sim.fatigueValue.textContent = '0';
    if (sim.fatigueRing) {
      sim.fatigueRing.style.strokeDashoffset = '326.73';
      sim.fatigueRing.classList.remove('level-yellow', 'level-red');
    }
    if (sim.fatigueLevelLabel) {
      sim.fatigueLevelLabel.textContent = 'Low';
      sim.fatigueLevelLabel.classList.remove('level-yellow', 'level-red');
    }

    // 9. Reset attention elements
    if (sim.attentionValue) sim.attentionValue.textContent = '100';
    if (sim.attentionBar) {
      sim.attentionBar.style.width = '100%';
      sim.attentionBar.classList.remove('low');
    }

    // 10. Reset eye status
    if (sim.eyeStatus) sim.eyeStatus.textContent = 'Alert (EAR: 0.28)';

    // 11. Reset tree animations
    document.querySelectorAll('.roadside-tree').forEach(tree => {
      tree.style.animationPlayState = 'running';
      tree.style.animationDuration = `${2.5 + Math.random() * 2}s`;
    });

    // 12. Case 1 Custom layouts
    if (sim.rescueScene) sim.rescueScene.style.display = 'none';
    if (sim.vehicleScene) sim.vehicleScene.style.display = 'block';
    if (sim.hospitalHud) sim.hospitalHud.style.display = 'none';
    if (sim.vehicleHud) sim.vehicleHud.style.display = 'block';
    
    // Show ONLY Family card, hide Ambulance, Police, GPS, Hospital
    const familyCard = document.querySelector('[data-emergency="family"]');
    const ambulanceCard = document.querySelector('[data-emergency="ambulance"]');
    const policeCard = document.querySelector('[data-emergency="police"]');
    const gpsCard = document.querySelector('[data-emergency="gps"]');
    const hospitalCard = document.querySelector('[data-emergency="hospital"]');
    
    if (familyCard) familyCard.style.display = 'block';
    if (ambulanceCard) ambulanceCard.style.display = 'none';
    if (policeCard) policeCard.style.display = 'none';
    if (gpsCard) gpsCard.style.display = 'none';
    if (hospitalCard) hospitalCard.style.display = 'none';



    // Ensure Case 1 timeline is visible
    const timelineTrack = document.getElementById('timelineTrack');
    const rescueTimelineTrack = document.getElementById('rescueTimelineTrack');
    if (timelineTrack) timelineTrack.style.display = 'block';
    if (rescueTimelineTrack) rescueTimelineTrack.style.display = 'none';

    // Customize horizontal timeline steps for Case 1
    const steps = sim.timelineSteps;
    if (steps && steps.length >= 9) {
      const s6Title = steps[6].querySelector('h4');
      const s6Text = steps[6].querySelector('p');
      if (s6Title) s6Title.textContent = 'GPS Location Retrieved';
      if (s6Text) s6Text.textContent = 'Vehicle coordinates locked and verified.';

      const s7Title = steps[7].querySelector('h4');
      const s7Text = steps[7].querySelector('p');
      if (s7Title) s7Title.textContent = 'Family Notification Sent';
      if (s7Text) s7Text.textContent = 'Drowsiness alert and GPS link shared with family.';

      const s8Title = steps[8].querySelector('h4');
      const s8Text = steps[8].querySelector('p');
      if (s8Title) s8Title.textContent = 'AI Safety Report Generated';
      if (s8Text) s8Text.textContent = 'Accident prevention analysis complete.';
    }

    if (sim.reportContentCase2) {
      sim.reportContentCase2.hidden = true;
      sim.reportContentCase2.style.display = 'none';
    }

    if (sim.phoneNotification) {
      sim.phoneNotification.style.display = 'none';
    }

    if (sim.hudSirenIcon) {
      sim.hudSirenIcon.style.display = 'none';
      sim.hudSirenIcon.classList.remove('pulsing');
    }
  }

  function resetReportCase1() {
    if (sim.reportLoading) sim.reportLoading.classList.remove('hidden');
    if (sim.reportContent) {
      sim.reportContent.hidden = true;
      sim.reportContent.style.display = 'none';
    }
  }

  function showReportCase1() {
    const now = new Date();
    const detectionTime = reportMetrics.detectionTime || now;
    const reactionMs = 920;
    const maxFatigue = 88;

    // Dynamically rename report labels for Case 1
    const metrics = document.querySelectorAll('#reportContent .report-metric');
    if (metrics.length >= 8) {
      const label4 = metrics[3].querySelector('.report-label');
      const val4 = metrics[3].querySelector('.report-value');
      if (label4) label4.textContent = 'Safe Stop Status';
      if (val4) val4.textContent = 'Completed ✓';

      const label5 = metrics[4].querySelector('.report-label');
      const val5 = metrics[4].querySelector('.report-value');
      if (label5) label5.textContent = 'GPS Status';
      if (val5) val5.textContent = 'Locked ✓';

      const label7 = metrics[6].querySelector('.report-label');
      const val7 = metrics[6].querySelector('.report-value');
      if (label7) label7.textContent = 'Family Notification Status';
      if (val7) val7.textContent = 'Sent ✓';
    }

    const fields = {
      reportDetectionTime: detectionTime.toLocaleTimeString('en-US', { hour12: false }),
      reportReactionTime: reactionMs + ' ms',
      reportMaxFatigue: maxFatigue + '%',
      reportVehicleStatus: 'Parked Safely ✓',
      reportAccuracy: '99.2%'
    };

    Object.entries(fields).forEach(([id, val]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    });

    if (sim.reportBadge) {
      const badgeText = sim.reportBadge.querySelector('.report-badge-text');
      if (badgeText) {
        badgeText.innerHTML = `
          <strong>MISSION SUCCESSFUL</strong>
          <span style="display: block; margin-top: 0.25rem;">Accident Prevented Successfully</span>
          <span>Driver Protected by AI Safe Stop</span>
        `;
      }
    }

    if (sim.reportLoading) sim.reportLoading.classList.add('hidden');
    if (sim.reportContent) {
      sim.reportContent.hidden = false;
      sim.reportContent.style.display = 'block';
    }
  }

  async function animateEmergencyCardCase1(card) {
    const steps = card.querySelectorAll('.emergency-step');
    card.classList.add('active');

    // Step 1: Waiting...
    await delay(1000);

    // Step 2: Sending...
    steps[0].classList.remove('active');
    steps[1].textContent = 'Sending...';
    steps[1].classList.add('active');
    await delay(1500);

    // Step 3: Delivered Successfully
    steps[1].classList.remove('active');
    steps[2].textContent = 'Delivered Successfully ✅';
    steps[2].classList.add('active');
    card.classList.remove('active');
    card.classList.add('complete');

    const msgEl = document.getElementById('familyNotificationMessage');
    if (msgEl) {
      msgEl.style.display = 'block';
    }
    await delay(1000);
  }

  // ===== Presentation Demo Orchestrator =====

  /** Case 1: Accident Prevention Demo Sequence */
  async function runFullDemo() {
    if (demoRunning) return;
    demoRunning = true;

    // Instantly initialize audio context inside click event stack to prevent browser autoplay block
    try {
      simAudioContext = simAudioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (simAudioContext.state === 'suspended') {
        simAudioContext.resume();
      }
    } catch (e) {
      console.warn('AudioContext failed to start:', e);
    }

    // Reset components & clear animations for Case 1
    resetSimulationCase1();

    // Disable start button during presentation
    if (sim.startDemoBtn) {
      sim.startDemoBtn.disabled = true;
      const icon = sim.startDemoBtn.querySelector('.demo-btn-icon');
      const label = sim.startDemoBtn.querySelector('.demo-btn-label');
      if (icon) icon.textContent = '⏳';
      if (label) label.textContent = 'Demo Running...';
    }
    if (sim.demoStatus) sim.demoStatus.textContent = 'Demo starting...';

    // Scroll to simulation section
    document.getElementById('simulation')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    await delay(1200);

    // ==========================================
    // STEP 1: Normal alert driving (0s - 5s)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 1/8 — Cruising normally. AI monitoring active...';
    activateTimelineStep(0);
    vehicleState = 'alert';

    if (sim.vehicleHud) {
      sim.vehicleHud.classList.remove('hud-red');
      sim.vehicleHud.classList.add('hud-blue');
    }
    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'Alert';
      sim.driverStatus.className = 'status-value status-ok';
    }
    if (sim.vehicleStatus) {
      sim.vehicleStatus.textContent = 'Driving Normally';
      sim.vehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'Monitoring — All Clear';
      sim.aiVehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.hudAiBadge) sim.hudAiBadge.textContent = 'AI Active';

    // Start fluctuating speed smoothly between 70–80 km/h
    startSpeedFluctuationLoop();
    addLog('System started. Monitoring driver fatigue levels...', 'success');

    await delay(5000);

    // ==========================================
    // STEP 2: Driver becomes sleepy (5s - 7s)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 2/8 — Driver fatigue detected! Rising PERCLOS score...';
    activateTimelineStep(1);
    vehicleState = 'warning';
    
    // Change dashboard border to warning (orange)
    if (sim.dashboard) {
      sim.dashboard.classList.remove('dashboard-drowsy');
      sim.dashboard.classList.add('dashboard-warning');
    }
    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'Fatigue Rising';
      sim.driverStatus.className = 'status-value status-warn';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'Monitoring...';
      sim.aiVehicleStatus.className = 'hud-status-value status-warn';
    }

    // Set a delay to trigger the next AI text update
    delay(1000).then(() => {
      if (vehicleState === 'warning') {
        if (sim.aiVehicleStatus) sim.aiVehicleStatus.textContent = 'Fatigue Detected';
        addLog('AI Warning: Eyelid closure rate (PERCLOS) exceeds threshold.', 'warn');
        activateTimelineStep(2);
      }
    });

    // Animate fatigue meter (0% -> 75%), EAR (0.28 -> 0.14), and attention (100% -> 45%) over 2 seconds
    await animateValue(0, 1, 2000, (progress) => {
      const fatigue = Math.round(75 * progress);
      if (sim.fatigueValue) sim.fatigueValue.textContent = fatigue;
      if (sim.fatigueRing) {
        sim.fatigueRing.style.strokeDashoffset = 326.73 * (1 - fatigue / 100);
        sim.fatigueRing.classList.toggle('level-yellow', fatigue > 40);
      }
      if (sim.fatigueLevelLabel) {
        sim.fatigueLevelLabel.textContent = fatigue > 40 ? 'Moderate' : 'Low';
        sim.fatigueLevelLabel.classList.toggle('level-yellow', fatigue > 40);
      }

      const attention = Math.round(100 - 55 * progress);
      if (sim.attentionValue) sim.attentionValue.textContent = attention;
      if (sim.attentionBar) {
        sim.attentionBar.style.width = `${attention}%`;
        sim.attentionBar.classList.toggle('low', attention < 50);
      }

      const ear = (0.28 - 0.14 * progress).toFixed(2);
      if (sim.eyeStatus) sim.eyeStatus.textContent = `Drowsy (EAR: ${ear})`;
    });

    stopSpeedFluctuationLoop(); // stop smooth fluctuation to transition to stop sequence
    await delay(100);

    // ==========================================
    // STEP 3: Alarm activates (7s - 9s)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 3/8 — AI alarm active. Alerting driver...';
    activateTimelineStep(3);
    vehicleState = 'drowsy';

    reportMetrics.detectionTime = new Date();
    reportMetrics.alarmTriggered = true;

    // Transition dashboard to red border and show flash alert overlay
    if (sim.dashboard) {
      sim.dashboard.classList.remove('dashboard-warning');
      sim.dashboard.classList.add('dashboard-drowsy');
    }
    if (sim.vehicleHud) {
      sim.vehicleHud.classList.remove('hud-blue');
      sim.vehicleHud.classList.add('hud-red');
    }
    if (sim.hudAiBadge) sim.hudAiBadge.textContent = 'AI Alert';
    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'DROWSINESS DETECTED';
      sim.driverStatus.className = 'status-value status-danger';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'DROWSINESS DETECTED!';
      sim.aiVehicleStatus.className = 'hud-status-value status-danger';
    }

    if (sim.drowsyOverlay) {
      sim.drowsyOverlay.classList.add('active');
      sim.drowsyOverlay.setAttribute('aria-hidden', 'false');
    }

    // Play synthesized alert sound
    startSimAlarm();
    addLog('CRITICAL: Prolonged eye closure detected! SOUND ALARM TRIGGERED.', 'danger');

    // Increase fatigue to 88% and drop EAR to 0.08 over 2 seconds
    await animateValue(0, 1, 2000, (progress) => {
      const fatigue = Math.round(75 + 13 * progress);
      if (sim.fatigueValue) sim.fatigueValue.textContent = fatigue;
      if (sim.fatigueRing) {
        sim.fatigueRing.style.strokeDashoffset = 326.73 * (1 - fatigue / 100);
        sim.fatigueRing.classList.add('level-red');
      }
      if (sim.fatigueLevelLabel) {
        sim.fatigueLevelLabel.textContent = 'High';
        sim.fatigueLevelLabel.classList.add('level-red');
      }

      const attention = Math.round(45 - 20 * progress);
      if (sim.attentionValue) sim.attentionValue.textContent = attention;
      if (sim.attentionBar) {
        sim.attentionBar.style.width = `${attention}%`;
      }

      const ear = (0.14 - 0.06 * progress).toFixed(2);
      if (sim.eyeStatus) sim.eyeStatus.textContent = `Closed (EAR: ${ear})`;
    });

    await delay(100);

    // ==========================================
    // STEP 4 & 5: Autonomous Safe Stop Pull-over Trajectory
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 4/8 — Driver unresponsive. Initializing safe pull-over...';
    activateTimelineStep(4);
    vehicleState = 'slowing';

    // Show glowing Safe Stop Banner
    if (sim.safeStopBanner) {
      const bannerText = sim.safeStopBanner.querySelector('.safe-stop-text');
      if (bannerText) {
        bannerText.textContent = 'AI Safe Stop Activated';
        bannerText.style.borderColor = '#10b981';
        bannerText.style.color = '#10b981';
      }
      sim.safeStopBanner.classList.add('active');
      sim.safeStopBanner.setAttribute('aria-hidden', 'false');
    }

    // Set car classes for hazards, brake lights
    if (sim.sceneCar) {
      sim.sceneCar.classList.add('hazards-on', 'brake-lights-active');
    }
    if (sim.hazardStatus) sim.hazardStatus.textContent = 'ON — Flashing';

    addLog('AI Safe Stop: No driver response. Initiating autonomous lane change & park.', 'success');

    // Dismiss alarm flashing popup after a short slowdown delay (1.5 seconds)
    delay(1500).then(() => {
      if (sim.drowsyOverlay) {
        sim.drowsyOverlay.classList.remove('active');
        sim.drowsyOverlay.setAttribute('aria-hidden', 'true');
      }
      stopSimAlarm();
    });

    // Decelerate speed from 75 to 0 over 5.5 seconds smoothly while steering to the side
    await animateValue(75, 0, 5500, (speed, progress) => {
      setSpeed(speed);

      // Smooth pull-over trajectory: left goes from 50% to 18%, bottom goes from 18% to 24%
      if (sim.sceneCar) {
        const ourBottom = 18 + 6 * progress;
        const ourLeft = 50 - 32 * progress;
        const ourRot = -12 * progress;
        sim.sceneCar.style.bottom = `${ourBottom}%`;
        sim.sceneCar.style.left = `${ourLeft}%`;
        sim.sceneCar.style.transform = `translateX(-50%) rotate(${ourRot}deg)`;
      }

      // Rotate steering wheel gradually: from 0deg to -30deg during lane change and returns to center at the end
      if (sim.steeringWheel) {
        let steerRotation = 0;
        if (progress < 0.75) {
          steerRotation = -30 * (progress / 0.75);
          if (sim.steeringValue) sim.steeringValue.textContent = 'Left ←';
        } else {
          steerRotation = -30 * (1 - (progress - 0.75) / 0.25);
          if (sim.steeringValue) sim.steeringValue.textContent = 'Center';
        }
        sim.steeringWheel.style.transform = `rotate(${steerRotation}deg)`;
      }

      // Update vehicle status based on current speed
      if (speed > 50) {
        if (sim.vehicleStatus) {
          sim.vehicleStatus.textContent = 'Slowing Down';
          sim.vehicleStatus.className = 'hud-status-value status-warn';
        }
        if (sim.aiVehicleStatus) {
          sim.aiVehicleStatus.textContent = 'Drowsiness Detected';
          sim.aiVehicleStatus.className = 'hud-status-value status-danger';
        }
      } else if (speed > 10) {
        if (sim.vehicleStatus) {
          sim.vehicleStatus.textContent = 'Parking Safely';
          sim.vehicleStatus.className = 'hud-status-value status-warn';
        }
      } else {
        if (sim.steeringValue) sim.steeringValue.textContent = 'Parked';
        if (sim.steeringWheel) {
          sim.steeringWheel.style.transform = '';
          sim.steeringWheel.className = 'steering-wheel';
        }
      }

      // Sync road speed animation with current car speed
      if (speed > 1) {
        const roadAnimDur = (0.6 * (75 / speed)).toFixed(2) + 's';
        if (sim.roadLanes) {
          sim.roadLanes.style.animationDuration = roadAnimDur;
        }
        document.querySelectorAll('.roadside-tree').forEach(tree => {
          const treeAnimDur = (3.0 * (75 / speed)).toFixed(2) + 's';
          tree.style.animationDuration = treeAnimDur;
        });
      }
    });

    vehicleState = 'stopped';
    setSpeed(0);

    if (sim.roadLanes) {
      sim.roadLanes.style.animationPlayState = 'paused';
    }
    document.querySelectorAll('.roadside-tree').forEach(tree => {
      tree.style.animationPlayState = 'paused';
    });

    if (sim.vehicleStatus) {
      sim.vehicleStatus.textContent = 'Parked Safely';
      sim.vehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'Safe Stop Completed';
      sim.aiVehicleStatus.className = 'hud-status-value status-ok';
    }

    addLog('AI Safe Stop Complete: Vehicle parked safely at roadside.', 'success');
    activateTimelineStep(5); // Vehicle Parks Safely
    await delay(1500);

    // ==========================================
    // STEP 6: GPS location retrieved
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 6/8 — Retrieving secure GPS location...';
    activateTimelineStep(6); // GPS Location Retrieved

    if (sim.locationLoading) sim.locationLoading.classList.remove('hidden');
    if (sim.locationGrid) sim.locationGrid.style.opacity = '0.3';
    
    // Acquire location coordinates
    await delay(1200);
    const loc = generateSimulatedLocation();
    displayLocation(loc);
    if (sim.locationGrid) sim.locationGrid.style.opacity = '1';
    addLog(`GPS location acquired: Latitude ${loc.latitude.toFixed(5)}, Longitude ${loc.longitude.toFixed(5)}`, 'success');

    await delay(1500);

    // ==========================================
    // STEP 7: Family Notification sent
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 7/8 — Notifying family members...';
    activateTimelineStep(7); // Family Notification Sent

    // Animate Family card only (Waiting -> Sending -> Delivered ✅)
    const familyCard = document.querySelector('[data-emergency="family"]');
    if (familyCard) {
      await animateEmergencyCardCase1(familyCard);
      addLog('Emergency Alert: Family notified successfully.', 'success');
    }

    await delay(1500);

    // ==========================================
    // STEP 8: Complete Timeline & Show Accident Prevention Report
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 8/8 — Driver protected! Completing session...';
    activateTimelineStep(8); // AI Safety Report Generated
    completeTimeline();
    await delay(1500);

    if (sim.demoStatus) sim.demoStatus.textContent = 'Generating post-incident AI report...';
    document.getElementById('report')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await delay(1000);

    // Generate AI report
    showReportCase1();
    addLog('Post-incident Accident Prevention report generated successfully.', 'success');

    // Finalize button state
    if (sim.demoStatus) sim.demoStatus.textContent = 'Demo complete — MISSION SUCCESSFUL ✓';
    if (sim.startDemoBtn) {
      sim.startDemoBtn.disabled = false;
      const icon = sim.startDemoBtn.querySelector('.demo-btn-icon');
      const label = sim.startDemoBtn.querySelector('.demo-btn-label');
      if (icon) icon.textContent = '↻';
      if (label) label.textContent = 'Replay Demo';
    }

    demoRunning = false;
  }



  // ===== Case 2 Helper Functions =====

  let collisionWarningInterval = null;
  function startCollisionWarningAlarm() {
    try {
      simAudioContext = simAudioContext || new (window.AudioContext || window.webkitAudioContext)();
      const ctx = simAudioContext;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }
      
      let isBeep = true;
      collisionWarningInterval = setInterval(() => {
        if (!isBeep) {
          isBeep = true;
          return;
        }
        isBeep = false;
        
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, ctx.currentTime);
        gain.gain.setValueAtTime(0.3, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.15);
      }, 300);
    } catch (err) {
      console.warn('Collision warning sound failed:', err);
    }
  }

  function stopCollisionWarningAlarm() {
    if (collisionWarningInterval) {
      clearInterval(collisionWarningInterval);
      collisionWarningInterval = null;
    }
  }

  function triggerSmokeEffect() {
    const smokeContainer = document.createElement('div');
    smokeContainer.id = 'smokeContainer';
    smokeContainer.style.position = 'absolute';
    smokeContainer.style.bottom = '28%';
    smokeContainer.style.left = '22%';
    smokeContainer.style.transform = 'translateX(-50%)';
    smokeContainer.style.fontSize = '2.5rem';
    smokeContainer.style.zIndex = '30';
    smokeContainer.style.pointerEvents = 'none';
    smokeContainer.innerHTML = '💨';
    
    if (sim.vehicleScene) {
      sim.vehicleScene.appendChild(smokeContainer);
    }
    
    let opacity = 0.8;
    let bottom = 28;
    const smokeInterval = setInterval(() => {
      opacity -= 0.05;
      bottom += 1.5;
      if (smokeContainer) {
        smokeContainer.style.opacity = opacity;
        smokeContainer.style.bottom = `${bottom}%`;
        smokeContainer.innerHTML = Math.random() > 0.5 ? '💨' : '🌫️';
      }
      if (opacity <= 0) {
        clearInterval(smokeInterval);
        smokeContainer.remove();
      }
    }, 150);

    setTimeout(() => {
      clearInterval(smokeInterval);
      smokeContainer.remove();
    }, 3000);
  }

  async function animateEmergencyCardCase2(card) {
    const statusContainer = card.querySelector('.emergency-status');
    if (statusContainer) {
      statusContainer.innerHTML = `
        <span class="emergency-step waiting active">Waiting</span>
        <span class="emergency-step preparing">Preparing Message</span>
        <span class="emergency-step sending">Sending</span>
        <span class="emergency-step delivered">Delivered Successfully</span>
      `;
    }
    const steps = card.querySelectorAll('.emergency-step');
    card.classList.add('active');

    // 1. Waiting
    await delay(300);

    // 2. Preparing Message
    steps[0].classList.remove('active');
    steps[1].classList.add('active');
    await delay(450);

    // 3. Sending
    steps[1].classList.remove('active');
    steps[2].classList.add('active');
    await delay(450);

    // 4. Delivered Successfully
    steps[2].classList.remove('active');
    steps[3].classList.add('active');
    card.classList.remove('active');
    card.classList.add('complete');
    await delay(200);
  }

  /** Request actual browser geolocation or fall back to simulated coordinates */
  function getActualOrSimulatedLocation() {
    return new Promise((resolve) => {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: Math.round(position.coords.accuracy || 15),
              address: 'Bangalore City Centre (Detected via Browser Geolocation)',
              source: 'Device GPS'
            });
          },
          (error) => {
            console.log("Geolocation error or permission denied, using simulated coordinates:", error);
            resolve(generateSimulatedLocation());
          },
          { timeout: 4000 }
        );
      } else {
        resolve(generateSimulatedLocation());
      }
    });
  }

  /** Activate a vertical timeline step by index (0–8) */
  function activateVTimelineStep(index) {
    const total = sim.vTimelineSteps.length;
    sim.vTimelineSteps.forEach((step, i) => {
      step.classList.remove('active');
      if (i < index) step.classList.add('complete');
      else step.classList.remove('complete');
      if (i === index) step.classList.add('active');
    });
    if (sim.vTimelineLineFill && total > 1) {
      sim.vTimelineLineFill.style.height = `${(index / (total - 1)) * 100}%`;
    }
  }

  /** Case 2: Accident Response Demo Sequence */
  async function runAccidentDemo() {
    if (demoRunning) return;
    demoRunning = true;

    // Instantly initialize audio context inside click event stack to prevent browser autoplay block
    try {
      simAudioContext = simAudioContext || new (window.AudioContext || window.webkitAudioContext)();
      if (simAudioContext.state === 'suspended') {
        simAudioContext.resume();
      }
    } catch (e) {
      console.warn('AudioContext failed to start:', e);
    }

    // Reset components & clear animations
    resetSimulation();

    // Disable start buttons during presentation
    if (sim.startDemoBtn) sim.startDemoBtn.disabled = true;
    if (sim.startAccidentDemoBtn) {
      sim.startAccidentDemoBtn.disabled = true;
      const icon = sim.startAccidentDemoBtn.querySelector('.demo-btn-icon');
      const label = sim.startAccidentDemoBtn.querySelector('.demo-btn-label');
      if (icon) icon.textContent = '⏳';
      if (label) label.textContent = 'Demo Running...';
    }
    if (sim.demoStatus) sim.demoStatus.textContent = 'Accident Response Demo starting...';

    // Scroll to simulation section
    document.getElementById('simulation')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    await delay(1200);

    // ==========================================
    // STEP 1: Cruising Normally (0s - 3s)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 1/10 — Cruising normally. Obstacle ahead...';
    vehicleState = 'alert';
    
    // Ensure highway scene is visible, rescue is hidden
    if (sim.rescueScene) sim.rescueScene.style.display = 'none';
    if (sim.vehicleScene) sim.vehicleScene.style.display = 'block';
    if (sim.hospitalHud) sim.hospitalHud.style.display = 'none';
    if (sim.vehicleHud) sim.vehicleHud.style.display = 'block';

    if (sim.vehicleHud) {
      sim.vehicleHud.classList.remove('hud-red');
      sim.vehicleHud.classList.add('hud-blue');
    }
    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'Alert';
      sim.driverStatus.className = 'status-value status-ok';
    }
    if (sim.vehicleStatus) {
      sim.vehicleStatus.textContent = 'Driving Normally';
      sim.vehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'Monitoring — All Clear';
      sim.aiVehicleStatus.className = 'hud-status-value status-ok';
    }
    if (sim.hudAiBadge) sim.hudAiBadge.textContent = 'AI Active';

    // Obstacle car is hidden initially
    if (sim.obstacleCar) {
      sim.obstacleCar.style.display = 'none';
      sim.obstacleCar.style.bottom = '';
      sim.obstacleCar.style.left = '';
      sim.obstacleCar.style.transform = '';
    }

    startSpeedFluctuationLoop();
    addLog('Case 2 started. Vehicle cruising at speed. Obstacle ahead.', 'info');
    await delay(3000);

    // ==========================================
    // STEP 2: Pre-collision Alert & Warning (3s - 5.5s) (PROBLEM 2)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 2/10 — COLLISION WARNING! Warning alarm beeping...';
    vehicleState = 'warning';
    stopSpeedFluctuationLoop();

    // Play beeping alarm sound
    startCollisionWarningAlarm();

    // Blink dashboard in yellow
    if (sim.dashboard) {
      sim.dashboard.classList.remove('dashboard-drowsy');
      sim.dashboard.classList.add('dashboard-warning');
    }
    if (sim.vehicleHud) {
      sim.vehicleHud.classList.remove('hud-red');
      sim.vehicleHud.classList.add('hud-blue');
    }
    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'COLLISION ALERT';
      sim.driverStatus.className = 'status-value status-warn';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'COLLISION WARNING!';
      sim.aiVehicleStatus.className = 'hud-status-value status-warn';
    }

    // Show obstacle car growing/approaching from the horizon
    if (sim.obstacleCar) {
      sim.obstacleCar.style.display = 'block';
      sim.obstacleCar.style.bottom = '55%';
      sim.obstacleCar.style.left = '50%';
      sim.obstacleCar.style.transform = 'translateX(-50%) scale(0.4)';
    }

    // Animate obstacle car getting closer
    await animateValue(0, 1, 2500, (progress) => {
      if (sim.obstacleCar) {
        const obsBottom = 55 - 17 * progress;
        const obsScale = 0.4 + 0.45 * progress;
        sim.obstacleCar.style.bottom = `${obsBottom}%`;
        sim.obstacleCar.style.transform = `translateX(-50%) scale(${obsScale})`;
      }
      setSpeed(Math.round(75 - 15 * progress));
    });

    // ==========================================
    // STEP 3: Accident / Collision (5.5s - 8s) (PROBLEM 1)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 3/10 — Accident Detected! Collision registered...';
    stopCollisionWarningAlarm();

    // Trigger crash audio & visual overlays
    playCrashSound();
    if (sim.crashFlash) {
      sim.crashFlash.classList.add('active');
    }
    if (sim.vehicleScene) {
      sim.vehicleScene.classList.add('crash-shake');
    }

    // Trigger smoke effect for 3 seconds
    triggerSmokeEffect();

    // Dashboard becomes EMERGENCY ACTIVE
    if (sim.dashboard) {
      sim.dashboard.classList.remove('dashboard-warning');
      sim.dashboard.classList.add('dashboard-drowsy');
    }
    if (sim.vehicleHud) {
      sim.vehicleHud.classList.remove('hud-blue');
      sim.vehicleHud.classList.add('hud-red');
    }
    if (sim.hudAiBadge) sim.hudAiBadge.textContent = 'EMERGENCY ACTIVE';

    if (sim.driverStatus) {
      sim.driverStatus.textContent = 'ACCIDENT DETECTED';
      sim.driverStatus.className = 'status-value status-danger';
    }
    if (sim.aiVehicleStatus) {
      sim.aiVehicleStatus.textContent = 'EMERGENCY ACTIVE';
      sim.aiVehicleStatus.className = 'hud-status-value status-danger';
    }

    // Freeze cars in impact pose
    if (sim.sceneCar) {
      sim.sceneCar.style.bottom = '24%';
      sim.sceneCar.style.left = '50%';
      sim.sceneCar.style.transform = 'translateX(-50%) rotate(0deg)';
    }
    if (sim.obstacleCar) {
      sim.obstacleCar.style.bottom = '28%';
      sim.obstacleCar.style.left = '50%';
      sim.obstacleCar.style.transform = 'translateX(-50%) scale(0.85)';
    }

    setSpeed(15);
    addLog('CRITICAL IMPACT DETECTED! Collision confirmed. AI Emergency protocol active.', 'danger');
    
    // Activate Case 2 timeline steps
    const rescueTimelineTrack = document.getElementById('rescueTimelineTrack');
    const timelineTrack = document.getElementById('timelineTrack');
    if (timelineTrack) timelineTrack.style.display = 'none';
    if (rescueTimelineTrack) {
      rescueTimelineTrack.style.display = 'block';
      rescueTimelineTrack.classList.add('reveal', 'active');
    }
    activateVTimelineStep(0); // Accident Occurs
    await delay(1200);
    activateVTimelineStep(1); // AI Detects Impact

    await delay(1300);

    // Remove crash overlays
    if (sim.crashFlash) {
      sim.crashFlash.classList.remove('active');
    }
    if (sim.vehicleScene) {
      sim.vehicleScene.classList.remove('crash-shake');
    }

    // ==========================================
    // STEP 4: Post-impact Secure & Roll-over (8s - 11.5s) (PROBLEM 3)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 4/10 — Collision registered. Parking emergency vehicle...';
    vehicleState = 'stopped';

    // Hazard lights blink
    if (sim.sceneCar) {
      sim.sceneCar.classList.add('hazards-on', 'brake-lights-active');
    }
    if (sim.hazardStatus) sim.hazardStatus.textContent = 'ON — Flashing';

    // Slowly roll to left roadside shoulder and park safely
    await animateValue(15, 0, 3500, (speed, progress) => {
      setSpeed(speed);

      // Trajectory: roll slowly to left shoulder (left: 18%, bottom: 24%)
      if (sim.sceneCar) {
        const ourLeft = 50 - 32 * progress;
        const ourRot = -12 * progress;
        sim.sceneCar.style.left = `${ourLeft}%`;
        sim.sceneCar.style.transform = `translateX(-50%) rotate(${ourRot}deg)`;
      }

      // Rotate steering indicator
      if (sim.steeringWheel) {
        const steerRotation = -30 * (1 - progress);
        sim.steeringWheel.style.transform = `rotate(${steerRotation}deg)`;
        if (sim.steeringValue) sim.steeringValue.textContent = 'Left ←';
      }

      if (speed <= 1) {
        if (sim.steeringValue) sim.steeringValue.textContent = 'Parked';
        if (sim.steeringWheel) {
          sim.steeringWheel.style.transform = '';
          sim.steeringWheel.className = 'steering-wheel';
        }
      }
    });

    // Parked completely
    setSpeed(0);
    if (sim.roadLanes) {
      sim.roadLanes.style.animationPlayState = 'paused';
    }
    document.querySelectorAll('.roadside-tree').forEach(tree => {
      tree.style.animationPlayState = 'paused';
    });

    // Display 'Emergency Vehicle Secured'
    if (sim.safeStopBanner) {
      const bannerText = sim.safeStopBanner.querySelector('.safe-stop-text');
      if (bannerText) {
        bannerText.textContent = 'Emergency Vehicle Secured';
        bannerText.style.borderColor = '#10b981';
        bannerText.style.color = '#10b981';
      }
      sim.safeStopBanner.classList.add('active');
    }
    if (sim.vehicleStatus) {
      sim.vehicleStatus.textContent = 'Vehicle Secured';
      sim.vehicleStatus.className = 'hud-status-value status-ok';
    }

    addLog('AI Emergency: Emergency vehicle secured safely at shoulder.', 'success');
    await delay(1500);

    // ==========================================
    // STEP 5: GPS Location (11.5s - 15.5s) (PROBLEM 4)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 5/10 — Locking GPS coordinates...';
    if (sim.locationLoading) sim.locationLoading.classList.remove('hidden');
    if (sim.locationGrid) sim.locationGrid.style.opacity = '0.3';

    // GPS Acquisition Loop
    const stepsGPS = ['Searching GPS...', 'Connecting Satellites...', 'Location Found', 'Coordinates Locked'];
    for (const stepText of stepsGPS) {
      if (sim.locationLoading) {
        const span = sim.locationLoading.querySelector('span');
        if (span) span.textContent = stepText;
      }
      await delay(900);
    }
    activateVTimelineStep(2); // GPS Locked

    const loc = await getActualOrSimulatedLocation();
    displayLocation(loc);
    if (sim.locationGrid) sim.locationGrid.style.opacity = '1';
    addLog(`GPS Locked: Latitude ${loc.latitude.toFixed(6)}, Longitude ${loc.longitude.toFixed(6)}`, 'success');
    await delay(1200);

    // ==========================================
    // STEP 6: Emergency Alerts (15.5s - 22s) (PROBLEM 5)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 6/10 — Dispatching emergency alerts...';

    // Show Hospital card instead of GPS card in the HTML grid for Case 2
    const gpsCard = document.querySelector('[data-emergency="gps"]');
    const hospitalCard = document.querySelector('[data-emergency="hospital"]');
    if (gpsCard) gpsCard.style.display = 'none';
    if (hospitalCard) hospitalCard.style.display = 'block';

    const cardsCase2 = [
      { el: document.querySelector('[data-emergency="family"]'), log: 'Emergency Alert: Family notified successfully.', vStep: 3 },
      { el: document.querySelector('[data-emergency="ambulance"]'), log: 'Emergency Alert: Ambulance dispatched.', vStep: 4 },
      { el: document.querySelector('[data-emergency="police"]'), log: 'Emergency Alert: Highway patrol dispatched.', vStep: 5 },
      { el: document.querySelector('[data-emergency="hospital"]'), log: 'Emergency Alert: Trauma hospital prepared.', vStep: 6 }
    ];

    for (const cardObj of cardsCase2) {
      if (cardObj.el) {
        await animateEmergencyCardCase2(cardObj.el);
        addLog(cardObj.log, 'success');
        activateVTimelineStep(cardObj.vStep);
        
        // Show message text box inside family notification card after it finishes delivering
        if (cardObj.el.getAttribute('data-emergency') === 'family') {
          setFamilyMessageCase2();
          const msgEl = document.getElementById('familyNotificationMessage');
          if (msgEl) {
            msgEl.style.display = 'block';
          }
        }
      }
    }
    await delay(1200);

    // ==========================================
    // STEP 7: Live Rescue & Hospital Panel (22s - 32s) (PROBLEM 6 & 7)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 7/10 — Tracking rescue team dispatch...';
    
    // Switch to Rescue scene animation
    if (sim.vehicleScene) sim.vehicleScene.style.display = 'none';
    if (sim.rescueScene) {
      sim.rescueScene.style.display = 'flex';
      const telemetryStatus = document.getElementById('telemetryStatusText');
      if (telemetryStatus) telemetryStatus.textContent = 'Hospital: Receiving driver telemetry...';
    }

    if (sim.rescueAmbulance) sim.rescueAmbulance.style.left = '0%';
    if (sim.rescuePolice) sim.rescuePolice.style.left = '0%';

    addLog('Rescue services dispatched: ambulance and police heading to site.', 'info');

    // Run countdown and update positions
    const etas = ['05:00', '04:20', '03:30', '02:10', 'Arrived'];
    const ambulancePositions = ['0%', '20%', '40%', '60%', '75%'];
    const policePositions = ['0%', '18%', '38%', '58%', '75%'];

    for (let i = 0; i < etas.length; i++) {
      const eta = etas[i];
      if (sim.etaTimer) sim.etaTimer.textContent = eta;
      
      const hospitalEtaEl = document.getElementById('hospitalEta');
      if (hospitalEtaEl) hospitalEtaEl.textContent = eta;

      if (sim.rescueAmbulance) sim.rescueAmbulance.style.left = ambulancePositions[i];
      if (sim.rescuePolice) sim.rescuePolice.style.left = policePositions[i];

      // At ETA 03:30, show notification & hospital telemetry
      if (i === 2) {
        // PROBLEM 7: Show family smartphone notification
        if (sim.demoStatus) sim.demoStatus.textContent = 'Step 8/10 — Sending family push notification...';
        
        // Write the custom message block into phone notification
        if (sim.phoneNotification) {
          const bodyEl = sim.phoneNotification.querySelector('.notification-body');
          if (bodyEl) {
            bodyEl.innerHTML = `
              <strong>Emergency Alert</strong>
              <p>Driver involved in an accident.</p>
              <p>Live GPS shared.</p>
              <p>Ambulance dispatched.</p>
              <p>Police dispatched.</p>
              <p>Hospital informed.</p>
              <div class="notification-status">Family notified successfully.</div>
            `;
          }
          sim.phoneNotification.style.display = 'block';
        }
        addLog('Emergency push alert sent successfully.', 'success');
        await delay(2000);

        // Hospital Panel
        if (sim.demoStatus) sim.demoStatus.textContent = 'Step 9/10 — Live Hospital Panel streaming...';
        if (sim.vehicleHud) sim.vehicleHud.style.display = 'none';
        if (sim.hospitalHud) {
          sim.hospitalHud.style.display = 'block';
        }
        
        const bp = document.getElementById('bloodPressure');
        const pulse = document.getElementById('pulseRate');
        const oxygen = document.getElementById('oxygenLevel');
        if (bp) bp.textContent = '134/86 mmHg';
        if (pulse) pulse.textContent = '90 bpm';
        if (oxygen) oxygen.textContent = '96%';

        addLog('Hospital telemetry connected: Patient vitals transmitting live.', 'info');
        await delay(2000);
        if (sim.demoStatus) sim.demoStatus.textContent = 'Step 7/10 — Tracking rescue team dispatch...';
      }

      if (eta === 'Arrived') {
        addLog('Paramedics reached collision site.', 'success');
        activateVTimelineStep(7); // Rescue Team Arrives
        
        const readyEl = document.getElementById('hospitalReady');
        if (readyEl) {
          readyEl.textContent = 'Receiving Patient';
          readyEl.style.color = '#34d399';
        }
        const patientStatusEl = document.getElementById('patientStatus');
        if (patientStatusEl) {
          patientStatusEl.textContent = 'Stable';
          patientStatusEl.style.color = '#10b981';
        }
        const driverCondEl = document.getElementById('driverCondition');
        if (driverCondEl) {
          driverCondEl.textContent = 'Conscious';
          driverCondEl.style.color = '#10b981';
        }
        
        await delay(2000);
        activateVTimelineStep(8); // Driver Shifted Safely
        addLog('Driver shifted safely into ambulance. Rescue complete.', 'success');
      } else {
        await delay(1600);
      }
    }
    await delay(1200);

    // ==========================================
    // STEP 8: Report & Freeze state (32s onwards) (PROBLEM 9 & 10)
    // ==========================================
    if (sim.demoStatus) sim.demoStatus.textContent = 'Step 10/10 — Compiling Rescue Report...';
    
    // Generate AI Rescue Report
    const rAccidentTimeEl = document.getElementById('rAccidentTime');
    const rGpsAccuracyEl = document.getElementById('rGpsAccuracy');
    const rAmbulanceTimeEl = document.getElementById('rAmbulanceTime');
    const rPoliceTimeEl = document.getElementById('rPoliceTime');
    const rHospitalTimeEl = document.getElementById('rHospitalTime');
    const rRescueTimeEl = document.getElementById('rRescueTime');
    const rStatusEl = document.getElementById('rStatus');

    const now = new Date();
    if (rAccidentTimeEl) rAccidentTimeEl.textContent = now.toLocaleTimeString('en-US', { hour12: false });
    if (rGpsAccuracyEl) rGpsAccuracyEl.textContent = loc.accuracy ? `±${loc.accuracy} meters` : '±12 meters';
    if (rAmbulanceTimeEl) rAmbulanceTimeEl.textContent = '4 mins 20 secs';
    if (rPoliceTimeEl) rPoliceTimeEl.textContent = '3 mins 30 secs';
    if (rHospitalTimeEl) rHospitalTimeEl.textContent = '5 mins 00 secs';
    if (rRescueTimeEl) rRescueTimeEl.textContent = '7 mins 50 secs';
    if (rStatusEl) rStatusEl.textContent = 'Closed (Driver Protected) ✓';

    document.getElementById('report')?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    await delay(1200);

    // Display Rescue Report and hide Drowsiness Report
    if (sim.reportLoading) sim.reportLoading.classList.add('hidden');
    if (sim.reportContent) {
      sim.reportContent.hidden = true;
      sim.reportContent.style.display = 'none';
    }
    if (sim.reportContentCase2) {
      sim.reportContentCase2.hidden = false;
      sim.reportContentCase2.style.display = 'block';
    }

    // Set Report badge text to PDF layout (RESCUE COMPLETED SUCCESSFULLY / Driver Transferred Safely)
    const reportBadgeCase2 = document.getElementById('reportBadgeCase2');
    if (reportBadgeCase2) {
      const badgeText = reportBadgeCase2.querySelector('.report-badge-text');
      if (badgeText) {
        badgeText.innerHTML = `
          <strong style="color: var(--success);">RESCUE COMPLETED SUCCESSFULLY</strong>
          <span style="display: block; margin-top: 0.25rem; font-weight: bold; color: var(--success);">Driver Transferred Safely</span>
          <span style="color: var(--success);">Emergency Response Completed.</span>
        `;
      }
    }

    addLog('Post-incident Emergency Response report generated successfully.', 'success');

    // Freeze dashboard, timeline, and emergency cards for 10 seconds (PROBLEM 10)
    if (sim.startAccidentDemoBtn) {
      sim.startAccidentDemoBtn.disabled = true;
      const label = sim.startAccidentDemoBtn.querySelector('.demo-btn-label');
      if (label) label.textContent = 'Freeze State (10s)...';
    }
    if (sim.startDemoBtn) sim.startDemoBtn.disabled = true;

    for (let count = 10; count > 0; count--) {
      if (sim.demoStatus) sim.demoStatus.textContent = `Demo complete — Freezing state for ${count}s...`;
      await delay(1000);
    }

    // Enable Replay button after 10 seconds
    if (sim.startDemoBtn) sim.startDemoBtn.disabled = false;
    if (sim.startAccidentDemoBtn) {
      sim.startAccidentDemoBtn.disabled = false;
      const icon = sim.startAccidentDemoBtn.querySelector('.demo-btn-icon');
      const label = sim.startAccidentDemoBtn.querySelector('.demo-btn-label');
      if (icon) icon.textContent = '↻';
      if (label) label.textContent = 'Replay Accident Response Demo';
    }
    if (sim.demoStatus) sim.demoStatus.textContent = 'Rescue Demo complete — MISSION SUCCESSFUL ✓';

    demoRunning = false;
  }

  // ===== Live Driver Status Integration =====

  /** React to driver status changes from webcam monitoring module */
  function handleDriverStatusEvent(e) {
    if (demoRunning) return;
    const status = e.detail?.status;

    if (status === 'alert') {
      resetSimulation();
    } else if (status === 'fatigue') {
      if (sim.aiVehicleStatus) {
        sim.aiVehicleStatus.textContent = 'Fatigue Rising...';
        sim.aiVehicleStatus.className = 'hud-status-value status-warn';
      }
    } else if (status === 'drowsy') {
      if (sim.dashboard) sim.dashboard.classList.add('dashboard-drowsy');
      if (sim.driverStatus) {
        sim.driverStatus.textContent = 'Driver Drowsy';
        sim.driverStatus.className = 'status-value status-danger';
      }
      if (sim.aiVehicleStatus) {
        sim.aiVehicleStatus.textContent = 'Drowsiness Detected!';
        sim.aiVehicleStatus.className = 'hud-status-value status-danger';
      }
      reportMetrics.detectionTime = reportMetrics.detectionTime || new Date();
      reportMetrics.alarmTriggered = true;
      
      // Fast fallback stopped routine
      if (sim.sceneCar) {
        sim.sceneCar.classList.add('hazards-on', 'brake-lights-active', 'stopped-left');
      }
      if (sim.roadLanes) {
        sim.roadLanes.classList.add('stopped');
        sim.roadLanes.style.animationPlayState = 'paused';
      }
      setSpeed(0);
      activateTimelineStep(5);
      completeTimeline();
      showReport();
    }
  }

  // ===== Initialize =====

  function initSimulation() {
    cacheSimElements();
    if (!sim.vehicleScene) return;

    // Inject obstacle car if not present
    if (!document.getElementById('obstacleCar')) {
      const obstacleCar = document.createElement('div');
      obstacleCar.id = 'obstacleCar';
      obstacleCar.className = 'scene-obstacle-car';
      obstacleCar.innerHTML = `
        <div class="car-body">
          <div class="car-roof" style="background: linear-gradient(180deg, #f87171, #ef4444);"></div>
          <div class="car-hood" style="background: linear-gradient(180deg, #ef4444, #b91c1c);"></div>
          <div class="car-windshield"></div>
          <div class="car-wheel car-wheel-fl"></div>
          <div class="car-wheel car-wheel-fr"></div>
        </div>
      `;
      sim.vehicleScene.appendChild(obstacleCar);
    }

    // Inject crash flash overlay if not present
    if (!document.getElementById('crashFlashOverlay')) {
      const crashFlash = document.createElement('div');
      crashFlash.id = 'crashFlashOverlay';
      crashFlash.className = 'crash-impact-flash';
      sim.vehicleScene.appendChild(crashFlash);
    }

    // Recache to include newly injected elements
    cacheSimElements();

    initTrees();
    resetSimulation();
    initLocation();

    if (sim.startDemoBtn) {
      sim.startDemoBtn.addEventListener('click', runFullDemo);
    }

    if (sim.startAccidentDemoBtn) {
      sim.startAccidentDemoBtn.addEventListener('click', runAccidentDemo);
    }

    // Listen for driver status events from driver-monitoring.js
    document.removeEventListener('safedrive:driverStatus', handleDriverStatusEvent);
    document.addEventListener('safedrive:driverStatus', handleDriverStatusEvent);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initSimulation);
  } else {
    initSimulation();
  }
})();

