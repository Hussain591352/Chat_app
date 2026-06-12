# ChatSphere — Real-Time Chat Application

A full-stack real-time chat application with private messaging, group chats, typing indicators, and seen status.

## Tech Stack

**Backend:** Node.js · Express.js · MongoDB/Mongoose · Socket.IO · JWT · Bcrypt  
**Frontend:** React.js (Vite) · Tailwind CSS · React Router DOM · Axios · Socket.IO Client

---

## Features

- ✅ JWT Authentication (Signup / Login)
- ✅ Real-time private messaging via Socket.IO
- ✅ Typing indicators (private & group)
- ✅ Seen / Sent status for messages
- ✅ Group chat (create, join, real-time messaging)
- ✅ Online / Offline user presence
- ✅ Mobile-responsive design
- ✅ Dark professional UI

---

## Project Structure

```
chat-app/
├── backend/
│   ├── config/         # MongoDB connection
│   ├── controllers/    # Route handlers
│   ├── middleware/     # JWT auth middleware
│   ├── models/         # Mongoose schemas
│   ├── routes/         # Express routers
│   ├── socket/         # Socket.IO event handlers
│   ├── server.js       # App entry point
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── components/  # Reusable UI components
    │   ├── context/     # React context (Auth, Chat)
    │   ├── pages/       # Page components
    │   └── utils/       # API client, socket, helpers
    ├── vite.config.js
    └── .env.example
```

---

## Setup Instructions

### Prerequisites
- Node.js 18+
- MongoDB (local or MongoDB Atlas)

### 1. Clone and navigate
```bash
cd chat-app
```

### 2. Backend Setup
```bash
cd backend
npm install

# Create environment file
cp .env.example .env
# Edit .env with your values:
#   MONGO_URI=mongodb://localhost:27017/chatapp
#   JWT_SECRET=your_super_secret_key
#   CLIENT_URL=http://localhost:5173
#   PORT=5000

npm run dev    # Development (with nodemon)
# or
npm start      # Production
```

### 3. Frontend Setup
```bash
cd frontend
npm install

# Create environment file
cp .env.example .env
# Edit .env:
#   VITE_API_URL=http://localhost:5000
#   VITE_SOCKET_URL=http://localhost:5000

npm run dev    # Development server at http://localhost:5173
# or
npm run build  # Production build
```

---

## Environment Variables

### Backend `.env`
| Variable | Description | Default |
|---|---|---|
| `PORT` | Server port | `5000` |
| `MONGO_URI` | MongoDB connection string | — |
| `JWT_SECRET` | JWT signing secret | — |
| `CLIENT_URL` | Frontend origin for CORS | `http://localhost:5173` |

### Frontend `.env`
| Variable | Description | Default |
|---|---|---|
| `VITE_API_URL` | Backend API base URL | `http://localhost:5000` |
| `VITE_SOCKET_URL` | Socket.IO server URL | `http://localhost:5000` |

---

## API Endpoints

### Auth
| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Register new user |
| POST | `/api/auth/login` | Login user |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/auth/logout` | Logout user |

### Users
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/users` | Get all users |
| GET | `/api/users/search?query=` | Search users |
| GET | `/api/users/:id` | Get user by ID |

### Messages
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/messages/:userId` | Get conversation messages |
| POST | `/api/messages/send` | Send a message |
| PUT | `/api/messages/seen/:senderId` | Mark messages as seen |

### Groups
| Method | Endpoint | Description |
|---|---|---|
| GET | `/api/groups` | Get user's groups |
| POST | `/api/groups` | Create a group |
| GET | `/api/groups/:id` | Get group details |
| POST | `/api/groups/:id/join` | Join a group |
| POST | `/api/groups/:id/leave` | Leave a group |
| GET | `/api/groups/:id/messages` | Get group messages |
| POST | `/api/groups/:id/messages` | Send group message |

---

## Socket Events

### Client → Server
| Event | Payload | Description |
|---|---|---|
| `send-message` | `{ receiverId, message }` | Send private message |
| `typing` | `{ receiverId }` | Start typing |
| `stop-typing` | `{ receiverId }` | Stop typing |
| `message-seen` | `{ senderId }` | Mark messages as seen |
| `create-group` | `{ name, description, memberIds }` | Create group |
| `join-group` | `{ groupId }` | Join a group room |
| `group-message` | `{ groupId, message }` | Send group message |
| `group-typing` | `{ groupId }` | Start typing in group |
| `group-stop-typing` | `{ groupId }` | Stop typing in group |
| `group-message-seen` | `{ groupId }` | Mark group messages seen |

### Server → Client
| Event | Payload | Description |
|---|---|---|
| `receive-message` | Message object | Incoming private message |
| `message-sent` | Message object | Sent message confirmation |
| `group-message` | Message object | Incoming group message |
| `typing` | `{ senderId }` | Someone is typing |
| `stop-typing` | `{ senderId }` | Someone stopped typing |
| `group-typing` | `{ groupId, user }` | Someone typing in group |
| `group-stop-typing` | `{ groupId, userId }` | Stopped typing in group |
| `message-seen` | `{ seenBy, senderId }` | Message was read |
| `group-created` | Group object | New group created |
| `user-online` | `{ userId }` | User came online |
| `user-offline` | `{ userId }` | User went offline |

---

## Database Models

### User
```js
{ name, email, password, avatar, isOnline, lastSeen }
```

### Message
```js
{ sender (ref), receiver (ref), message, seen, seenAt, createdAt }
```

### Group
```js
{ name, description, admin (ref), members [ref], avatar }
```

### GroupMessage
```js
{ groupId (ref), sender (ref), message, seenBy [{ user, seenAt }] }
```
