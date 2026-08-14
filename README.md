# 🏡 EcoHome Store - Sistema de Chat Interno y Autenticación Multiplataforma

Este repositorio contiene la solución web completa para la plataforma **EcoHome Store**, desarrollada dentro del marco de la Especialización en Optimización y Desarrollo Avanzado de Aplicaciones Multiplataforma. 

El proyecto integra un servidor backend en **Node.js/Express**, una base de datos relacional **PostgreSQL**, autenticación segura mediante **JWT** y hashing de contraseñas con **Bcryptjs**, mensajería bidireccional en tiempo real con **Socket.IO** y una interfaz interactiva desarrollada en **React** con **Vite**.

---

## 🏗️ Arquitectura del Proyecto

El repositorio está estructurado en un modelo desacoplado cliente-servidor:

* **`/Backend`**: Servidor API REST y WebSockets (Node.js, Express, Socket.IO, PostgreSQL via `pg`).
* **`/Frontend`**: Aplicación de página única (SPA) desarrollada con React y Vite.

---

## 🚀 Tecnologías Utilizadas

* **Entorno de Ejecución:** Node.js
* **Framework Backend:** Express.js
* **Base de Datos:** PostgreSQL
* **Comunicación en Tiempo Real:** Socket.IO (WebSockets)
* **Seguridad:** JSON Web Tokens (JWT) y Bcryptjs (Hashing de contraseñas)
* **Frontend:** React, Vite, HTML5, CSS3
---
---

## 📌 ¿Qué hay de nuevo en esta actualización?

En esta versión del proyecto se integraron mejoras clave en la seguridad, la experiencia de desarrollo y la estabilidad del sistema:

### 1. 🔐 Corrección en la Encriptación de Contraseñas (`bcryptjs`)
* **Qué se hizo:** Se estandarizó la forma en que las contraseñas se encriptan al registrar usuarios y se comparan durante el inicio de sesión (`/auth/login`).
* **Por qué se hizo:** Anteriormente existía una discrepancia entre el texto plano y el hash almacenado en la columna `password_hash` de PostgreSQL. Ahora la autenticación es 100% segura y funcional para todos los usuarios de prueba.

### 2. ⚡ Botones de Acceso Rápido para Pruebas (Entorno de Desarrollo)
* **Qué se hizo:** Se agregaron botones interactivos en la pantalla de inicio de sesión de la aplicación (`App.jsx`).
* **Por qué se hizo:** Permite autocompletar instantáneamente las credenciales de **Usuario 1 (Admin)** y **Usuario 2 (Cliente)** sin necesidad de escribirlas manualmente, facilitando la validación del sistema.

### 3. 💬 Validación de Chat Multiusuario en Tiempo Real
* **Qué se hizo:** Se verificó la conexión sincrónica mediante **Socket.IO** ejecutando la aplicación en dos navegadores en simultáneo (Ventana normal vs. Pestaña de Incógnito).
* **Resultado:** Los mensajes enviados por un usuario se reflejan de forma instantánea en la pantalla del otro usuario y se almacenan automáticamente en la base de datos PostgreSQL.

### 🛠️ 4. Limpieza y Unificación del Repositorio
* **Qué se hizo:** Se reestructuró el proyecto para unificar las carpetas `Backend` y `Frontend` en un solo flujo de trabajo de Git sin repositorios anidados.
---

## ⚙️ Configuración e Instalación
---
### 1. Clonar el repositorio
```bash
git clone [https://github.com/ervin8/ecohome-store.git](https://github.com/ervin8/ecohome-store.git)
cd ecohome-store
