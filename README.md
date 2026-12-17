# Cuatro D

Herramienta de práctica en español para trabajar con IA con criterio: **Delegar, Describir, Discernir y Diligencia**. La persona decide, comprueba y firma.

Basada en el *AI Fluency Framework* de Rick Dakan, Joseph Feller y Anthropic, publicado bajo [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es). Es una herramienta independiente; no es el curso oficial ni está afiliada a sus autores. Los textos adaptados del marco se comparten bajo la misma licencia (uso no comercial, con atribución).

## Cómo funciona

- Un caso a la vez, con cuatro pasos y una Guía.
- **Describir** arma un encargo copiable a partir de Producto, Proceso y Desempeño.
- **Discernir** exige al menos tres afirmaciones revisadas y tres puntajes. Una afirmación que falla bloquea la firma.
- **Diligencia** pide tres controles y muestra «No lo envíes» o «Puedes enviarlo con tu nombre».
- **Asistente:** un panel para hacer preguntas sobre el marco y el caso abierto. Orienta; no marca veredictos por la persona.

## Técnica

- React 19 + Vite. Las reglas de firma están en `src/caso.js` (`evaluar`).
- Los casos se guardan en `localStorage` y se sincronizan con Postgres (Neon) mediante `api/casos.js`, una función de Vercel.
- El asistente vive en `api/asistente.js`: usa el SDK de Anthropic contra Vercel AI Gateway (se autentica con el token OIDC del proyecto). Prueba Claude Opus, Sonnet y Haiku en ese orden y, si la cuenta no tiene crédito en AI Gateway, responde con un modelo gratuito. Tiene un máximo de 30 preguntas por navegador y 600 en total al día (tabla `consultas`), además del presupuesto mensual del proyecto en AI Gateway.
- No hay cuentas: cada navegador genera un identificador aleatorio («espacio»). El enlace personal (`/#e=<uuid>`) abre los mismos casos en otro dispositivo; quien lo tenga puede verlos.

```bash
npm install
npm run dev
```

`npm run dev` sirve solo la interfaz (sin `/api`), así que trabaja con el guardado local. La variable `DATABASE_URL` vive en Vercel. Esquema:

```sql
create table casos (
  espacio uuid not null,
  id text not null,
  datos jsonb not null,
  actualizado timestamptz not null default now(),
  primary key (espacio, id)
);
```
- «Mi ruta» (`src/Ruta.jsx`, `src/cv.js`, `api/perfil.js`): el navegador extrae el texto del CV (PDF, Word o texto), le quita correo, teléfono, RUT y enlaces, y lo envía a `api/perfil.js`, que devuelve un perfil y cinco pasos de práctica. El CV no se guarda; el perfil y la ruta quedan solo en el navegador. Cada análisis cuenta como tres preguntas del límite diario.
