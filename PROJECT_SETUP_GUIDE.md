# On-Screen Marking Frontend — Project Setup Guide (React + Vite)

---

## 1. Tech Stack

| Category | Technology | Why |
|---|---|---|
| Build Tool | Vite 5 | Faster HMR, smaller bundles vs CRA |
| UI Framework | React 18 | Concurrent features, Suspense |
| State Management | Redux Toolkit (RTK) | Already in use, cleaner slice pattern |
| Server State | TanStack Query v5 | Replaces manual axios+useState patterns |
| Routing | React Router v6 | Already in use |
| Styling | Tailwind CSS v3 | Already in use |
| HTTP Client | Axios | Already in use |
| Real-time | Socket.io-client | Already in use |
| Forms | React Hook Form + Zod | Replaces uncontrolled form patterns |
| Tables | TanStack Table v8 | Already in use |
| Charts | Recharts | Lighter than ApexCharts |
| Notifications | React Toastify | Already in use |
| Icons | Lucide React | Already in use |
| PDF Viewer | @pdftron/webviewer | Already in use |
| Canvas/Annotation | Fabric.js | Already in use |
| Auth | JWT + RTK authSlice | Already in use |

---

## 2. Folder Structure

```
ios-on-screen-marking/
├── public/
│   ├── favicon.ico
│   ├── pageicons/
│   └── toolImg/
│
├── src/
│   ├── api/                        # All API layer (replaces helper/)
│   │   ├── axiosInstance.js        # Axios base instance with interceptors
│   │   ├── authApi.js
│   │   ├── evaluatorApi.js
│   │   ├── misApi.js
│   │   ├── jobApi.js
│   │   ├── userApi.js
│   │   └── queryKeys.js            # Centralized TanStack Query keys
│   │
│   ├── assets/
│   │   ├── css/
│   │   ├── img/
│   │   └── svg/
│   │
│   ├── components/                 # Shared/reusable UI components
│   │   ├── ui/
│   │   │   ├── Button.jsx
│   │   │   ├── Modal.jsx
│   │   │   ├── Loader.jsx
│   │   │   ├── StatCard.jsx
│   │   │   ├── Table.jsx
│   │   │   └── Badge.jsx
│   │   ├── layout/
│   │   │   ├── Sidebar.jsx
│   │   │   ├── Navbar.jsx
│   │   │   └── Footer.jsx
│   │   ├── charts/
│   │   │   ├── BarChart.jsx
│   │   │   └── LineChart.jsx
│   │   └── annotation/
│   │       ├── AnnotationCanvas.jsx
│   │       └── PdfViewer.jsx
│   │
│   ├── features/                   # Feature-based modules (RTK slices + hooks)
│   │   ├── auth/
│   │   │   ├── authSlice.js
│   │   │   ├── useAuth.js          # Custom hook
│   │   │   └── LoginPage.jsx
│   │   ├── evaluator/
│   │   │   ├── evaluatorSlice.js
│   │   │   ├── useEvaluator.js
│   │   │   └── EvaluatorView.jsx
│   │   ├── annotation/
│   │   │   ├── annotationSlice.js
│   │   │   ├── useAnnotation.js
│   │   │   └── AnnotationView.jsx
│   │   ├── mis/
│   │   │   ├── useMIS.js           # TanStack Query hooks for MIS
│   │   │   └── MIS.jsx
│   │   ├── admin/
│   │   │   └── AdminDashboard.jsx
│   │   ├── scanner/
│   │   │   └── ScannerView.jsx
│   │   ├── qualitycheck/
│   │   │   └── QualityCheckView.jsx
│   │   └── head/
│   │       └── HeadView.jsx
│   │
│   ├── hooks/                      # Global custom hooks
│   │   ├── useInactivityTracker.js
│   │   ├── useSocket.js
│   │   └── usePermission.js        # Role-based access hook
│   │
│   ├── layouts/                    # Route-level layout wrappers
│   │   ├── AdminLayout.jsx
│   │   ├── AuthLayout.jsx
│   │   ├── EvaluatorLayout.jsx
│   │   └── ProtectedRoute.jsx
│   │
│   ├── store/                      # Redux store
│   │   ├── store.js
│   │   └── syncMiddleware.js
│   │
│   ├── services/
│   │   ├── socket.js               # Socket.io singleton
│   │   └── common.js
│   │
│   ├── utils/
│   │   ├── annotationUtils.js
│   │   ├── formatters.js           # Date, number formatters
│   │   └── validators.js           # Zod schemas
│   │
│   ├── constants/
│   │   ├── roles.js                # USER_ROLES enum
│   │   ├── routes.js               # Route path constants
│   │   └── queryKeys.js
│   │
│   ├── App.jsx
│   ├── main.jsx                    # Vite entry (replaces index.js)
│   ├── routes.jsx
│   └── index.css
│
├── .env
├── .env.example
├── .gitignore
├── index.html                      # Vite root HTML (not in public/)
├── vite.config.js
├── tailwind.config.js
├── postcss.config.js
├── jsconfig.json
└── package.json
```

