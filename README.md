# Sistema “Estoy Ocupado/Disponible” con OAuth, JWT y Socket.io

---

## Resumen

Este proyecto implementa un sistema interactivo de gestión de estados de usuarios, donde cada persona puede cambiar su estado a "Ocupado" o "Disponible" y ver en tiempo real el estado de otros usuarios conectados.  
El sistema combina varias tecnologías modernas:  

- **OAuth 2.0** con Google para autenticación de usuarios.  
- **JSON Web Tokens (JWT)** para gestión segura de sesiones y protección de rutas.  
- **Socket.io** para comunicación en tiempo real entre todos los usuarios conectados.  

El proyecto está diseñado como un ejercicio práctico de integración de backend y frontend, siguiendo buenas prácticas de desarrollo web y despliegue en la nube.

---

## Introducción

En la actualidad, las aplicaciones web colaborativas requieren interacciones en tiempo real y autenticación confiable. El presente sistema surge como solución educativa para demostrar cómo integrar múltiples servicios en una plataforma funcional:  

1. **Autenticación segura** mediante OAuth 2.0 con Google, evitando la gestión directa de contraseñas.  
2. **Gestión de sesiones** con JWT, permitiendo que solo usuarios autenticados puedan interactuar con el sistema.  
3. **Comunicación en tiempo real** usando Socket.io, logrando una experiencia colaborativa instantánea.  

El proyecto combina estas tecnologías para lograr un flujo de usuario intuitivo: iniciar sesión, cambiar estado y visualizar los cambios de todos los usuarios conectados al instante.

---

## Marco Teórico

### OAuth 2.0

OAuth 2.0 es un estándar abierto para autorización, ampliamente usado para permitir que aplicaciones web accedan a información de usuarios en servicios externos sin exponer sus credenciales.  
En este proyecto, se utiliza **Google OAuth** para autenticar usuarios. El flujo básico es:

1. El usuario es redirigido al portal de Google.  
2. Google solicita permisos y confirma la identidad del usuario.  
3. Google devuelve un **code** a nuestra aplicación.  
4. La app intercambia ese code por un **token de acceso** y obtiene información básica del usuario (nombre, correo, foto).  

**Figura 1: Flujo de OAuth 2.0**

![Figura 1: Flujo OAuth](https://imgur.com/RZVpVIM.png)

---

### JSON Web Tokens (JWT)

Los JWT son tokens compactos que permiten transmitir información de forma segura entre cliente y servidor.  
Se componen de:

- **Header**: indica el tipo de token y algoritmo de firma.  
- **Payload**: contiene los datos del usuario (ej. ID, nombre).  
- **Signature**: garantiza la integridad del token.  

En este proyecto, después de autenticar al usuario con Google, se genera un JWT que se envía al cliente y se verifica en cada solicitud a rutas protegidas.

**Figura 2: Estructura de un JWT**

![Figura 2: JWT](https://imgur.com/b8gTp5z.png)

---

### Socket.io

Socket.io permite la comunicación bidireccional en tiempo real entre cliente y servidor mediante WebSockets.  
En nuestro sistema:

- El cliente emite un evento `estado:cambiar` cuando modifica su estado.  
- El servidor actualiza la información y emite `estado:actualizado` a todos los clientes conectados.  
- Todos los usuarios ven los cambios instantáneamente.

**Figura 3: Esquema de comunicación con Socket.io**

![Figura 3: Socket.io](https://imgur.com/TzvBYwM.png)

---

## Descripción del Procedimiento

1. **Configuración del proyecto**  
   - Clonación del repositorio base.  
   - Instalación de dependencias:  
     ```bash
     npm install
     ```
   - Creación del archivo `.env` con variables: `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `JWT_SECRET`, `BASE_URL`.  

2. **Implementación de OAuth 2.0**  
   - Rutas `/auth/google` y `/auth/google/callback` en Express.  
   - Redirección al login de Google y recepción del perfil del usuario.  
   - Generación de JWT al recibir la información del usuario.

**Figura 4: Código de rutas OAuth**

![Figura 4: Código OAuth](https://imgur.com/FFnXjvz.png)

3. **Protección de rutas con JWT**  
   - Middleware de verificación de token.  
   - Ruta `/api/profile` accesible solo para usuarios autenticados.

**Figura 5: Middleware JWT**

![Figura 5: Código JWT](https://imgur.com/izfz6Jk.png)

4. **Implementación de Socket.io**  
   - Configuración del servidor y cliente.  
   - Eventos `estado:cambiar` y `estado:actualizado` para actualizar el estado en tiempo real.

**Figura 6: Código Socket.io**

![Figura 6: Socket.io](https://imgur.com/UZL3yZM.png)

5. **Frontend**  
   - Login con Google con diseño moderno.  
   - Cambio de estado mediante botón intuitivo.  
   - Visualización de usuarios conectados y sus estados.

**Figura 7: Pantalla de login**

![Figura 7: Login](https://imgur.com/qY9HSQq.png)
![Figura 7: Login](https://imgur.com/555I8lM.png)
**Figura 8: Cambio de estado en tiempo real**

![Figura 8: Cambio de estado](https://imgur.com/2XZuNOL.png)

---

## Análisis de Resultados

Tras implementar todas las funcionalidades:

- El login con Google se realiza correctamente, autenticando al usuario y generando un JWT seguro.  
- El sistema permite cambiar el estado entre "Disponible" y "Ocupado".  
- Todos los usuarios conectados ven los cambios en tiempo real gracias a Socket.io.  
- La interfaz es intuitiva y agradable, con botones modernos y separaciones correctas.  

---

## Discusión

Durante el desarrollo se evidenció:

1. La importancia de la **autenticación externa** para evitar manejo de contraseñas y mejorar la seguridad.  
2. La eficiencia de **JWT** para mantener sesiones seguras y verificar usuarios en rutas protegidas.  
3. La potencia de **Socket.io** para implementar comunicación en tiempo real sin complicaciones.  

Se notó que la correcta separación visual y los efectos en los botones mejoran la experiencia del usuario, evitando confusión y sobrecarga visual.

---

## Conclusiones

1. La integración de OAuth 2.0 con Google permite un inicio de sesión rápido y seguro, eliminando la necesidad de manejar contraseñas directamente.  
2. JWT es una herramienta eficiente y segura para proteger rutas y mantener la información de sesión de manera confiable.  
3. Socket.io facilita la implementación de interacciones en tiempo real, permitiendo que todos los usuarios vean los cambios de estado al instante, mejorando la experiencia colaborativa.  

---

**Autor:** Jhonson Benigno Mendoza Jaramillo  
**Fecha:** 2025  
**Curso:** Aplicaciones Distribuidas
