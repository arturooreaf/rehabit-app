# 0001 · El JWT se guarda en `localStorage`

**Fecha:** 2026-12-03 · **Estado:** aceptada

## Contexto

Hasta ahora el token de acceso (JWT) vivía solo en memoria (Zustand), así que la sesión se perdía al recargar la página. La alternativa más segura (refresh token en una cookie `httpOnly` + `POST /auth/refresh`) necesita cambios en el back que aún no existen.

El responsable técnico ha pedido, como ejercicio, guardar el JWT en `localStorage`, hacer llamadas protegidas a la API y una UI sencilla con roles y permisos.

## Decisión

- El JWT se guarda en `localStorage` al iniciar sesión, se lee al arrancar la app y se borra al cerrar sesión.
- Todas las llamadas protegidas pasan por una única función de `fetch` que añade `Authorization: Bearer <token>`.
- Si la API responde 401 (token caducado o no válido), se borra el token y se vuelve al login.

## Alternativas

| Opción                             | Por qué no ahora                                                                               |
| ---------------------------------- | ---------------------------------------------------------------------------------------------- |
| Token solo en memoria              | La sesión se pierde al recargar                                                                |
| Refresh token en cookie `httpOnly` | Más seguro, pero necesita `POST /auth/refresh` y rotación en el back. Queda como mejora futura |
| `sessionStorage`                   | Mismo riesgo que `localStorage` y además se pierde al cerrar la pestaña                        |

## Consecuencias

- **Riesgo:** cualquier script que se ejecute en la página (XSS) puede leer el token.
- **Cómo se reduce:**
  - el token caduca pronto (15 minutos);
  - nunca `dangerouslySetInnerHTML` ni HTML sin escapar;
  - pocas dependencias y revisadas;
  - nunca `console.log` del token;
  - al recibir un 401, se borra.
- **Actualización (2026-12-14):** la API ya tiene sesiones revocables (refresh token rotatorio en una cookie `httpOnly`, `POST /auth/refresh` y `POST /auth/logout`). El front las usa:
  - el login, el refresh y el logout envían `credentials: "include"` para que viaje la cookie;
  - si una petición da 401, `request()` pide un access nuevo **una vez** y la repite; si no se puede renovar, al login;
  - dos refrescos a la vez comparten una sola llamada, porque la API rota el refresh y detectaría el segundo como reutilización;
  - el logout revoca la sesión también en la API.
- **Mejora futura:** guardar el access solo en memoria y pedirlo con `/auth/refresh` al arrancar, ahora que el refresh sobrevive a la recarga.