---

## 3. Initial Setup Commands

```bash
# 1. Create Vite project
npm create vite@latest ios-on-screen-marking -- --template react

cd ios-on-screen-marking

# 2. Install core dependencies
npm install \
  @reduxjs/toolkit react-redux \
  @tanstack/react-query @tanstack/react-query-devtools \
  @tanstack/react-table \
  react-router-dom \
  axios \
  react-hook-form @hookform/resolvers zod \
  react-toastify \
  lucide-react \
  socket.io-client \
  tailwindcss postcss autoprefixer \
  framer-motion \
  recharts \
  sweetalert2 \
  jwt-decode \
  fabric \
  react-zoom-pan-pinch \
  papaparse \
  file-saver \
  crypto-js

# 3. Install dev dependencies
npm install -D \
  prettier prettier-plugin-tailwindcss \
  @tanstack/eslint-plugin-query

# 4. Init Tailwind
npx tailwindcss init -p
```

---

## 4. Key Configuration Files

### vite.config.js
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  server: {
    proxy: {
      '/api': { target: 'http://localhost:5001', changeOrigin: true },
    },
  },
})
```

### .env
```
VITE_API_URL=https://your-backend-url.com
VITE_SOCKET_URL=https://your-socket-url.com
```
> Note: Vite uses `VITE_` prefix instead of `REACT_APP_`

### jsconfig.json
```json
{
  "compilerOptions": {
    "baseUrl": ".",
    "paths": { "@/*": ["src/*"] }
  }
}
```

---

## 5. main.jsx (Entry Point)

```jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import { Provider } from 'react-redux'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { BrowserRouter } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import store from '@/store/store'
import App from './App'
import 'react-toastify/dist/ReactToastify.css'
import './index.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5,   // 5 min
      retry: 1,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')).render(
  <Provider store={store}>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
        <ToastContainer position="top-right" autoClose={3000} />
      </BrowserRouter>
      <ReactQueryDevtools initialIsOpen={false} />
    </QueryClientProvider>
  </Provider>
)
```

---

## 6. API Layer

### src/api/axiosInstance.js
```js
import axios from 'axios'

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL + '/api',
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  (res) => res,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear()
      window.location.href = '/auth/login'
    }
    return Promise.reject(error)
  }
)

export default api
```

### src/api/misApi.js
```js
import api from './axiosInstance'

export const getAllUserLoginLogs = () => api.get('/mis/all-user/login-logs')
export const getUserDetails = (userId) => api.get(`/mis/user-details/${userId}`)
export const getUserEfficiency = (userId) => api.get(`/mis/user-efficiency/${userId}`)
export const getUserPassFail = (userId) => api.get(`/mis/users/${userId}/pass-fail-summary`)
export const getQuestionAttemptAnalysis = () => api.get('/mis/question-attempt-analysis')
```

### src/api/queryKeys.js
```js
export const QUERY_KEYS = {
  MIS_USERS: ['mis', 'users'],
  MIS_USER_DETAILS: (id) => ['mis', 'user', id, 'details'],
  MIS_USER_EFFICIENCY: (id) => ['mis', 'user', id, 'efficiency'],
  MIS_USER_PASS_FAIL: (id) => ['mis', 'user', id, 'passFail'],
  MIS_QUESTION_ANALYSIS: ['mis', 'questionAnalysis'],
  AUTH_USER: ['auth', 'user'],
  JOBS: ['jobs'],
  EVALUATOR: (id) => ['evaluator', id],
}
```

---

## 7. Feature: MIS (Refactored with TanStack Query)

### src/features/mis/useMIS.js
```js
import { useQuery } from '@tanstack/react-query'
import { QUERY_KEYS } from '@/api/queryKeys'
import * as misApi from '@/api/misApi'

