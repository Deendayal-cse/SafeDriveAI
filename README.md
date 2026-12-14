![SafeDriveAI Banner](SafeDriveAI/assets/safedriveai-banner.png)
🌐 **Live Demo:** https://safedriveaii.vercel.app

🚀 **AI-Powered Driver Drowsiness Detection & Safety Monitoring System**

# 🚗 SafeDriveAI
### AI-Based Driver Drowsiness Detection & Safety Alert System

<p align="center">
  **Stay Awake. Stay Alert. Stay Safe.**
</p>

SafeDriveAI is an AI-powered driver monitoring prototype designed to detect signs of driver drowsiness using real-time webcam monitoring and facial landmark detection.

The project combines Artificial Intelligence, JavaScript, MediaPipe Face Mesh and optional Arduino hardware integration to demonstrate a driver safety alert system.

---

## ✨ Features

- 👁️ **Real-Time Eye Monitoring** – Monitors eye movements using webcam input.
- 🧠 **AI Face Detection** – Uses MediaPipe Face Mesh for facial landmark detection.
- 🚨 **Drowsiness Detection** – Detects sustained eye closure.
- 🔊 **Audio Alerts** – Provides warning alerts when drowsiness is detected.
- 🔌 **Arduino Integration** – Supports external hardware alerts.
- 💻 **Interactive Dashboard** – Displays driver monitoring information.
- 🛡️ **Safety Simulation** – Demonstrates safety-related scenarios.

---
## 📸 Project Screenshots

### 🏠 Home Page

![SafeDriveAI Home Page](./SafeDriveAI/assets/homepage.png)

### 🎥 Live Driver Monitoring

![Live Driver Monitoring](./SafeDriveAI/assets/live-monitor.png)

---

## 🛠️ Technologies Used

| Technology | Purpose |
|---|---|
| HTML5 | Structure |
| CSS3 | User Interface |
| JavaScript | Application Logic |
| MediaPipe Face Mesh | Facial Landmark Detection |
| Web Camera API | Webcam Access |
| Web Serial API | Arduino Communication |
| Arduino C++ | Hardware Integration |

---

## 📂 Project Structure

```text
SafeDriveAI/
│
├── assets/
│   ├── logo.svg
│   ├── favicon.svg
│   └── icon-*.svg
│
├── index.html
├── style.css
├── script.js
├── driver-monitoring.css
├── driver-monitoring.js
├── arduino-serial.js
└── SafeDriveAI.ino
```

---

## ⚙️ Installation & Setup

### Step 1: Clone Repository

```bash
git clone https://github.com/Deendayal-cse/SafeDriveAI.git
```

### Step 2: Open Project Folder

```bash
cd SafeDriveAI/SafeDriveAI
```

### Step 3: Open in VS Code

Open the project folder in Visual Studio Code.

### Step 4: Run with Live Server

1. Install the Live Server extension.
2. Open `index.html`.
3. Right-click and select **Open with Live Server**.
4. Allow webcam permission when prompted.

**Requirements:**
- Google Chrome or Microsoft Edge.
- Working webcam.
- Internet connection for MediaPipe CDN resources.

---

## 🔌 Arduino Hardware Integration

The project also includes an Arduino-based hardware alert system.

### Components

- Arduino Uno
- Buzzer
- LEDs
- Relay Module
- Jumper Wires
- USB Cable

### Hardware Configuration

The Arduino program is available in:

`SafeDriveAI.ino`

The browser communicates with compatible Arduino hardware through the Web Serial API.

**Note:** Use an appropriate low-voltage demonstration circuit. Do not connect mains-powered equipment directly.

---

## 🧠 How It Works

1. Webcam captures the driver's face.
2. MediaPipe Face Mesh identifies facial landmarks.
3. JavaScript processes eye-related landmarks.
4. Eye Aspect Ratio (EAR) is used to monitor eye closure.
5. Sustained eye closure triggers a drowsiness warning.
6. Optional Arduino hardware can provide additional alerts.

---

## 🚀 Future Improvements

- Improved driver behavior monitoring.
- Better detection in different lighting conditions.
- GPS-based location integration.
- Mobile application support.
- Advanced AI-based safety monitoring.
- More hardware integration.

---

## ⚠️ Disclaimer

SafeDriveAI is an educational and experimental prototype. It is not a certified automotive safety system and should not replace responsible driving or professional vehicle safety equipment.

---

## 👨‍💻 Developer

**Deendayal-cse**

GitHub Profile:  
https://github.com/Deendayal-cse

Project Repository:  
https://github.com/Deendayal-cse/SafeDriveAI

---

<p align="center">
  **SafeDriveAI – Making Roads Safer Through Technology. 🚗**
</p>

