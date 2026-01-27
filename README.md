# Human Benchmark

A comprehensive application for benchmarking human cognitive abilities.
## Project Structure

This monorepo contains three main components:

- **app (Root)**: The mobile application built with React Native and Expo.
- **admin-dashboard**: A web-based admin dashboard built with React, Vite, and TailwindCSS.
- **server**: The backend API server built with NestJS, TypeORM, and SQLite.

## Tech Stack

- **Mobile App**: React Native, Expo, Expo Router, React Native Reanimated, TanStack Query (offline caching).
- **Admin Dashboard**: React, Vite, TailwindCSS, Chart.js.
- **Server**: NestJS, TypeORM, Postgres, Passport (JWT), Redis (caching).

## Features

### Mobile App
- **Reaction Time Test**: Measure your visual reflexes.
- **Memory Test**: Test your ability to remember sequences.
- **Visual Memory Test**: Remember patterns of tiles.
- **Typing Test**: Check your typing speed and accuracy.
- **User Accounts**: Track your scores and progress.
- **Performance Analytics**: Visual graphs to track your progress over time with expand/collapse capabilities.
- **Offline Support**: Client-side caching for seamless experience.

### Admin Dashboard
- **User Management**: Administer user accounts.
- **Statistics**: View global game statistics and performance graphs.

### Server
- **Authentication**: Secure JWT-based authentication.
- **Data Persistence**: Postgres database with TypeORM for managing users and scores.
- **Caching**: Redis-based caching for high performance.
- **API**: RESTful API endpoints for the client applications.

## Getting Started

Follow these instructions to set up and run the project locally.

### Prerequisites

- Node.js (v18 or later recommended)
- npm 
- Expo Go (for running the mobile app on a physical device)

### Installation & Running

#### 1. Server (Backend)

Navigate to the `server` directory:

```bash
cd server
npm install
```

Start the server:

```bash
# Development mode
npm run start:dev
```

The server will start on the configured port (default is usually 3000).

#### 2. Mobile App (Frontend)

The mobile app is located in the root directory.

```bash
# Install dependencies
npm install

# Start the Expo development server
npx expo start
```

Press `a` for Android, `i` for iOS (requires Simulator), or scan the QR code with Expo Go.

#### 3. Admin Dashboard (Web)

Navigate to the `admin-dashboard` directory:

```bash
cd admin-dashboard
npm install
```

Start the development server:

```bash
npm run dev
```

The dashboard will be available at the URL provided in the terminal (usually `http://localhost:5173`).