export const useMISUsers = () =>
  useQuery({
    queryKey: QUERY_KEYS.MIS_USERS,
    queryFn: () => misApi.getAllUserLoginLogs().then((r) => r.data.data),
  })

export const useMISUserDetails = (userId) =>
  useQuery({
    queryKey: QUERY_KEYS.MIS_USER_DETAILS(userId),
    queryFn: () => misApi.getUserDetails(userId).then((r) => r.data.data),
    enabled: !!userId,
  })

export const useMISEfficiency = (userId) =>
  useQuery({
    queryKey: QUERY_KEYS.MIS_USER_EFFICIENCY(userId),
    queryFn: () => misApi.getUserEfficiency(userId).then((r) => r.data.data),
    enabled: !!userId,
  })

export const useMISPassFail = (userId) =>
  useQuery({
    queryKey: QUERY_KEYS.MIS_USER_PASS_FAIL(userId),
    queryFn: () => misApi.getUserPassFail(userId).then((r) => r.data.data),
    enabled: !!userId,
  })
```

### src/features/mis/MIS.jsx (Refactored)
```jsx
import { useState } from 'react'
import { useMISUsers, useMISUserDetails, useMISEfficiency, useMISPassFail } from './useMIS'
import Modal from '@/components/ui/Modal'
import Loader from '@/components/ui/Loader'
import StatCard from '@/components/ui/StatCard'

export default function MIS() {
  const [selectedUserId, setSelectedUserId] = useState(null)
  const { data: users = [], isLoading } = useMISUsers()

  const { data: userDetails } = useMISUserDetails(selectedUserId)
  const { data: efficiency } = useMISEfficiency(selectedUserId)
  const { data: passFail } = useMISPassFail(selectedUserId)

  const uniqueUsers = (() => {
    const map = new Map()
    users.forEach((log) => {
      const id = log.user?._id
      if (!map.has(id)) map.set(id, { ...log.user, status: log.status, loginAt: log.loginAt, totalSessions: 1 })
      else map.get(id).totalSessions++
    })
    return [...map.values()]
  })()

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-indigo-50 to-purple-50 p-6">
      <div className="mx-auto max-w-7xl">
        <h1 className="mb-2 text-4xl font-bold text-gray-800">MIS Dashboard</h1>

        <div className="mb-8 grid grid-cols-1 gap-6 md:grid-cols-4">
          <StatCard label="Total Users" value={uniqueUsers.length} />
          <StatCard label="Online" value={uniqueUsers.filter((u) => u.status === 1).length} color="green" />
          <StatCard label="Offline" value={uniqueUsers.filter((u) => u.status === 0).length} color="red" />
          <StatCard label="Total Sessions" value={uniqueUsers.reduce((s, u) => s + u.totalSessions, 0)} />
        </div>

        {isLoading ? <Loader /> : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
            {uniqueUsers.map((user) => (
              <div key={user._id} onClick={() => setSelectedUserId(user._id)}
                className="cursor-pointer rounded-xl bg-white p-6 shadow-lg transition hover:shadow-2xl">
                <h3 className="text-xl font-bold">{user.name}</h3>
                <p className="mt-2 text-sm text-gray-500">{user.email}</p>
                <p className="mt-2"><strong>Sessions:</strong> {user.totalSessions}</p>
              </div>
            ))}
          </div>
        )}

        {selectedUserId && (
          <Modal title={`MIS - ${userDetails?.user?.name}`} onClose={() => setSelectedUserId(null)}>
            {/* render userDetails, efficiency, passFail */}
          </Modal>
        )}
      </div>
    </div>
  )
}
```

---

## 8. Redux Store (RTK)

### src/store/store.js
```js
import { configureStore } from '@reduxjs/toolkit'
import authSlice from '@/features/auth/authSlice'
import evaluatorSlice from '@/features/evaluator/evaluatorSlice'
import annotationSlice from '@/features/annotation/annotationSlice'
import syncMiddleware from './syncMiddleware'

export const store = configureStore({
  reducer: {
    auth: authSlice,
    evaluator: evaluatorSlice,
    annotation: annotationSlice,
  },
  middleware: (getDefault) => getDefault().concat(syncMiddleware),
})
```

### src/features/auth/authSlice.js
```js
import { createSlice } from '@reduxjs/toolkit'
import { jwtDecode } from 'jwt-decode'

