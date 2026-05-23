# 🔗 Integración Frontend-Backend

## 📡 Comunicación Frontend ↔ Backend

### Base URL
```
Desarrollo: http://localhost:3001
Producción: https://api.ciinfo.com (ejemplo)
```

---

## 🔐 Autenticación en Frontend

### 1. Login
```javascript
// JavaScript/Fetch Example
async function login(email, password) {
  const response = await fetch('http://localhost:3001/auth/login', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email, password }),
  });

  if (!response.ok) throw new Error('Login failed');

  const { accessToken, user } = await response.json();
  
  // Guardar token
  localStorage.setItem('token', accessToken);
  localStorage.setItem('user', JSON.stringify(user));
  
  return { accessToken, user };
}
```

### 2. Guardar Token
```javascript
// Persistir en localStorage
localStorage.setItem('token', accessToken);

// O en sessionStorage (más seguro, se borra al cerrar navegador)
sessionStorage.setItem('token', accessToken);
```

### 3. Usar Token en Requests
```javascript
// Todas las requests autenticadas deben incluir el token
const headers = {
  'Content-Type': 'application/json',
  'Authorization': `Bearer ${localStorage.getItem('token')}`
};

fetch('http://localhost:3001/users', { headers });
```

---

## 🛡️ HTTP Interceptor (Next.js)

### Ejemplo con Axios
```typescript
// lib/axios.ts
import axios from 'axios';

const api = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001',
});

// Interceptor para agregar token
api.interceptors.request.use((config) => {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Interceptor para manejar errores
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expiró, hacer logout
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export default api;
```

### En componentes Next.js
```typescript
'use client';

import api from '@/lib/axios';
import { useEffect, useState } from 'react';

export default function UsersList() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/users')
      .then(res => setUsers(res.data.data))
      .catch(err => console.error(err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <p>Cargando...</p>;

  return (
    <div>
      {users.map(user => (
        <div key={user.id}>
          <h3>{user.firstName} {user.lastName}</h3>
          <p>{user.email}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## 📝 Estructura de Datos

### Usuario
```typescript
interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'ADMIN' | 'ENCARGADO' | 'ESTUDIANTE';
  avatar?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}
```

### Tarea
```typescript
interface Task {
  id: string;
  title: string;
  description?: string;
  status: 'PENDIENTE' | 'EN_PROGRESO' | 'COMPLETADO' | 'CANCELADO';
  priority: 'BAJA' | 'MEDIA' | 'ALTA' | 'URGENTE';
  dueDate?: string;
  creator: User;
  assignments: TaskAssignment[];
  comments: TaskComment[];
  tags: TaskTag[];
  createdAt: string;
  updatedAt: string;
}
```

### Publicación
```typescript
interface Publication {
  id: string;
  title: string;
  content: string;
  excerpt?: string;
  category: string;
  author: User;
  isPublished: boolean;
  publishedAt?: string;
  attachments: Attachment[];
  createdAt: string;
  updatedAt: string;
}
```

### Notificación
```typescript
interface Notification {
  id: string;
  title: string;
  message: string;
  type: 'task' | 'publication' | 'system';
  isRead: boolean;
  relatedId?: string;
  createdAt: string;
}
```

---

## 🎯 Operaciones Comunes

### Login
```typescript
// POST /auth/login
const login = async (email: string, password: string) => {
  return api.post('/auth/login', { email, password });
};
```

### Obtener Usuario Actual
```typescript
// GET /auth/me
const getCurrentUser = async () => {
  return api.get('/auth/me');
};
```

### Listar Tareas
```typescript
// GET /tasks?page=1&limit=10&status=EN_PROGRESO
const getTasks = async (page = 1, status?: string) => {
  return api.get('/tasks', {
    params: { page, limit: 10, status }
  });
};
```

### Crear Tarea
```typescript
// POST /tasks
const createTask = async (data: CreateTaskDto) => {
  return api.post('/tasks', data);
};
```

### Actualizar Tarea
```typescript
// PATCH /tasks/:id
const updateTask = async (id: string, data: UpdateTaskDto) => {
  return api.patch(`/tasks/${id}`, data);
};
```

### Asignar Usuario a Tarea
```typescript
// POST /tasks/:id/assign
const assignTaskToUser = async (taskId: string, userId: string) => {
  return api.post(`/tasks/${taskId}/assign`, { userId });
};
```

### Obtener Publicaciones
```typescript
// GET /publications/published?page=1&limit=10
const getPublications = async (page = 1) => {
  return api.get('/publications/published', {
    params: { page, limit: 10 }
  });
};
```

### Obtener Notificaciones
```typescript
// GET /notifications
const getNotifications = async () => {
  return api.get('/notifications');
};
```

### Marcar Notificación como Leída
```typescript
// POST /notifications/:id/read
const markNotificationAsRead = async (id: string) => {
  return api.post(`/notifications/${id}/read`);
};
```

---

## ⚠️ Manejo de Errores

```typescript
try {
  const response = await api.get('/users');
  // Usar response.data
} catch (error) {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 401) {
      // No autorizado - redirigir a login
    } else if (error.response?.status === 403) {
      // Permitido pero sin permisos
    } else if (error.response?.status === 404) {
      // Recurso no encontrado
    } else if (error.response?.status === 409) {
      // Conflicto (ej: usuario duplicado)
    }
  }
}
```

---

## 🔄 Estado Global (Context API / Zustand)

### Con Context API
```typescript
// context/AuthContext.tsx
'use client';

