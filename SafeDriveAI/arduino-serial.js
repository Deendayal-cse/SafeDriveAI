/**
 * SafeDriveAI — Arduino Serial Communication Service
 * Integrates physical buzzer via USB Serial (Web Serial API).
 * Synchronized with laptop audio alarms (drowsiness & collision).
 */

(function () {
  'use strict';

  // ===== Configuration =====
  const CONFIG = {
    DEFAULT_PORT: 'COM3', // Reference name for configuration
    BAUD_RATE: 9600,
    RECONNECT_DELAY_MS: 3000
  };

  // ===== State =====
  let port = null;
  let writer = null;
  let activeAlarms = new Set();
  let isAlarmActive = false;
  let isConnecting = false;
  let connectionStatusEl = null;

  // Expose configuration globally if needed
  window.ArduinoSerialConfig = {
    portName: CONFIG.DEFAULT_PORT,
    baudRate: CONFIG.BAUD_RATE,
    isConnected: () => !!port && !!writer,
    connect: async () => requestConnection()
  };

  function updateConnectionStatus(message) {
    if (connectionStatusEl) {
      connectionStatusEl.textContent = message;
    }
    console.log(`Arduino Serial Service: ${message}`);
  }

  /**
   * Attempt to automatically connect to already authorized ports.
   */
  async function autoConnect() {
    if (typeof navigator === 'undefined' || !navigator.serial) {
      console.warn('Arduino Serial Service: Web Serial API is not supported in this browser. Serial connection disabled.');
      return;
    }

    try {
      const ports = await navigator.serial.getPorts();
      if (ports.length > 0) {
        updateConnectionStatus(`Found ${ports.length} authorized port(s). Connecting...`);
        await connectPort(ports[0]);
      } else {
        updateConnectionStatus('Waiting for Arduino connection');
      }
    } catch (err) {
      console.warn('Arduino Serial Service: Auto-connection failed:', err);
    }
  }

  /**
   * Connect to a specific SerialPort object.
   * @param {SerialPort} selectedPort 
   */
  async function connectPort(selectedPort) {
    if (isConnecting) return;
    isConnecting = true;

    try {
      port = selectedPort;
      
      // Close port if already open (unlikely but safe)
      try {
        if (port.readable || port.writable) {
          await port.close();
        }
      } catch (_) {}

      await port.open({ baudRate: window.ArduinoSerialConfig.baudRate });
      writer = port.writable.getWriter();
      updateConnectionStatus('Arduino connected');
      
      // Send 0 initially to ensure buzzer is off
      await sendSignal('0');
    } catch (err) {
      console.warn('Arduino Serial Service: Failed to open serial port:', err);
      updateConnectionStatus('Arduino connection failed');
      cleanupConnection();
    } finally {
      isConnecting = false;
    }
  }

  /**
   * Request serial port pairing in response to a user gesture.
   */
  async function requestConnection() {
    if (typeof navigator === 'undefined' || !navigator.serial) return;
    if (port && writer) return; // Already connected
    if (isConnecting) return;

    updateConnectionStatus('Requesting Arduino access...');
    try {
      const selectedPort = await navigator.serial.requestPort();
      await connectPort(selectedPort);
    } catch (err) {
      console.warn('Arduino Serial Service: Port selection cancelled or failed:', err);
      updateConnectionStatus('Arduino connection cancelled');
      cleanupConnection();
    }
  }

  async function triggerHardwareTest() {
    if (!navigator.serial) {
      updateConnectionStatus('Web Serial is not available');
      return;
    }

    if (!port || !writer) {
      await requestConnection();
    }

    if (writer) {
      await sendSignal('T');
      updateConnectionStatus('Hardware test command sent');
    }
  }

  /**
   * Clean up state variables on disconnection or error.
   */
  function cleanupConnection() {
    try {
      if (writer) {
        writer.releaseLock();
      }
    } catch (_) {}
    try {
      if (port) {
        port.close();
      }
    } catch (_) {}

    writer = null;
    port = null;
    isConnecting = false;
    if (!connectionStatusEl || connectionStatusEl.textContent === 'Arduino connected') {
      updateConnectionStatus('Arduino disconnected');
    }
  }

  /**
   * Send control signal (1 or 0) to Arduino.
   * @param {string} value 
   */
  async function sendSignal(value) {
    if (!writer) {
      // Quietly ignore since Arduino might not be connected yet (no crash)
      return;
    }

    try {
      const encoder = new TextEncoder();
      const data = encoder.encode(`${value}\n`);
      await writer.write(data);
      console.log(`Arduino Serial Service: Sent "${value}" to Arduino.`);
    } catch (err) {
      console.warn('Arduino Serial Service: Error writing to serial port:', err);
      cleanupConnection();
    }
  }

  /**
   * Notify Arduino when alarm starts.
   */
  function handleAlarmStart() {
    if (!isAlarmActive) {
      isAlarmActive = true;
      sendSignal('1');
    }
  }

  /**
   * Notify Arduino when alarm stops.
   */
  function handleAlarmStop() {
    if (isAlarmActive) {
      isAlarmActive = false;
      sendSignal('0');
    }
  }

  /**
   * Intercept Web Audio API node creation to synchronize with beeping sounds.
   */
  function setupAudioInterceptors() {
    try {
      if (typeof OscillatorNode === 'undefined') return;

      const originalStart = OscillatorNode.prototype.start;
      OscillatorNode.prototype.start = function (when) {
        const freq = this.frequency.value;
        // Intercept 880Hz (drowsiness alarm) and 1200Hz (collision warning)
        if (freq === 880 || freq === 1200) {
          activeAlarms.add(this);
          handleAlarmStart();

          // Listen to ended event for automatic cleanup
          this.addEventListener('ended', () => {
            activeAlarms.delete(this);
            if (activeAlarms.size === 0) {
              handleAlarmStop();
            }
          });
        }
        return originalStart.call(this, when);
      };

      const originalStop = OscillatorNode.prototype.stop;
      OscillatorNode.prototype.stop = function (when) {
        if (activeAlarms.has(this)) {
          activeAlarms.delete(this);
          if (activeAlarms.size === 0) {
            handleAlarmStop();
          }
        }
        return originalStop.call(this, when);
      };
    } catch (err) {
      console.warn('Arduino Serial Service: Failed to setup audio interceptors:', err);
    }
  }

  /**
   * Listen to the custom event triggered by driver-monitoring.js.
   */
  function setupCustomEventListeners() {
    document.addEventListener('safedrive:driverStatus', (e) => {
      const status = e.detail?.status;
      if (status === 'drowsy' || status === 'fatigue') {
        handleAlarmStart();
      } else if (status === 'alert') {
        handleAlarmStop();
      }
    });
  }

  /**
   * Wire up click listeners to catch user gestures for initial pairing.
   */
  function setupGestureListeners() {
    const triggerIds = [
      'startCameraBtn',
      'startFullDemoBtn',
      'startAccidentDemoBtn',
      'dismissAlarmBtn',
      'connectArduinoBtn',
      'testHardwareBtn'
    ];

    document.addEventListener('click', (e) => {
      if (!e.target) return;
      const clickedId = e.target.id;
      const isControlClick = triggerIds.includes(clickedId) || 
                            e.target.closest('#startCameraBtn, #startFullDemoBtn, #startAccidentDemoBtn, #dismissAlarmBtn, #connectArduinoBtn, #testHardwareBtn');
      
      if (isControlClick) {
        if (clickedId === 'testHardwareBtn' || e.target.closest('#testHardwareBtn')) {
          triggerHardwareTest();
        } else {
          requestConnection();
        }
      }
    }, { passive: true });
  }

  /**
   * Initialize the service.
   */
  function init() {
    connectionStatusEl = document.getElementById('arduinoConnectionStatus');
    setupAudioInterceptors();
    setupCustomEventListeners();
    setupGestureListeners();

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', autoConnect);
    } else {
      autoConnect();
    }
  }

  init();

})();