const token = localStorage.getItem('token')
const user = token ? jwtDecode(token) : null

const authSlice = createSlice({
  name: 'auth',
  initialState: { user, token, isAuthenticated: !!token },
  reducers: {
    setCredentials: (state, { payload }) => {
      state.user = payload.user
      state.token = payload.token
      state.isAuthenticated = true
      localStorage.setItem('token', payload.token)
    },
    logout: (state) => {
      state.user = null
      state.token = null
      state.isAuthenticated = false
      localStorage.clear()
    },
  },
})

export const { setCredentials, logout } = authSlice.actions
export default authSlice.reducer
```

---

## 9. Routing (Role-Based)

### src/routes.jsx
```jsx
import { lazy, Suspense } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedRoute from '@/layouts/ProtectedRoute'
import Loader from '@/components/ui/Loader'

const AdminLayout = lazy(() => import('@/layouts/AdminLayout'))
const AuthLayout = lazy(() => import('@/layouts/AuthLayout'))
const MIS = lazy(() => import('@/features/mis/MIS'))
const LoginPage = lazy(() => import('@/features/auth/LoginPage'))

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loader />}>
      <Routes>
        <Route path="/auth/*" element={<AuthLayout />}>
          <Route path="login" element={<LoginPage />} />
        </Route>
        <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
          <Route path="/admin/*" element={<AdminLayout />}>
            <Route path="mis" element={<MIS />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/auth/login" replace />} />
      </Routes>
    </Suspense>
  )
}
```

### src/layouts/ProtectedRoute.jsx
```jsx
import { useSelector } from 'react-redux'
import { Navigate, Outlet } from 'react-router-dom'

export default function ProtectedRoute({ allowedRoles }) {
  const { user, isAuthenticated } = useSelector((s) => s.auth)
  if (!isAuthenticated) return <Navigate to="/auth/login" replace />
  if (allowedRoles && !allowedRoles.includes(user?.role)) return <Navigate to="/unauthorized" replace />
  return <Outlet />
}
```

---

## 10. Reusable UI Components

### src/components/ui/Modal.jsx
```jsx
export default function Modal({ children, onClose, title }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="max-h-[90vh] w-full max-w-6xl overflow-y-auto rounded-xl bg-white shadow-2xl">
        <div className="sticky top-0 flex items-center justify-between border-b bg-white px-6 py-4">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button onClick={onClose} className="rounded bg-red-500 px-4 py-2 text-white hover:bg-red-600">Close</button>
        </div>
        <div className="p-6">{children}</div>
      </div>
    </div>
  )
}
```

### src/components/ui/StatCard.jsx
```jsx
const colorMap = { green: 'text-green-600', red: 'text-red-600', default: 'text-gray-800' }

export default function StatCard({ label, value, color = 'default' }) {
  return (
    <div className="rounded-xl bg-white p-6 shadow">
      <p className="text-gray-500">{label}</p>
      <h2 className={`text-3xl font-bold ${colorMap[color]}`}>{value}</h2>
    </div>
  )
}
```

### src/components/ui/Loader.jsx
```jsx
export default function Loader() {
  return (
    <div className="flex justify-center py-20">
      <div className="h-16 w-16 animate-spin rounded-full border-4 border-blue-200 border-t-blue-600" />
    </div>
  )
}
```
```jsx
export default function Loader ()
{
  return (
    
  )

}

```
---

## 11. Socket Service

### src/services/socket.js
```js
import { io } from 'socket.io-client'

let socket = null

export const getSocket = () => {
  if (!socket) {
    socket = io(import.meta.env.VITE_SOCKET_URL, {
      auth: { token: localStorage.getItem('token') },
      autoConnect: false,
    })
  }
  return socket
}

export const connectSocket = () => getSocket().connect()
export const disconnectSocket = () => socket?.disconnect()
```

### src/hooks/useSocket.js
```js
import { useEffect } from 'react'
import { connectSocket, disconnectSocket, getSocket } from '@/services/socket'

export default function useSocket(event, handler) {
  useEffect(() => {
    connectSocket()
    const socket = getSocket()
    socket.on(event, handler)
    return () => {
      socket.off(event, handler)
      disconnectSocket()
    }
  }, [event, handler])
}
```

---

## 12. Form Validation with React Hook Form + Zod

### src/utils/validators.js
```js
import { z } from 'zod'