import { createContext, useState, useEffect } from 'react';
import { User } from '@/types';

export const AuthContext = createContext<any>(null);

export function AuthProvider({ children }: any) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Verificar si hay sesión activa
    const token = localStorage.getItem('token');
    if (token) {
      checkSession();
    } else {
      setLoading(false);
    }
  }, []);

  const checkSession = async () => {
    try {
      const { data } = await api.get('/auth/me');
      setUser(data.user);
    } catch (error) {
      localStorage.removeItem('token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    const { data } = await api.post('/auth/login', { email, password });
    localStorage.setItem('token', data.accessToken);
    setUser(data.user);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
```

### En componentes
```typescript
'use client';

import { useContext } from 'react';
import { AuthContext } from '@/context/AuthContext';

export default function Dashboard() {
  const { user, loading } = useContext(AuthContext);

  if (loading) return <p>Cargando...</p>;
  if (!user) return <p>No autenticado</p>;

  return <h1>Bienvenido {user.firstName}!</h1>;
}
```

---

## 🛣️ Rutas Protegidas

### Middleware de Autenticación
```typescript
// middleware.ts (Next.js 13+)
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const token = request.cookies.get('token')?.value;

  // Rutas protegidas
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    if (!token) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/dashboard/:path*', '/admin/:path*'],
};
```

---

## 🔔 WebSockets (Opcional - Futuro)

Para notificaciones en tiempo real, considera Socket.io:

```typescript
// Backend: app.module.ts
import { WebSocketGateway, WebSocketServer } from '@nestjs/websockets';

@WebSocketGateway()
export class NotificationsGateway {
  @WebSocketServer()
  server: any;

  handleNotification(data: any) {
    this.server.emit('notification', data);
  }
}
```

```typescript
// Frontend: useEffect
import { io } from 'socket.io-client';

useEffect(() => {
  const socket = io('http://localhost:3001', {
    auth: { token: localStorage.getItem('token') }
  });

  socket.on('notification', (data) => {
    console.log('Nueva notificación:', data);
  });

  return () => socket.disconnect();
}, []);
```

---

## 📤 Upload de Archivos

### Backend
```typescript
// tasks.controller.ts
import { FileInterceptor } from '@nestjs/platform-express';

@Post('upload')
@UseInterceptors(FileInterceptor('file'))
async uploadFile(@UploadedFile() file: Express.Multer.File) {
  // Procesar archivo
  return { url: `/uploads/${file.filename}` };
}
```

### Frontend
```typescript
const uploadFile = async (file: File) => {
  const formData = new FormData();
  formData.append('file', file);

  return api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};
```

---

## 🌍 Variables de Entorno Frontend

### .env.local
```
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_APP_NAME=CI Info
NEXT_PUBLIC_VERSION=1.0.0
```

---

## ✅ Checklist de Integración

- [ ] Backend corriendo en http://localhost:3001
- [ ] Frontend corriendo en http://localhost:3000
- [ ] CORS configurado correctamente
- [ ] Interceptor de HTTP configurado
- [ ] Contexto de autenticación implementado
- [ ] Rutas protegidas implementadas
- [ ] Manejo de errores implementado
- [ ] Tokens guardados y enviados correctamente
- [ ] Logout limpia localStorage
- [ ] Refresh de sesión funciona

---

**Próximo paso**: Crear el Frontend con Next.js

Ver: `../FRONTEND/README.md` (cuando esté listo)
