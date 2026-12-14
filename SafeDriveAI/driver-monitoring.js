/**
 * SafeDriveAI — Driver Monitoring Module
 * MediaPipe Face Mesh drowsiness detection prototype (browser-only demo).
 */

(function () {
  'use strict';

  // ===== Configuration =====
  const CONFIG = {
    EAR_THRESHOLD: 0.22,           // Eye Aspect Ratio — below = eyes closed
    DROWSY_DURATION_MS: 3000,      // Eyes closed for ~3 seconds triggers alarm
    BLINK_MAX_MS: 400,             // Shorter closure counts as blink
    FATIGUE_INCREASE_RATE: 8,      // Per second while eyes closed
    FATIGUE_DECREASE_RATE: 3,      // Per second while alert
    ATTENTION_DECREASE_RATE: 12,   // Per second while eyes closed
    ATTENTION_RECOVER_RATE: 8,     // Per second while eyes open
    FACE_MESH_CDN: 'https://cdn.jsdelivr.net/npm/@mediapipe/face_mesh/'
  };

  // MediaPipe Face Mesh landmark indices for EAR calculation
  const LEFT_EYE = [362, 385, 387, 263, 373, 380];
  const RIGHT_EYE = [33, 160, 158, 133, 153, 144];
  const NOSE_TIP = 1;
  const FOREHEAD = 10;
  const CHIN = 152;

  // ===== State =====
  let faceMesh = null;
  let cameraStream = null;
  let animationFrameId = null;
  let isMonitoring = false;
  let isDrowsy = false;
  let alarmActive = false;
  let eyesClosedStart = null;
  let lastEyesClosed = false;
  let lastFaceDetected = false;
  let lastBlinkLogTime = 0;
  let fatigueLevel = 0;
  let attentionScore = 100;
  let lastFrameTime = performance.now();

  // DOM references
  const dom = {};

  /**
   * Cache dashboard DOM elements.
   */
  function cacheDom() {
    dom.dashboard = document.getElementById('dashboard');
    dom.startCameraBtn = document.getElementById('startCameraBtn');
    dom.video = document.getElementById('webcamVideo');
    dom.canvas = document.getElementById('faceOverlay');
    dom.cameraWrapper = document.getElementById('cameraWrapper');
    dom.cameraPlaceholder = document.getElementById('cameraPlaceholder');
    dom.cameraDot = document.getElementById('cameraDot');
    dom.faceDetectionLabel = document.getElementById('faceDetectionLabel');
    dom.faceConfidence = document.getElementById('faceConfidence');
    dom.cameraStatus = document.getElementById('cameraStatus');
    dom.faceStatus = document.getElementById('faceStatus');
    dom.driverStatus = document.getElementById('driverStatus');
    dom.eyeStatus = document.getElementById('eyeStatus');
    dom.fatigueRing = document.getElementById('fatigueRing');
    dom.fatigueValue = document.getElementById('fatigueValue');
    dom.fatigueLevelLabel = document.getElementById('fatigueLevelLabel');
    dom.attentionValue = document.getElementById('attentionValue');
    dom.attentionBar = document.getElementById('attentionBar');
    dom.aiLog = document.getElementById('aiLog');
    dom.drowsyOverlay = document.getElementById('drowsyOverlay');
    dom.dismissAlarmBtn = document.getElementById('dismissAlarmBtn');
    dom.hardwareStatusBadge = document.getElementById('hardwareStatusBadge');
    dom.hardwareFanState = document.getElementById('hardwareFanState');
    dom.hardwareBuzzerState = document.getElementById('hardwareBuzzerState');
    dom.hardwareFrontLedState = document.getElementById('hardwareFrontLedState');
    dom.hardwareBackLedState = document.getElementById('hardwareBackLedState');
    dom.hardwareHint = document.getElementById('hardwareHint');
  }

  // ===== AI Log =====

  /**
   * Append a timestamped entry to the live AI log panel.
   * @param {string} message - Log message
   * @param {string} type - CSS modifier: '', 'success', 'warn', 'danger'
   */
  function addLog(message, type = '') {
    if (!dom.aiLog) return;

    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { hour12: false });
    const entry = document.createElement('div');
    entry.className = `ai-log-entry${type ? ' ' + type : ''}`;
    entry.innerHTML = `<time>[${timeStr}]</time> ${message}`;
    dom.aiLog.appendChild(entry);
    dom.aiLog.scrollTop = dom.aiLog.scrollHeight;
  }

  // ===== Geometry Helpers =====

  /** Euclidean distance between two normalized landmarks. */
  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  /**
   * Compute Eye Aspect Ratio (EAR) for blink / closure detection.
   * @param {Array} landmarks - Face mesh landmarks
   * @param {number[]} indices - Six eye landmark indices
   */
  function computeEAR(landmarks, indices) {
    const p = indices.map(i => landmarks[i]);
    const vertical1 = dist(p[1], p[5]);
    const vertical2 = dist(p[2], p[4]);
    const horizontal = dist(p[0], p[3]);
    if (horizontal === 0) return 0;
    return (vertical1 + vertical2) / (2 * horizontal);
  }

  /**
   * Estimate head pitch — returns true when driver appears to look down.
   */
  function isHeadLookingDown(landmarks) {
    const forehead = landmarks[FOREHEAD];
    const chin = landmarks[CHIN];
    const nose = landmarks[NOSE_TIP];
    const faceHeight = chin.y - forehead.y;
    if (faceHeight <= 0) return false;
    const noseRatio = (nose.y - forehead.y) / faceHeight;
    return noseRatio > 0.58;
  }

  /** Bounding box from all landmarks (normalized 0–1). */
  function getFaceBounds(landmarks) {
    let minX = 1, minY = 1, maxX = 0, maxY = 0;
    landmarks.forEach(lm => {
      minX = Math.min(minX, lm.x);
      minY = Math.min(minY, lm.y);
      maxX = Math.max(maxX, lm.x);
      maxY = Math.max(maxY, lm.y);
    });
    return { minX, minY, maxX, maxY };
  }

  /** Simulated detection confidence from landmark spread stability. */
  function estimateConfidence(landmarks) {
    const bounds = getFaceBounds(landmarks);
    const area = (bounds.maxX - bounds.minX) * (bounds.maxY - bounds.minY);
    if (area < 0.01) return 72;
    return Math.min(99, Math.round(82 + area * 40));
  }

  // ===== UI Updates =====

  /** Update circular fatigue meter (0–100) with color zones. */
  function updateFatigueMeter() {
    const value = Math.round(Math.min(100, Math.max(0, fatigueLevel)));
    dom.fatigueValue.textContent = value;

    const circumference = 326.73;
    const offset = circumference * (1 - value / 100);
    dom.fatigueRing.style.strokeDashoffset = offset;

    dom.fatigueRing.classList.remove('level-yellow', 'level-red');
    dom.fatigueLevelLabel.classList.remove('level-yellow', 'level-red');

    if (value <= 40) {
      dom.fatigueLevelLabel.textContent = 'Low';
    } else if (value <= 70) {
      dom.fatigueRing.classList.add('level-yellow');
      dom.fatigueLevelLabel.classList.add('level-yellow');
      dom.fatigueLevelLabel.textContent = 'Moderate';
    } else {
      dom.fatigueRing.classList.add('level-red');
      dom.fatigueLevelLabel.classList.add('level-red');
      dom.fatigueLevelLabel.textContent = 'High';
    }
  }

  /** Update attention score display and progress bar. */
  function updateAttentionScore() {
    const value = Math.round(Math.min(100, Math.max(0, attentionScore)));
    dom.attentionValue.textContent = value;
    dom.attentionBar.style.width = `${value}%`;
    dom.attentionBar.classList.toggle('low', value < 50);
  }

  /** Set camera status card text and styling. */
  function setCameraStatus(text, level) {
    dom.cameraStatus.textContent = text;
    dom.cameraStatus.classList.remove('status-ok', 'status-warn', 'status-danger');
    if (level) dom.cameraStatus.classList.add(level);
  }

  /** Set face status card text and styling. */
  function setFaceStatus(text, level) {
    dom.faceStatus.textContent = text;
    dom.faceStatus.classList.remove('status-ok', 'status-warn', 'status-danger');
    if (level) dom.faceStatus.classList.add(level);
  }

  function setHardwareChip(element, value, enabled) {
    if (!element) return;

    element.classList.remove('active', 'inactive');
    element.classList.add(enabled ? 'active' : 'inactive');
    const valueNode = element.querySelector('strong');
    if (valueNode) valueNode.textContent = value;
  }

  function updateHardwarePanel() {
    if (!dom.hardwareStatusBadge) return;

    const isAlertState = isDrowsy;
    dom.hardwareStatusBadge.textContent = isAlertState ? 'Drowsiness Alert' : 'Normal Operation';
    dom.hardwareStatusBadge.classList.remove('normal', 'drowsy');
    dom.hardwareStatusBadge.classList.add(isAlertState ? 'drowsy' : 'normal');

    setHardwareChip(dom.hardwareFanState, isAlertState ? 'Stopped' : 'Active', !isAlertState);
    setHardwareChip(dom.hardwareBuzzerState, isAlertState ? 'Active' : 'Off', isAlertState);
    setHardwareChip(dom.hardwareFrontLedState, isAlertState ? 'Blinking' : 'Off', isAlertState);
    setHardwareChip(dom.hardwareBackLedState, isAlertState ? 'Blinking' : 'Off', isAlertState);

    if (dom.hardwareHint) {
      dom.hardwareHint.textContent = isAlertState
        ? 'Drowsiness triggers the buzzer, LEDs, and stops the fan.'
        : 'Awake state keeps the fan running and alarms off.';
    }
  }

  /** Set driver status text and styling. */
  function setDriverStatus(text, level) {
    dom.driverStatus.textContent = text;
    dom.driverStatus.classList.remove('status-ok', 'status-warn', 'status-danger');
    if (level) dom.driverStatus.classList.add(level);

    // Notify vehicle simulation module
    let status = 'alert';
    if (text === 'Driver Drowsy') status = 'drowsy';
    else if (text === 'Fatigue Rising') status = 'fatigue';
    else if (text === 'Alert') status = 'alert';
    document.dispatchEvent(new CustomEvent('safedrive:driverStatus', { detail: { status, text } }));
    updateHardwarePanel();
  }

  /** Toggle dashboard drowsy visual theme (blue → red). */
  function setDashboardDrowsy(active) {
    dom.dashboard.classList.toggle('dashboard-drowsy', active);
    dom.cameraDot.classList.toggle('red', active);
    dom.cameraDot.classList.toggle('green', !active);
  }

  // ===== Face Overlay Drawing =====

  /**
   * Draw glowing rectangle around detected face on canvas overlay.
   */
  function drawFaceBox(landmarks, width, height, eyesClosed) {
    const ctx = dom.canvas.getContext('2d');
    dom.canvas.width = width;
    dom.canvas.height = height;
    ctx.clearRect(0, 0, width, height);

    const bounds = getFaceBounds(landmarks);
    const pad = 0.04;
    const x = (bounds.minX - pad) * width;
    const y = (bounds.minY - pad) * height;
    const w = (bounds.maxX - bounds.minX + pad * 2) * width;
    const h = (bounds.maxY - bounds.minY + pad * 2) * height;

    const color = eyesClosed || isDrowsy ? '#ef4444' : '#3b82f6';
    const glowColor = eyesClosed || isDrowsy ? 'rgba(239, 68, 68, 0.6)' : 'rgba(59, 130, 246, 0.6)';

    ctx.shadowColor = glowColor;
    ctx.shadowBlur = 20;
    ctx.strokeStyle = color;
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, w, h);

    // Corner accents for modern look
    ctx.shadowBlur = 0;
    const cornerLen = Math.min(w, h) * 0.12;
    ctx.lineWidth = 4;
    ctx.beginPath();
    [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]].forEach(([cx, cy, dx, dy]) => {
      ctx.moveTo(cx, cy + dy * cornerLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * cornerLen, cy);
    });
    ctx.stroke();
  }

  function clearFaceOverlay() {
    const ctx = dom.canvas.getContext('2d');
    ctx.clearRect(0, 0, dom.canvas.width, dom.canvas.height);
  }

  // ===== Alarm System =====

  /** Notify the hardware controller only; do not play browser audio. */
  function startAlarmSound() {
    if (alarmActive) return;
    alarmActive = true;
    document.dispatchEvent(new CustomEvent('safedrive:driverStatus', {
      detail: { status: 'drowsy', text: 'Driver Drowsy' }
    }));
  }

  /** Stop the hardware alert state and clear any browser-side audio. */
  function stopAlarmSound() {
    alarmActive = false;
    window.speechSynthesis.cancel();
    document.dispatchEvent(new CustomEvent('safedrive:driverStatus', {
      detail: { status: 'alert', text: 'Alert' }
    }));
  }

  /** Show popup and speak warning via Speech Synthesis API. */
  function triggerDrowsinessAlert() {
    if (isDrowsy) return;
    isDrowsy = true;

    setDriverStatus('Driver Drowsy', 'status-danger');
    setDashboardDrowsy(true);

    addLog('Driver Drowsy', 'danger');
    addLog('Alarm Activated', 'danger');

    dom.drowsyOverlay.classList.add('active');
    dom.drowsyOverlay.setAttribute('aria-hidden', 'false');

    startAlarmSound();
  }

  /** Reset drowsy state when user dismisses alarm. */
  function dismissAlarm() {
    isDrowsy = false;
    eyesClosedStart = null;
    stopAlarmSound();

    dom.drowsyOverlay.classList.remove('active');
    dom.drowsyOverlay.setAttribute('aria-hidden', 'true');

    setDashboardDrowsy(false);
    setDriverStatus('Alert', 'status-ok');

    addLog('Alarm Dismissed — Driver Awake', 'success');
  }

  // ===== MediaPipe Processing =====

  /**
   * Process each Face Mesh result frame — update metrics and detect drowsiness.
   */
  function onFaceMeshResults(results) {
    if (!isMonitoring) return;

    const now = performance.now();
    const deltaSec = Math.min((now - lastFrameTime) / 1000, 0.1);
    lastFrameTime = now;

    const videoWidth = dom.video.videoWidth || 640;
    const videoHeight = dom.video.videoHeight || 480;

    if (!results.multiFaceLandmarks || results.multiFaceLandmarks.length === 0) {
      handleNoFace();
      clearFaceOverlay();
      return;
    }

    const landmarks = results.multiFaceLandmarks[0];
    const leftEAR = computeEAR(landmarks, LEFT_EYE);
    const rightEAR = computeEAR(landmarks, RIGHT_EYE);
    const avgEAR = (leftEAR + rightEAR) / 2;
    const eyesClosed = avgEAR < CONFIG.EAR_THRESHOLD;
    const headDown = isHeadLookingDown(landmarks);
    const confidence = estimateConfidence(landmarks);

    // Face detection UI
    if (!lastFaceDetected) {
      addLog('Face Detected', 'success');
      lastFaceDetected = true;
    }

    dom.faceDetectionLabel.textContent = 'Face Detected';
    dom.faceDetectionLabel.classList.remove('missing');
    dom.faceDetectionLabel.classList.add('detected');
    dom.faceConfidence.textContent = `Confidence ${confidence}%`;

    if (headDown) {
      setFaceStatus('Looking Down', 'status-warn');
    } else {
      setFaceStatus('Present', 'status-ok');
    }

    drawFaceBox(landmarks, videoWidth, videoHeight, eyesClosed);

    // Eye status
    if (eyesClosed) {
      dom.eyeStatus.textContent = 'Closed';
      dom.eyeStatus.classList.add('status-warn');
      dom.eyeStatus.classList.remove('status-ok');
    } else {
      dom.eyeStatus.textContent = 'Open';
      dom.eyeStatus.classList.add('status-ok');
      dom.eyeStatus.classList.remove('status-warn');
    }

    // Eye open / closed transitions
    if (eyesClosed && !lastEyesClosed) {
      if (!eyesClosedStart) eyesClosedStart = now;
      addLog('Eyes Closed', 'warn');
    }

    if (!eyesClosed && lastEyesClosed) {
      addLog('Eyes Open', 'success');
      if (eyesClosedStart) {
        const closedDuration = now - eyesClosedStart;
        if (closedDuration < CONFIG.BLINK_MAX_MS && now - lastBlinkLogTime > 500) {
          lastBlinkLogTime = now;
        }
      }
      if (!isDrowsy) eyesClosedStart = null;
    }

    // Fatigue & attention dynamics
    if (eyesClosed && !isDrowsy) {
      fatigueLevel += CONFIG.FATIGUE_INCREASE_RATE * deltaSec;
      attentionScore -= CONFIG.ATTENTION_DECREASE_RATE * deltaSec;
    } else if (!isDrowsy) {
      fatigueLevel = Math.max(0, fatigueLevel - CONFIG.FATIGUE_DECREASE_RATE * deltaSec);
      attentionScore += CONFIG.ATTENTION_RECOVER_RATE * deltaSec;
    } else {
      fatigueLevel = Math.min(100, fatigueLevel + CONFIG.FATIGUE_INCREASE_RATE * 0.5 * deltaSec);
      attentionScore -= CONFIG.ATTENTION_DECREASE_RATE * 0.5 * deltaSec;
    }

    updateFatigueMeter();
    updateAttentionScore();

    // Drowsiness: sustained eye closure ~3 seconds
    if (eyesClosed && !isDrowsy) {
      if (eyesClosedStart && now - eyesClosedStart >= CONFIG.DROWSY_DURATION_MS) {
        triggerDrowsinessAlert();
      } else if (eyesClosedStart && now - eyesClosedStart > 1500) {
        setDriverStatus('Fatigue Rising', 'status-warn');
        dom.cameraDot.classList.add('yellow');
      }
    } else if (!isDrowsy) {
      setDriverStatus('Alert', 'status-ok');
      dom.cameraDot.classList.remove('yellow');
    }

    lastEyesClosed = eyesClosed;
  }

  /** Handle frames where no face is visible. */
  function handleNoFace() {
    if (lastFaceDetected) {
      addLog('Face Missing', 'warn');
      lastFaceDetected = false;
    }

    dom.faceDetectionLabel.textContent = 'Face Missing';
    dom.faceDetectionLabel.classList.remove('detected');
    dom.faceDetectionLabel.classList.add('missing');
    dom.faceConfidence.textContent = 'Confidence 0%';
    setFaceStatus('Missing', 'status-warn');
    dom.eyeStatus.textContent = '—';
    dom.eyeStatus.classList.remove('status-ok', 'status-warn');

    if (!isDrowsy) {
      setDriverStatus('No Face', 'status-warn');
    }
  }

  // ===== Camera & Face Mesh Init =====

  /** Initialize MediaPipe Face Mesh model from CDN. */
  function initFaceMesh() {
    return new Promise((resolve, reject) => {
      if (typeof FaceMesh === 'undefined') {
        reject(new Error('MediaPipe Face Mesh not loaded'));
        return;
      }

      faceMesh = new FaceMesh({
        locateFile: (file) => `${CONFIG.FACE_MESH_CDN}${file}`
      });

      faceMesh.setOptions({
        maxNumFaces: 1,
        refineLandmarks: true,
        minDetectionConfidence: 0.5,
        minTrackingConfidence: 0.5
      });

      faceMesh.onResults(onFaceMeshResults);
      resolve();
    });
  }

  /** Request webcam permission and start frame processing loop. */
  async function startCamera() {
    if (isMonitoring) return;

    dom.startCameraBtn.disabled = true;
    dom.startCameraBtn.textContent = 'Starting...';
    setCameraStatus('Connecting...', 'status-warn');

    try {
      await initFaceMesh();

      cameraStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false
      });

      dom.video.srcObject = cameraStream;
      await dom.video.play();

      dom.cameraWrapper.classList.add('active');
      isMonitoring = true;
      lastFrameTime = performance.now();

      dom.startCameraBtn.textContent = 'Camera Active';
      setCameraStatus('Connected', 'status-ok');
      dom.cameraDot.classList.add('green');

      addLog('Camera Connected', 'success');
      addLog('MediaPipe Face Mesh Loaded', 'success');

      processFrameLoop();
    } catch (err) {
      console.error('Camera error:', err);
      setCameraStatus('Error', 'status-danger');
      dom.startCameraBtn.disabled = false;
      dom.startCameraBtn.textContent = 'Enable Camera';
      addLog(`Camera Error: ${err.message || 'Permission denied'}`, 'danger');
    }
  }

  /** Continuously send video frames to Face Mesh. */
  async function processFrameLoop() {
    if (!isMonitoring || !faceMesh) return;

    if (dom.video.readyState >= 2) {
      await faceMesh.send({ image: dom.video });
    }

    animationFrameId = requestAnimationFrame(processFrameLoop);
  }

  /** Wire up button events. */
  function bindEvents() {
    if (dom.startCameraBtn) {
      dom.startCameraBtn.addEventListener('click', startCamera);
    }
    if (dom.dismissAlarmBtn) {
      dom.dismissAlarmBtn.addEventListener('click', dismissAlarm);
    }
  }

  /** Bootstrap driver monitoring when DOM is ready. */
  function init() {
    cacheDom();
    if (!dom.video || !dom.dashboard) return;

    bindEvents();
    updateFatigueMeter();
    updateAttentionScore();
    setCameraStatus('Offline', '');
    setFaceStatus('Not Detected', '');
    updateHardwarePanel();
    addLog('System Initialized — Awaiting Camera', '');
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