export const loginSchema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(6, 'Min 6 characters'),
})
```

### Usage in LoginPage.jsx
```jsx
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { loginSchema } from '@/utils/validators'

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm({
    resolver: zodResolver(loginSchema),
  })

  const onSubmit = (data) => { /* dispatch login */ }

  return (
    <form onSubmit={handleSubmit(onSubmit)}>
      <input {...register('email')} placeholder="Email" />
      {errors.email && <p>{errors.email.message}</p>}
      <input {...register('password')} type="password" />
      {errors.password && <p>{errors.password.message}</p>}
      <button type="submit">Login</button>
    </form>
  )
}
```

---

## 13. Environment Variables Migration

| Old (CRA) | New (Vite) |
|---|---|
| `process.env.REACT_APP_API_URL` | `import.meta.env.VITE_API_URL` |
| `process.env.REACT_APP_SOCKET_URL` | `import.meta.env.VITE_SOCKET_URL` |
| `process.env.NODE_ENV` | `import.meta.env.MODE` |

---

## 14. Migration Checklist

- [ ] Create new Vite project
- [ ] Copy `src/` folder, rename `index.js` → `main.jsx`
- [ ] Move `index.html` to project root, update script src to `/src/main.jsx`
- [ ] Replace all `process.env.REACT_APP_*` with `import.meta.env.VITE_*`
- [ ] Replace `react-scripts` with `vite` in package.json scripts
- [ ] Create `src/api/axiosInstance.js` with interceptors
- [ ] Move all API calls from components into `src/api/*.js` files
- [ ] Replace `useState + useEffect + axios` data fetching with TanStack Query hooks
- [ ] Move slices from `src/store/` into respective `src/features/*/` folders
- [ ] Replace manual form state with React Hook Form + Zod
- [ ] Add `ProtectedRoute` with role-based access
- [ ] Add `@` path alias in `vite.config.js` and `jsconfig.json`
- [ ] Test all roles: admin, evaluator, scanner, qualitycheck, head, reviewer

---

## 15. Migrating Old Folders to New Structure

This section explains where each old folder's files go in the new structure.

---

### `view/` → `features/` + `layouts/`

Old `view/` contained role-based page components.

| Old File | New Location |
|---|---|
| `view/EvaluatorView.js` | `src/features/evaluator/EvaluatorView.jsx` |
| `view/AdminView.js` | `src/features/admin/AdminDashboard.jsx` |
| `view/ScannerView.js` | `src/features/scanner/ScannerView.jsx` |
| `view/QualityCheckView.js` | `src/features/qualitycheck/QualityCheckView.jsx` |
| `view/HeadView.js` | `src/features/head/HeadView.jsx` |
| `view/LoginPage.js` | `src/features/auth/LoginPage.jsx` |
| `view/MIS.js` | `src/features/mis/MIS.jsx` |

Layout shells (Sidebar + Navbar wrappers) that were inside view files move to `src/layouts/`.

**Rule:** Full-page role view → `src/features/<role>/`. Layout shell wrapper → `src/layouts/`.

---

### `model/` → `features/` (slices) + `api/`

Old `model/` held Redux state or data-fetching logic.

| Old File | New Location |
|---|---|
| `model/authModel.js` | `src/features/auth/authSlice.js` |
| `model/evaluatorModel.js` | `src/features/evaluator/evaluatorSlice.js` |
| `model/annotationModel.js` | `src/features/annotation/annotationSlice.js` |
| `model/misModel.js` (API calls) | `src/api/misApi.js` + `src/features/mis/useMIS.js` |
| `model/jobModel.js` (API calls) | `src/api/jobApi.js` |
| `model/userModel.js` (API calls) | `src/api/userApi.js` |

**Rule:**
- Redux state logic → `src/features/<feature>/featureSlice.js`
- API call functions → `src/api/<feature>Api.js`
- Data-fetching hooks (useQuery) → `src/features/<feature>/use<Feature>.js`

---

### `question/` → `features/evaluator/` + `components/annotation/`

Old `question/` held question display and annotation-related components.

| Old File | New Location |
|---|---|
| `question/QuestionView.js` | `src/features/evaluator/EvaluatorView.jsx` (or sub-component inside `evaluator/`) |
| `question/AnnotationTool.js` | `src/components/annotation/AnnotationCanvas.jsx` |
| `question/PdfViewer.js` | `src/components/annotation/PdfViewer.jsx` |
| `question/QuestionList.js` | `src/features/evaluator/QuestionList.jsx` |

**Rule:** Reusable annotation/PDF components → `src/components/annotation/`. Question logic tied to evaluator flow → `src/features/evaluator/`.

---

### `imagecontainer/` → `components/annotation/` + `features/evaluator/`

Old `imagecontainer/` held image display, zoom, and canvas overlay components.

| Old File | New Location |
|---|---|
| `imagecontainer/ImageContainer.js` | `src/features/evaluator/ImageContainer.jsx` |
| `imagecontainer/ZoomPanWrapper.js` | Inside `src/components/annotation/AnnotationCanvas.jsx` |
| `imagecontainer/CanvasOverlay.js` | Inside `src/components/annotation/AnnotationCanvas.jsx` |

**Rule:** Pure display/UI wrapper reused across features → `src/components/annotation/`. Tightly coupled to evaluator marking flow → `src/features/evaluator/`.

---

### Other Common Old Folders

| Old Folder / File | New Location |
|---|---|
| `helper/axiosHelper.js` | `src/api/axiosInstance.js` |
| `helper/apiHelper.js` | Split into `src/api/<feature>Api.js` files |
| `helper/utils.js` | `src/utils/formatters.js` or `src/utils/annotationUtils.js` |
| `helper/constants.js` | `src/constants/roles.js` + `src/constants/routes.js` |
| `store/rootReducer.js` | Merged into `src/store/store.js` |
| `store/actions/` | Removed — actions are now inline in RTK slices |
| `store/reducers/` | Removed — replaced by RTK slice reducers in `src/features/` |

---

### Quick Decision Guide

```
Full-page view for a role?               → src/features/<role>/
Redux slice?                             → src/features/<feature>/featureSlice.js
API call function?                       → src/api/<feature>Api.js
useQuery / useMutation hook?             → src/features/<feature>/use<Feature>.js
Reusable UI component?                   → src/components/ui/
Annotation / canvas / PDF component?     → src/components/annotation/
Layout shell (sidebar + navbar)?         → src/layouts/
Global hook (socket, inactivity)?        → src/hooks/
Constant / enum?                         → src/constants/
Formatter / validator utility?           → src/utils/
```

---

## 16. Roles in the System

Based on existing code, these roles exist:

| Role | Layout | Key Views |
|---|---|---|
| `admin` | AdminLayout | MIS, User Management, Jobs |
| `evaluator` | EvaluatorLayout | Marking, Annotation |
| `scanner` | ScannerLayout | Scanning |
| `qualitycheck` | QualityCheckLayout | QC Review |
| `qualitycontrol` | QualityControlLayout | QC Control |
| `head` | HeadLayout | Head Dashboard |
| `reviewer` | ReviewerLayout | Review |
| `final_authority` | FinalAuthorityLayout | Final Approval |
| `principal` | PrincipalLayout | Principal View |

---

## 16. Naming Conventions

| Item | Convention | Example |
|---|---|---|
| Components | PascalCase | `UserCard.jsx` |
| Hooks | camelCase with `use` prefix | `useMISUsers.js` |
| Slices | camelCase + Slice suffix | `authSlice.js` |
| API files | camelCase + Api suffix | `misApi.js` |
| Constants | UPPER_SNAKE_CASE | `USER_ROLES.ADMIN` |
| CSS classes | Tailwind utility classes | — |

---

## 17. package.json (Vite version)

```json
{
  "name": "ios-on-screen-marking",
  "version": "2.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview",
    "pretty": "prettier --write \"./**/*.{js,jsx,json}\""
  }
}
```

---

## 18. Priority Order to Build

1. `main.jsx` — providers setup
2. `api/axiosInstance.js` — auth interceptors
3. `features/auth/` — login, authSlice, ProtectedRoute
4. `layouts/` — AdminLayout, EvaluatorLayout, etc.
5. `features/mis/` — first feature to migrate (already partially done)
6. `features/evaluator/` — core marking feature
7. `features/scanner/` — scanning feature
8. `features/admin/` — user management, jobs
9. Remaining roles: qualitycheck, head, reviewer, principal

---

*Generated for: iOS Suryakant On-Screen Marking Frontend*
*Stack: React 18 + Vite 5 + RTK + TanStack Query v5 + Tailwind CSS v3*
