# 🌿 EcoHome Store - Sistema Multiplataforma Completo

Solución multiplataforma integral para la gestión de productos ecológicos y soporte al cliente en tiempo real. Este proyecto implementa una arquitectura desacoplada compuesta por un servidor backend en Node.js/Express con almacenamiento PostgreSQL, una interfaz web interactiva en React (Vite) y una aplicación móvil nativa compilada en Flutter para Android.

---

## 🚀 Novedades y Historial de Cambios Relevantes

Se realizaron optimizaciones clave en el entorno de desarrollo y compilación del proyecto:

* **Normalización de Rutas del Sistema:** Se eliminaron acentos y caracteres especiales de la ruta principal del proyecto para garantizar la compatibilidad con el compilador AOT (*Ahead-Of-Time*) de Dart.
* **Alineación de Compatibilidad JVM/Kotlin:** Se configuró explícitamente el entorno de compilación nativo en Gradle a **Java 17 / JVM Target 17** en el archivo `build.gradle.kts` para resolver incompatibilidades de versiones entre Java y Kotlin.
* **Persistencia de Mensajería:** Se implementó la transmisión del historial de los últimos mensajes del chat vía WebSockets utilizando Socket.IO al momento de establecer la conexión.
* **Generación Exitosa del APK Release:** Compilación nativa para Android libre de errores de snapshot.

---

## 📂 Arquitectura Organizativa del Repositorio

Los archivos del proyecto están distribuidos de forma limpia y modular en la raíz (`EcoHome-Store`):

```text
EcoHome-Store/
├── backend/                  # Servidor API REST + WebSockets (Node.js & Express)
│   ├── index.js              # Archivo principal (Endpoints REST, JWT y Socket.IO)
│   ├── package.json          # Dependencias del servidor (express, pg, socket.io, etc.)
│   └── .env.example          # Plantilla de variables de entorno para PostgreSQL
├── web-react/                # Cliente Frontend Web (React + Vite)
│   ├── src/
│   │   ├── App.jsx           # Interfaz principal de catálogo, autenticación y chat
│   │   └── main.jsx          # Punto de entrada de React
│   ├── package.json          # Dependencias frontend (react, socket.io-client, axios)
│   └── index.html            # Plantilla HTML base
├── mobile-flutter/           # Cliente Móvil (Flutter)
│   ├── lib/                  # Código fuente Dart de la aplicación móvil
│   ├── android/              # Configuración nativa Android y build.gradle.kts
│   │   └── app/build.gradle.kts # Configuración de JVM Target 17
│   ├── build/app/outputs/flutter-apk/
│   │   └── app-release.apk   # 📍 UBICACIÓN EXACTA DEL APK COMPILADO (48.7 MB)
│   └── pubspec.yaml          # Gestor de dependencias de Flutter
├── db/                       # Scripts de la Base de Datos PostgreSQL
│   ├── init.sql              # Creación de tablas, UUIDs y restricciones CHECK
│   └── seed.sql              # Inserción de usuarios de prueba y catálogo inicial
└── README.md                 # Documentación técnica y manual del proyecto    
```
----
## 🔑 Credenciales de Prueba (Autenticación JWT)

La base de datos cuenta con dos roles configurados para pruebas (`db/seed.sql`):

| Rol           | Correo Electrónico | Contraseña   | Permisos                                 |
| ------------- | ------------------ | ------------ | ---------------------------------------- |
| Administrador | admin@ecohome.com  | password123! | Creación de productos y gestión total    |
| Cliente       | user@ecohome.com   | password123! | Visualización de catálogo y uso del chat |

## ⚙️ Instrucciones de Ejecución Paso a Paso

Sigue este orden secuencial para ejecutar todos los componentes del sistema:

### 1\. Base de Datos (PostgreSQL)

1.  Abre ****pgAdmin 4**** (o la consola `psql`) y crea una base de datos vacía llamada `ecohome_db`.
2.  Abre y ejecuta el archivo **`**db/init.sql**`** para construir la estructura de tablas (`users`, `products`, `messages`).
3.  Abre y ejecuta el archivo **`**db/seed.sql**`** para insertar los usuarios y productos de prueba.

### 2\. Backend (Servidor Node.js + Express)

1.  Abre una terminal y navega a la carpeta del backend:  
    Bash
    
    cd backend  
    
2.  Crea un archivo `.env` tomando como base `.env.example`:  
    Fragmento de código
    
    PORT=3000  
    JWT\_SECRET=secreto\_ecohome\_jwt\_2026  
    DB\_USER=postgres  
    DB\_HOST=localhost  
    DB\_NAME=ecohome\_db  
    DB\_PASSWORD=tu\_contraseña\_postgres  
    DB\_PORT=5432  
    
