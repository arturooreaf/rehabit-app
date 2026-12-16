# 0001 · El JWT se guarda en `localStorage`

**Fecha:** 2026-12-03 · **Estado:** sustituida por [0002](0002-token-en-memoria.md) el 2026-12-16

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
- **Actualización (2026-12-15):** la sesión en el front se vuelve más robusta:
  - solo `src/shared/auth/token-storage.ts` lee y escribe la clave del token; el store de Zustand se suscribe a sus cambios;
  - cada login o logout abre una nueva "época" de sesión: un refresh que termina después de un logout no vuelve a guardar el token;
  - entre pestañas, el refresh se hace con `navigator.locks` (una pestaña cada vez) y el evento `storage` lleva el login y el logout a las demás;
  - sin token no se envía `Authorization`;
  - `shared/` no conoce las rutas: si la sesión no se puede renovar, borra el token y avisa a la app (`setUnauthorizedHandler`), que vacía los stores y lleva al login recordando la página de origen;
  - al cargar sin token guardado, se intenta una vez recuperar la sesión con la cookie antes de mandar al login.
- **Mejora futura:** guardar el access solo en memoria y pedirlo con `/auth/refresh` al arrancar, ahora que el refresh sobrevive a la recarga.
