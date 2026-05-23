# CI Info Backend - Plataforma de Gestión Institucional

Backend profesional construido con **NestJS**, **PostgreSQL** y **Prisma ORM** para una plataforma moderna de gestión de comunicaciones y administración de datos para oficinas universitarias e institucionales.

## 🏗️ Arquitectura

```
src/
├── main.ts                      # Punto de entrada de la aplicación
├── app.module.ts               # Módulo raíz
├── common/
│   ├── decorators/             # Decoradores personalizados
│   │   ├── current-user.decorator.ts
│   │   └── roles.decorator.ts
│   ├── guards/                 # Guards para protección de rutas
│   │   ├── jwt.guard.ts
│   │   └── roles.guard.ts
│   ├── prisma/                 # Integración Prisma
│   │   ├── prisma.module.ts
│   │   └── prisma.service.ts
│   └── types/
│       └── user-payload.type.ts
├── modules/
│   ├── auth/                   # Módulo de autenticación
│   │   ├── strategies/
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   ├── auth.module.ts
│   │   └── dto/
│   ├── users/                  # Módulo de gestión de usuarios
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   ├── users.module.ts
│   │   └── dto/
│   ├── tasks/                  # Módulo de tareas
│   │   ├── tasks.controller.ts
│   │   ├── tasks.service.ts
│   │   ├── tasks.module.ts
│   │   └── dto/
│   ├── publications/           # Módulo de publicaciones
│   │   ├── publications.controller.ts
│   │   ├── publications.service.ts
│   │   ├── publications.module.ts
│   │   └── dto/
│   ├── notifications/          # Módulo de notificaciones
│   │   ├── notifications.controller.ts
│   │   ├── notifications.service.ts
│   │   ├── notifications.module.ts
│   │   └── dto/
│   └── health/                 # Health checks
│       ├── health.controller.ts
│       └── health.module.ts
├── prisma/
│   ├── schema.prisma           # Schema de base de datos
│   └── seed.ts                 # Datos iniciales
```

## 🚀 Características

### ✅ Sistema de Autenticación
- **JWT (JSON Web Tokens)** para autenticación segura
- **Passport.js** para estrategias de autenticación
- Hashing de contraseñas con **bcrypt**
- Guards JWT para protección de rutas

### ✅ Gestión de Roles y Permisos
- **3 Roles principales**: Administrador, Encargado, Estudiante
- **Roles Guard** para control de acceso basado en roles
- Permisos específicos por rol

### ✅ Módulos Funcionales
1. **Autenticación**: Login, Registro, Cambio de contraseña
2. **Usuarios**: CRUD completo, gestión de roles, activación/desactivación
3. **Tareas**: Gestión completa con estados, prioridades, comentarios y asignaciones
4. **Publicaciones**: Comunicados, noticias, eventos con publicación y archivos adjuntos
5. **Notificaciones**: Sistema de notificaciones para usuarios

### ✅ Base de Datos
- **PostgreSQL** para persistencia de datos
- **Prisma ORM** para manejo de base de datos
- Relaciones normalizadas
- Migrations automáticas

## 📋 Requisitos Previos

- **Node.js** >= 18
- **npm** o **yarn**
- **PostgreSQL** >= 12
- **Docker** (opcional, para ejecutar PostgreSQL en contenedor)

## 🔧 Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd backend
```

### 2. Instalar dependencias

```bash
npm install
```

### 3. Configurar variables de entorno

Crear archivo `.env` basado en `.env.example`:

```bash
cp .env.example .env
```

Editar `.env` con tus valores:

```env
# Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/ci_info

# JWT
JWT_SECRET=tu-clave-secreta-super-segura
JWT_EXPIRATION=7d

# Server
PORT=3001
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:3000
```

### 4. Iniciar PostgreSQL (Docker)

```bash
docker-compose up -d
```

Esto levantará:
- **PostgreSQL** en puerto 5432
- **pgAdmin** en puerto 5050 (usuario: admin@pgadmin.com, contraseña: admin)

### 5. Ejecutar migraciones y seed

```bash
# Generar cliente Prisma
npm run prisma:generate

# Ejecutar migraciones
npm run prisma:migrate