3.  Instala dependencias e inicia el servidor:  
    Bash
    
    npm install  
    node index.js  
    
    __El servidor iniciará la escucha en__ _`_http://localhost:3000_`___.__

### 3\. Frontend Web (React + Vite)

1.  Abre una segunda terminal y entra a la carpeta web:  
    Bash
    
    cd web-react  
    
2.  Instala los paquetes y ejecuta el servidor de desarrollo:  
    Bash
    
    npm install  
    npm run dev  
    
3.  Abre tu navegador e ingresa a `http://localhost:5173`.

### 4\. Aplicación Móvil (Flutter)

1.  Abre una tercera terminal e ingresa a la carpeta del proyecto móvil:  
    Bash
    
    cd mobile-flutter  
    
2.  Descarga las dependencias:  
    Bash
    
    flutter pub get  
    
3.  ****Para ejecutar en emulador/dispositivo:****  
    Bash
    
    flutter run  
    
4.  ****Para generar el archivo instalable APK Release:****  
    Bash
    
    flutter build apk --release  
    

## 📱 ¿Dónde encontrar el ejecutable APK compilado?

El ejecutable listo para instalar en cualquier dispositivo Android se encuentra en la siguiente ruta relativa:

📂 **`**mobile-flutter/build/app/outputs/flutter-apk/app-release.apk**`**

O puedes abrir la carpeta directamente desde la terminal de Windows con el comando:

PowerShell

explorer mobile-flutter\\build\\app\\outputs\\flutter-apk  

## 🛠️ Solución de Problemas Frecuentes (Troubleshooting)

Si encuentras algún percance durante la ejecución o compilación, aplica estas soluciones rápidas:

-   ****Error**** **`**AOT snapshotter exited with code 255**`** ****al compilar Flutter:****
-   -   ****Causa:**** La ruta donde está guardado el proyecto contiene tildes, espacios o caracteres especiales.
    -   ****Solución:**** Asegúrate de que toda la ruta a la carpeta del proyecto no tenga caracteres especiales (ejemplo válido: `C:\proyectos\EcoHome-Store`).
-   ****Error**** **`**Inconsistent JVM Target Compatibility**`** ****(Java 11 vs 17):****
-   -   ****Causa:**** Conflicto de versiones entre el compilador de Java y Kotlin.
    -   ****Solución:**** Revisa que el archivo `mobile-flutter/android/app/build.gradle.kts` tenga configurado `JavaVersion.VERSION_17` tanto en `compileOptions` como en `compilerOptions`.
-   ****Error de conexión a la base de datos PostgreSQL:****
-   -   ****Causa:**** Credenciales incorrectas en el archivo `.env`.
    -   ****Solución:**** Revisa que el usuario, clave y puerto en `backend/.env` coincidan exactamente con la configuración local de tu PostgreSQL.
-   ****El chat de Socket.IO no reconecta:****
-   -   ****Causa:**** El backend no se encuentra activo antes de iniciar el cliente.
    -   ****Solución:**** Asegúrate de arrancar primero el servidor Node.js (`node index.js`) y luego la interfaz Web o Móvil.
---
## 📋 Prerrequisitos del Sistema

Antes de clonar y ejecutar el proyecto, asegúrate de tener instalado el siguiente software en tu equipo:

* **Git:** (v2.x o superior) para clonar el repositorio.
* **Node.js:** (v18.x o v20.x LTS) y **npm** (v9.x o superior).
* **PostgreSQL:** (v14.x o superior) y **pgAdmin 4** para la gestión de la base de datos.
* **Flutter SDK:** (v3.x o superior) con Android Studio / Android SDK configurado para emulador o dispositivo físico.
* **Java Development Kit (JDK):** Versión 17 (requerida para la compilación de Android en Gradle 9).

---

## 📥 Paso 0: Clonar el Repositorio desde GitHub

1. Abre la terminal (PowerShell, CMD o Git Bash) en la carpeta donde deseas guardar el proyecto.
2. Ejecuta el comando de clonación:
   ```bash
   git clone [https://github.com/ervin8/EcoHome-Store.git](https://github.com/ervin8/EcoHome-Store.git)

---
### Entra a la carpeta principal del proyecto:

```
cd EcoHome-Store
```
---

Puedes pegar este bloque justo después de la sección **`## 🔑 Credenciales de Prueba`** y antes de **`## ⚙️ Instrucciones de Ejecución Paso a Paso`** para que la guía siga un orden lógico completo desde la descarga inicial.
