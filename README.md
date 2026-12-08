# LogisticsFlow

Last-Mile Delivery Management System.

## Project Structure

```text
LogisticsFlow/
├── client/          # React + Vite + Tailwind CSS frontend
├── server/          # Node.js + Express + Mongoose backend
├── README.md
└── .gitignore
```

## Getting Started

### 1. Environment Setup

Copy the example environment files and configure your local values:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Update `server/.env` with your MongoDB Atlas connection string (`MONGO_URI`) when ready.

### 2. Install Dependencies

```bash
# Backend
cd server
npm install

# Frontend
cd ../client
npm install
```

### 3. Run Development Servers

Start the backend server (default port `5000`):

```bash
cd server
npm run dev
```

Start the frontend development server (default port `5173`):

```bash
cd client
npm run dev
```

## Health Check

- Backend health endpoint: `GET http://localhost:5000/api/health`
