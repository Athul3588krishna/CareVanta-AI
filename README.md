# CareVanta AI
### An Intelligent Elderly Care and Abnormal Activity Monitoring System Using Computer Vision and Explainable AI

![Project Status](https://img.shields.io/badge/Status-In%20Development-orange)
![AI](https://img.shields.io/badge/AI-Computer%20Vision-blue)
![Stack](https://img.shields.io/badge/Stack-MERN-green)

## 📌 Overview

**CareVanta AI** is an intelligent elderly care and abnormal activity monitoring platform designed to improve the safety and well-being of elderly individuals and people requiring continuous care.

The system uses Artificial Intelligence and Computer Vision to monitor human movements, identify potential fall incidents, and detect abnormal activities. When a possible emergency is detected, the system generates real-time alerts and notifies assigned caretakers and registered emergency contacts.

CareVanta AI provides both a **Web Application and a Mobile Application**, connecting users, caretakers, and administrators through a unified care management platform.

## 🎯 Objectives

- Detect potential fall incidents using computer vision.
- Identify abnormal movements and prolonged inactivity.
- Generate real-time emergency notifications.
- Improve communication between users and caretakers.
- Provide secure medical information management.
- Maintain daily and weekly activity summaries.
- Improve transparency using Explainable AI (XAI).

## ✨ Key Features

### 1. AI-Based Fall Detection
- Camera-based human activity monitoring.
- Human pose estimation and movement analysis.
- Identification of potential fall incidents.
- Recognition of normal and abnormal activities.

### 2. Emergency Alert System
- Real-time fall detection notifications.
- Emergency response countdown.
- Alert cancellation option.
- Notifications to assigned caretakers and emergency contacts.

### 3. Web Application
- Admin dashboard.
- User and caretaker management.
- Caretaker service requests and assignments.
- Monitoring dashboard.
- Medical record management.
- Activity history and reports.
- Communication between users and caretakers.

### 4. Mobile Application
- User and caretaker login.
- Real-time emergency notifications.
- Monitoring status.
- Medical information access.
- Caretaker communication.
- Activity summaries.

### 5. Explainable AI (XAI)
- Provides understandable reasons behind detected alerts.
- Highlights movement patterns associated with potential falls.
- Improves transparency in AI-based decisions.

### 6. Activity Monitoring and Reports
- Daily activity summaries.
- Weekly activity reports.
- Abnormal activity history.
- Monitoring event records.

## 🏗️ System Architecture

```text
       Camera / CCTV
             |
             v
      Python AI Service
   (OpenCV + Pose Estimation)
             |
             v
       AI Detection
    (Fall / Abnormal Activity)
             |
             v
       Node.js Backend
        (Express.js)
             |
       +-----+------+
       |            |
       v            v
    MongoDB      Socket.IO
       |            |
       +------+-----+
              |
       +------+------+
       |             |
       v             v
    Web App      Mobile App
    (React)      (Flutter)
       |             |
       v             v
     Admin      User / Caretaker
```

## 🛠️ Technology Stack

| Component | Technology |
|---|---|
| Web Frontend | React.js |
| UI Styling | Tailwind CSS |
| Mobile Application | Flutter |
| Backend | Node.js, Express.js |
| Database | MongoDB |
| AI Service | Python, FastAPI |
| Computer Vision | OpenCV |
| Pose Estimation | YOLO Pose / MediaPipe |
| Deep Learning | Temporal Activity Classification |
| Real-Time Communication | Socket.IO |
| Version Control | Git and GitHub |

*The final AI model and pose estimation approach will be selected based on implementation and evaluation.*

## 👥 User Roles

### Administrator
- Manage users and caretakers.
- Manage caretaker requests and assignments.
- Monitor system activities.
- Manage services and packages.

### Caretaker
- View assigned users.
- Receive emergency notifications.
- Access authorized medical information.
- Communicate with users.
- View activity reports.

### User
- Register and manage profile.
- Request caretaker services.
- View monitoring status.
- Access personal medical information.
- Receive emergency notifications.
- Communicate with caretakers.

## 🔔 Emergency Workflow

1. The camera captures the user's movements.
2. The AI service analyzes movement patterns.
3. A potential fall or abnormal activity is identified.
4. An emergency alert is generated.
5. A response countdown is displayed.
6. If the user does not respond, registered caretakers and emergency contacts are notified.
7. The event is recorded for future reference.

## 🔐 Security and Privacy

- Role-based access control.
- Secure user authentication.
- Protected medical information.
- Authorized access to monitoring data.
- Privacy-conscious camera monitoring.
- Avoid unnecessary storage of continuous video footage.

## 📊 Evaluation Metrics

The AI model will be evaluated using:

- Accuracy
- Precision
- Recall
- F1-score
- False alarm rate
- Detection-to-alert response time
- Processing speed (FPS)

## 🚀 Future Enhancements

- Multi-camera monitoring.
- Smartwatch and wearable device integration.
- Advanced activity pattern analysis.
- Doctor appointment scheduling.
- Voice-based emergency assistance.
- Integration with IoT health monitoring devices.

## ⚙️ Installation and Setup

The project consists of three main components:

1. Web Application
2. Mobile Application
3. Python AI Service

Each component will have its own setup instructions as development progresses.

### Prerequisites

- Node.js and npm
- Python
- MongoDB
- Flutter SDK
- Git

### Clone Repository

```bash
git clone https://github.com/your-username/carevanta-ai.git

cd carevanta-ai
```

### Project Structure

```text
CareVanta-AI/
│
├── web-app/
│   └── React application
│
├── mobile-app/
│   └── Flutter application
│
├── backend/
│   └── Node.js and Express API
│
├── ai-service/
│   └── Python AI and computer vision
│
├── docs/
│   └── Project documentation
│
└── README.md
```

## ⚠️ Disclaimer

CareVanta AI is an academic project and a prototype for intelligent elderly care monitoring. AI-based alerts are intended to assist caretakers and should not replace professional medical supervision or emergency services.

## 👨💻 Project Information

**Project Name:** CareVanta AI

**Project Type:** MCA Main Project

**Domain:** Artificial Intelligence, Computer Vision, Healthcare Technology

**Development:** Individual Project

---

⭐ If you find this project interesting, consider giving it a star!
