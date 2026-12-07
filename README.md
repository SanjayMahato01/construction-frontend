# Construction Management System – Frontend

**Assignment Project for Rockfort IT Infosoft**

The frontend of a multi-tenant construction management application built using Next.js, React, TypeScript, Redux Toolkit, and Tailwind CSS.

## Tech Stack

- **Framework:** Next.js 16
- **Library:** React 19
- **Language:** TypeScript
- **Styling:** Tailwind CSS 4
- **UI Components:** Shadcn UI / Base UI
- **State Management:** Redux Toolkit
- **API Integration:** Redux Toolkit Query
- **Drag and Drop:** dnd-kit
- **Charts:** Recharts
- **Date Handling:** date-fns
- **Notifications:** Sonner
- **Real-time Communication:** Socket.IO Client
- **Icons:** Lucide React

## Prerequisites

Make sure you have installed:

- Node.js (v20 or later)
- npm
- Git

## Getting Started

### 1. Clone the Repository

```bash
git clone <your-frontend-repository-url>
```

Navigate to the project directory:

```bash
cd construction-frontend
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Configure Environment Variables

Create a `.env` file in the root directory:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
```

**Environment Variables Description**

| Variable | Description |
|---|---|
| NEXT_PUBLIC_API_URL | Backend API base URL |

Make sure the backend server is running on port `5000`.

### 4. Run Development Server

Start the Next.js development server:

```bash
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

## Available Scripts

| Command | Description |
|---|---|
| `npm install` | Install project dependencies |
| `npm run dev` | Start development server |
| `npm run build` | Create production build |
| `npm start` | Start production server |
| `npm run lint` | Run ESLint |

## Production Build

To create a production build:

```bash
npm run build
```

After successful compilation, start the production server:

```bash
npm start
```

The application will be available at:

```text
http://localhost:3000
```

## Backend Integration

This frontend communicates with the Node.js and Express backend.

**Backend URL:**

```text
http://localhost:5000
```

The API base URL is configured through `NEXT_PUBLIC_API_URL`.

Authentication uses HTTP-only cookies. Make sure API requests include credentials so the browser can automatically send authentication cookies.

For Axios:

```ts
withCredentials: true
```

For Fetch:

```ts
credentials: "include"
```

The backend must allow the frontend origin through CORS with credentials enabled.

## Project Information

- **Project:** Multi-Tenant Construction Management Application
- **Organization:** Rockfort IT Infosoft
- **Project Type:** Technical Assignment
- **Frontend:** Next.js 16, React 19, TypeScript
- **Backend:** Node.js, Express.js, TypeScript
- **Database:** MongoDB with Prisma ORM

## Notes

- Ensure the backend server is running before using the frontend.
- Keep `.env.local` out of version control.
- The `NEXT_PUBLIC_` prefix makes the configured API URL available to browser-side code.
- Restart the development server after changing environment variables.
- Make sure the backend CORS configuration allows `http://localhost:3000`.
