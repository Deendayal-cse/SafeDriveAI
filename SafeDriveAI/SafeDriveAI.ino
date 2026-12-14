/**
 * SafeDriveAI — Arduino hardware control
 *
 * Hardware connections:
 * - Buzzer (+) -> D8
 * - Front LED (+) -> D9
 * - Back LED (+) -> D10
 * - Relay IN -> D11
 * - All GNDs connected together
 * - 5V supplied from Arduino
 *
 * Behavior:
 * - Awake / normal: Fan ON via relay, buzzer and LEDs OFF
 * - Drowsy / alert: Fan OFF via relay, buzzer and LEDs blink ON/OFF
 */

// Pin definitions
const byte BUZZER_PIN = 8;
const byte FRONT_LED_PIN = 9;
const byte BACK_LED_PIN = 10;
const byte RELAY_PIN = 11;

const unsigned int ALERT_ON_MS = 300;
const unsigned int ALERT_OFF_MS = 300;
const unsigned int NORMAL_DELAY_MS = 100;
const bool BUZZER_ACTIVE_STATE = HIGH;
const bool LED_ACTIVE_STATE = HIGH;
const bool RELAY_ACTIVE_STATE = HIGH;

bool alarmActive = false;
bool alertOutputState = false;
unsigned long lastAlertChange = 0;
String incomingCommand = "";
bool selfTestRunning = false;
unsigned long selfTestStart = 0;
int selfTestStep = 0;

void setup() {
  Serial.begin(9600);

  pinMode(BUZZER_PIN, OUTPUT);
  pinMode(FRONT_LED_PIN, OUTPUT);
  pinMode(BACK_LED_PIN, OUTPUT);
  pinMode(RELAY_PIN, OUTPUT);
  pinMode(LED_BUILTIN, OUTPUT);

  setOutputs(false, false, false, true);
  Serial.println("SafeDriveAI ready");
  startSelfTest();
}

void loop() {
  handleSerialCommands();

  if (selfTestRunning) {
    runSelfTest();
  } else if (alarmActive) {
    runAlertPattern();
  } else {
    setOutputs(false, false, false, true);
    delay(NORMAL_DELAY_MS);
  }
}

void handleSerialCommands() {
  while (Serial.available() > 0) {
    char command = Serial.read();

    if (command == '\n' || command == '\r') {
      if (incomingCommand == "1") {
        if (!alarmActive) {
          Serial.println("Drowsiness Detected! Activating Alarm...");
        }
        alarmActive = true;
      } else if (incomingCommand == "0") {
        if (alarmActive) {
          Serial.println("Driver Awake - System Normal.");
        }
        alarmActive = false;
        alertOutputState = false;
        lastAlertChange = 0;
      } else if (incomingCommand == "T") {
        startSelfTest();
      }
      incomingCommand = "";
    } else {
      incomingCommand += command;
    }
  }
}

void startSelfTest() {
  selfTestRunning = true;
  selfTestStart = millis();
  selfTestStep = 0;
  Serial.println("Hardware self-test started");
}

void runSelfTest() {
  unsigned long now = millis();
  if (now - selfTestStart < 250) {
    return;
  }

  selfTestStart = now;
  selfTestStep++;

  if (selfTestStep == 1) {
    setOutputs(true, false, false, false);
  } else if (selfTestStep == 2) {
    setOutputs(false, true, false, false);
  } else if (selfTestStep == 3) {
    setOutputs(false, false, true, false);
  } else if (selfTestStep == 4) {
    setOutputs(true, true, true, false);
  } else {
    setOutputs(false, false, false, true);
    selfTestRunning = false;
    selfTestStep = 0;
    Serial.println("Hardware self-test completed");
  }
}

void runAlertPattern() {
  unsigned long now = millis();
  if (now - lastAlertChange < (alertOutputState ? ALERT_OFF_MS : ALERT_ON_MS)) {
    return;
  }

  lastAlertChange = now;

  if (!alertOutputState) {
    setOutputs(true, true, true, false);
    alertOutputState = true;
  } else {
    setOutputs(false, false, false, false);
    alertOutputState = false;
  }
}

void setOutputs(bool buzzerOn, bool frontLedOn, bool backLedOn, bool relayOn) {
  digitalWrite(BUZZER_PIN, buzzerOn ? BUZZER_ACTIVE_STATE : (BUZZER_ACTIVE_STATE == HIGH ? LOW : HIGH));
  digitalWrite(FRONT_LED_PIN, frontLedOn ? LED_ACTIVE_STATE : (LED_ACTIVE_STATE == HIGH ? LOW : HIGH));
  digitalWrite(BACK_LED_PIN, backLedOn ? LED_ACTIVE_STATE : (LED_ACTIVE_STATE == HIGH ? LOW : HIGH));
  digitalWrite(RELAY_PIN, relayOn ? RELAY_ACTIVE_STATE : (RELAY_ACTIVE_STATE == HIGH ? LOW : HIGH));
  digitalWrite(LED_BUILTIN, (buzzerOn || frontLedOn || backLedOn || relayOn) ? HIGH : LOW);
}
