# 0002 · El access token vive solo en memoria

**Fecha:** 2026-12-16 · **Estado:** aceptada · **Sustituye a:** [0001](0001-jwt-en-localstorage.md)

## Contexto

El ADR 0001 guardó el access token en `localStorage` porque, en memoria, la sesión se perdía al recargar y la API todavía no tenía refresh.

Ahora la API emite un refresh token rotatorio en una cookie `httpOnly` (`POST /auth/refresh`), y el front ya restaura la sesión con él al cargar. El motivo de `localStorage` ha desaparecido. Lo que queda es su riesgo: cualquier script que se ejecute en la página (XSS) puede leer `localStorage` y llevarse el token.

## Decisión

- El access token se guarda **solo en memoria**, en una variable del módulo `src/shared/auth/token-storage.ts`. Nunca en `localStorage` ni en `sessionStorage`.
- **Al cargar la página**, la sesión se restaura una vez con `POST /auth/refresh`; la cookie viaja sola.
- **Entre pestañas**, un `BroadcastChannel("rehabit-auth")` avisa de `login` y `logout`. **Nunca manda el token**:
  - `logout` en una pestaña → las demás borran su token y vuelven al login;
  - `login` en una pestaña → las que no tienen sesión piden su propio token con la cookie.
- **Login, logout y refresh** se hacen en fila entre pestañas con el lock `rehabit-auth` (`navigator.locks`, en `src/shared/auth/auth-lock.ts`). Así, un refresh de una sesión vieja no puede pisar la cookie de un login nuevo.
- Se mantienen las reglas del 0001: un único `fetch` que añade `Authorization: Bearer`, nunca `dangerouslySetInnerHTML` y nunca registrar el token.

## Alternativas

| Opción                                                                   | Por qué no                                                                         |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------- |
| Seguir en `localStorage`                                                 | El motivo (sobrevivir a la recarga) ya no existe, y un XSS puede llevarse el token |
| Mandar el token a las otras pestañas con `BroadcastChannel`              | Expande el token sin necesidad: cada pestaña puede pedir el suyo con la cookie     |
| BFF (el servidor guarda los tokens y el navegador solo tiene una cookie) | Lo más seguro, pero desproporcionado para el tamaño del proyecto                   |

## Consecuencias

- Un XSS ya no puede llevarse un token que sobreviva a cerrar la página. Con la página abierta, sí podría usar la API: por eso siguen haciendo falta una CSP y no pintar HTML sin escapar.
- Cada carga de página hace una llamada a `POST /auth/refresh` antes de enseñar una ruta protegida.
- Cada pestaña tiene su propio access token. Todas comparten la misma sesión (la cookie), así que cerrar sesión en una la cierra en todas.
- La cookie de refresh tiene que llegar en el contexto del front. Con front y API en dominios distintos, Safari la trata como de terceros y la bloquea: el despliegue tiene que poner los dos en el mismo sitio (`app.<dominio>` y `api.<dominio>`).
- Pendiente: que un fallo de red al renovar no cierre la sesión (hoy cuenta como sesión terminada) y un tiempo máximo de espera para el refresh.