# Poblar base de datos con datos iniciales
npm run prisma:seed
```

### 6. Iniciar el servidor

**Modo desarrollo:**
```bash
npm run start:dev
```

**Modo producción:**
```bash
npm run build
npm run start:prod
```

## 📊 Credenciales Iniciales (después del seed)

| Rol | Email | Contraseña |
|-----|-------|-----------|
| Administrador | admin@ciinfo.com | Admin@123456 |
| Encargado | encargado@ciinfo.com | Encargado@123456 |
| Estudiante | estudiante1@ciinfo.com | Estudiante@123456 |

## 📡 API Endpoints

### Autenticación
```
POST   /auth/login              # Login
POST   /auth/register           # Registro
POST   /auth/change-password    # Cambiar contraseña
GET    /auth/me                 # Obtener usuario actual
```

### Usuarios
```
GET    /users                   # Listar usuarios (paginado)
GET    /users/:id              # Obtener usuario
GET    /users/role/:role       # Obtener usuarios por rol
POST   /users                   # Crear usuario (Admin)
PATCH  /users/:id              # Actualizar usuario (Admin)
PATCH  /users/:id/role         # Actualizar rol (Admin)
PATCH  /users/:id/toggle-active # Activar/Desactivar (Admin)
DELETE /users/:id              # Eliminar usuario (Admin)
```

### Tareas
```
GET    /tasks                   # Listar tareas
GET    /tasks/:id              # Obtener tarea
GET    /tasks/my-tasks         # Mis tareas asignadas
GET    /tasks/user/:userId     # Tareas de un usuario
GET    /tasks/tags             # Obtener todas las etiquetas
POST   /tasks                   # Crear tarea (Admin/Encargado)
POST   /tasks/tags             # Crear etiqueta (Admin/Encargado)
PATCH  /tasks/:id              # Actualizar tarea (Admin/Encargado)
DELETE /tasks/:id              # Eliminar tarea (Admin/Encargado)
POST   /tasks/:id/comments     # Añadir comentario
GET    /tasks/:id/comments     # Obtener comentarios
POST   /tasks/:id/assign       # Asignar usuario (Admin/Encargado)
DELETE /tasks/:taskId/assign/:userId # Desasignar usuario
```

### Publicaciones
```
GET    /publications            # Listar publicaciones
GET    /publications/published  # Listar publicaciones publicadas
GET    /publications/:id        # Obtener publicación
GET    /publications/categories # Obtener categorías
POST   /publications            # Crear publicación (Admin/Encargado)
PATCH  /publications/:id        # Actualizar publicación (Admin/Encargado)
DELETE /publications/:id        # Eliminar publicación (Admin/Encargado)
POST   /publications/:id/publish    # Publicar
POST   /publications/:id/unpublish  # Despublicar
POST   /publications/:id/attachments        # Añadir archivo
DELETE /publications/attachments/:id # Eliminar archivo
```

### Notificaciones
```
GET    /notifications           # Mis notificaciones
GET    /notifications/unread    # Notificaciones sin leer
POST   /notifications/:id/read  # Marcar como leída
POST   /notifications/mark-all-read # Marcar todas como leídas
DELETE /notifications/:id       # Eliminar notificación
```

### Health
```
GET    /health                  # Estado del servidor
GET    /health/ready            # Servidor listo
```

## 🔐 Seguridad

- ✅ Autenticación JWT
- ✅ Hashing de contraseñas con bcrypt
- ✅ CORS configurado
- ✅ Validación de DTOs con class-validator
- ✅ Guards de roles
- ✅ Control de acceso granular

## 📦 Dependencias Principales

```json
{
  "@nestjs/common": "^10.2.10",
  "@nestjs/core": "^10.2.10",
  "@nestjs/jwt": "^11.0.0",
  "@nestjs/passport": "^10.0.3",
  "@prisma/client": "^5.6.0",
  "bcrypt": "^5.1.1",
  "class-validator": "^0.14.0",
  "passport-jwt": "^4.0.1"
}
```

## 📝 Scripts Disponibles

```bash
# Desarrollo
npm run start:dev           # Iniciar en modo watch
npm run start:debug        # Iniciar en modo debug

# Producción
npm run build              # Compilar TypeScript
npm run start:prod         # Iniciar servidor compilado

# Testing
npm run test              # Ejecutar tests
npm run test:watch       # Tests en modo watch
npm run test:cov         # Coverage de tests
npm run test:e2e         # Tests end-to-end

# Prisma
npm run prisma:generate  # Generar cliente Prisma
npm run prisma:migrate   # Ejecutar migraciones
npm run prisma:studio    # Abrir Prisma Studio
npm run prisma:seed      # Ejecutar seed

# Calidad de código
npm run lint             # Ejecutar ESLint
npm run format           # Formatear código con Prettier
```

## 🗄️ Schema de Base de Datos

### Tablas Principales

- **User**: Usuarios del sistema
- **Task**: Tareas con estados y prioridades
- **TaskAssignment**: Asignaciones de tareas a usuarios
- **TaskComment**: Comentarios en tareas
- **TaskTag**: Etiquetas para organizar tareas
- **Publication**: Comunicados, noticias, eventos
- **Attachment**: Archivos adjuntos en publicaciones
- **Notification**: Notificaciones del sistema
- **SystemSetting**: Configuraciones globales

## 🚨 Guía de Errores Comunes

### Error: "Database connection failed"
- Verificar que PostgreSQL esté corriendo
- Verificar `DATABASE_URL` en `.env`

### Error: "Prisma client not generated"
```bash
npm run prisma:generate
```

### Error: "JWT expired"
- Token JWT expiró, hacer login nuevamente

### Error: "Forbidden - insufficient permissions"
- Usuario sin permisos para esa acción
- Verificar rol del usuario

## 📚 Recursos Adicionales

- [NestJS Docs](https://docs.nestjs.com)
- [Prisma Docs](https://www.prisma.io/docs)
- [JWT.io](https://jwt.io)
- [PostgreSQL Docs](https://www.postgresql.org/docs)

## 🤝 Estructura de Commits

```
feat: nueva funcionalidad
fix: corrección de bug
docs: cambios de documentación
style: cambios de formato
refactor: refactorización de código
test: añadir tests
chore: cambios de configuración
```

## 📄 Licencia

Licencia UNLICENSED - Proyecto privado

## 📞 Soporte

Para problemas o sugerencias, contactar al equipo de desarrollo.

---

**Última actualización**: Enero 2025
**Versión**: 1.0.0
