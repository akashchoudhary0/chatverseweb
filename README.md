# ChatVerse

A modern, full-stack real-time communication platform
that enables users to exchange messages and make
one-to-one audio and video calls.

Built with Next.js, Node.js, Express.js, MongoDB,
Socket.IO and WebRTC.

## Live Demo

**Application:** https://chatverseweb.vercel.app

**Backend Repository:**
https://github.com/akashchoudhary0/chatversebackend

## Tech Stack

![Next.js](https://img.shields.io/badge/Next.js-black?style=for-the-badge&logo=next.js)
![React](https://img.shields.io/badge/React-20232A?style=for-the-badge&logo=react)
![Node.js](https://img.shields.io/badge/Node.js-339933?style=for-the-badge&logo=node.js&logoColor=white)
![Express.js](https://img.shields.io/badge/Express.js-000000?style=for-the-badge&logo=express)
![MongoDB](https://img.shields.io/badge/MongoDB-47A248?style=for-the-badge&logo=mongodb&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-010101?style=for-the-badge&logo=socket.io)
![WebRTC](https://img.shields.io/badge/WebRTC-333333?style=for-the-badge&logo=webrtc)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)

## Project Overview

ChatVerse is a real-time communication web application
designed to provide a seamless messaging and calling
experience.

The application combines REST APIs, WebSocket-based
communication and WebRTC peer-to-peer connections to
support instant messaging, user presence, audio calling
and video calling.

The frontend and backend are independently deployed
and connected to a cloud-hosted MongoDB database.

## Screenshot

### ChatVerse Dashboard

![ChatVerse Dashboard](./public/screenshots/dashboard.png)

## Features

### Authentication

- User registration and login
- JWT-based authentication
- Password hashing using bcrypt
- Protected API routes
- Authenticated Socket.IO connections
- User logout

### Real-Time Messaging

- Instant one-to-one messaging
- Persistent message history
- Recent conversations
- User and conversation search
- Unread message counts
- All and Unread conversation filters
- Real-time conversation updates
- Automatic message scrolling
- Message read receipts

### User Presence

- Real-time online and offline status
- Last seen information
- Live typing indicators
- Socket reconnection handling

### Audio and Video Calling

- One-to-one audio calls
- One-to-one video calls
- WebRTC peer-to-peer communication
- Socket.IO-based signaling
- Incoming and outgoing call interfaces
- Accept, reject and cancel calls
- Microphone mute and unmute
- Camera enable and disable
- Call duration tracking
- Busy and unavailable user handling
- Missed call detection
- Automatic media stream cleanup

### Call History

- Incoming and outgoing call records
- Audio and video call identification
- Completed, missed, rejected and cancelled calls
- Call timestamps and duration
- All and Missed call filters
- Call history pagination
- Real-time call history updates
- Direct callback functionality

### User Interface

- Modern and minimal interface
- Responsive desktop and mobile layouts
- Dedicated Chats and Calls tabs
- Loading and error states
- Tailwind CSS styling
- Lucide React icons

## Technology Stack

| Layer | Technologies |
|-------|-------------|
| Frontend | Next.js, React.js, JavaScript |
| Styling | Tailwind CSS, Lucide React |
| Backend | Node.js, Express.js |
| Database | MongoDB Atlas, Mongoose |
| Real-Time Communication | Socket.IO |
| Audio and Video Calling | WebRTC |
| Authentication | JWT, bcrypt |
| Frontend Hosting | Vercel |
| Backend Hosting | Render |
| Version Control | Git, GitHub |

## System Architecture

```mermaid
flowchart TD
    A[User A - Browser]
    B[User B - Browser]
    C[Next.js Frontend - Vercel]
    D[Express REST API - Render]
    E[Socket.IO Server]
    F[(MongoDB Atlas)]

    A --> C
    B --> C
    C <-->|HTTP REST API| D
    C <-->|Real-time Events| E
    D <--> F
    E <--> F
    A <-->|WebRTC Audio and Video| B
```

### How It Works

1. Users register or log in using the authentication API.
2. The backend validates credentials and issues a JWT.
3. The frontend establishes an authenticated Socket.IO
   connection.
4. Messages are transmitted in real time and stored
   in MongoDB.
5. Socket.IO manages presence, typing indicators,
   read receipts and WebRTC signaling.
6. WebRTC establishes audio and video connections
   between users.
7. Call history is stored in MongoDB and retrieved
   through protected REST APIs.

## Frontend Project Structure

```text
chatverseweb/
│
├── public/
│   └── screenshots/
│       └── dashboard.png
│
├── src/
│   ├── app/
│   │   ├── login/
│   │   ├── register/
│   │   ├── page.js
│   │   ├── layout.js
│   │   └── globals.css
│   │
│   ├── components/
│   │   └── calls/
│   │       ├── IncomingCall.jsx
│   │       ├── OutgoingCall.jsx
│   │       ├── VideoCall.jsx
│   │       ├── CallControls.jsx
│   │       ├── CallHistory.jsx
│   │       └── CallHistoryItem.jsx
│   │
│   └── hooks/
│       ├── useWebRTC.js
│       └── useCallHistory.js
│
├── .env.example
├── .gitignore
├── package.json
├── yarn.lock
└── README.md
```

## Getting Started

### Prerequisites

Make sure the following tools are installed:

- Node.js 22.x
- Yarn or npm
- Git
- MongoDB Atlas account for backend setup

### 1. Clone the Frontend Repository

```bash
git clone https://github.com/akashchoudhary0/chatverseweb.git

cd chatverseweb
```

### 2. Install Dependencies

```bash
yarn install
```

Alternatively:

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env.local` file in the root directory.

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_SOCKET_URL=http://localhost:5000
```

To connect the local frontend to the deployed backend,
use the following configuration:

```env
NEXT_PUBLIC_API_URL=https://chatversebackend-1sbo.onrender.com
NEXT_PUBLIC_SOCKET_URL=https://chatversebackend-1sbo.onrender.com
```

The backend must allow requests from the frontend origin.

### 4. Start the Development Server

```bash
yarn dev
```

Alternatively:

```bash
npm run dev
```

Open http://localhost:3000 in your browser.

### 5. Create a Production Build

```bash
yarn build
yarn start
```

## Backend Setup

The backend is maintained in a separate repository.

Repository:
https://github.com/akashchoudhary0/chatversebackend

Clone the backend:

```bash
git clone https://github.com/akashchoudhary0/chatversebackend.git

cd chatversebackend

yarn install
```

Create a `.env` file:

```env
PORT=5000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_secure_jwt_secret
FRONTEND_URL=http://localhost:3000
NODE_ENV=development
```

Start the backend:

```bash
yarn dev
```

The backend will be available at:

http://localhost:5000

## Deployment

| Service | Platform | Status |
|---------|----------|--------|
| Frontend | Vercel | Deployed |
| Backend | Render | Deployed |
| Database | MongoDB Atlas | Connected |

### Production URLs

- Frontend: https://chatverseweb.vercel.app
- Backend: https://chatversebackend-1sbo.onrender.com

Audio and video calling have been tested in the
deployed application.

## Security

ChatVerse implements the following security measures:

- JWT-based user authentication
- Password hashing using bcrypt
- Protected REST API endpoints
- Authenticated Socket.IO connections
- Conversation participant validation
- API rate limiting
- Helmet security middleware
- Configured CORS policies
- Environment-based configuration
- Server-side call authorization

Sensitive credentials are stored in environment
variables and excluded from version control.

## Technical Highlights

- Full-stack application architecture
- Real-time bidirectional communication
- WebRTC SDP offer and answer exchange
- ICE candidate exchange
- Socket.IO room-based event distribution
- Reusable React hooks and components
- MongoDB data persistence
- Paginated REST APIs
- Independent frontend and backend deployment
- Responsive user interface

## Current Limitations

- Audio and video calls currently use STUN-based
  WebRTC connectivity.
- Some restrictive networks may require a TURN server.
- Free-tier backend hosting may experience cold starts.
- Incoming calls currently require an active application
  connection.

## Future Enhancements

- Incoming and outgoing call ringtones
- Improved call connection reliability
- TURN server integration
- Image and document sharing
- Video and audio file sharing
- Voice messages
- Group conversations
- Group audio and video calls
- Message reply, edit and delete
- User profile customization
- Push notifications
- Dark mode
- Progressive Web App support

## Developer

**Akash Choudhary**

B.Tech - Computer Science and Engineering

Full-Stack Developer

- GitHub: https://github.com/akashchoudhary0
- LinkedIn: https://www.linkedin.com/in/akash-choudhary00/
- Live Project: https://chatverseweb.vercel.app

## Feedback

Suggestions, feedback and contributions are welcome.

If you find this project useful, consider giving
the repository a star.

---

Developed by Akash Choudhary