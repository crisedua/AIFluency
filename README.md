# Con mi firma

Herramienta de práctica en español para profesionales que trabajan con IA. Enseña **el ciclo del encargo**, un método de Eduardo Escalante en cinco etapas: **Alcance, Encargo, Control, Firma y Cierre**. La persona decide, comprueba y firma.

El método y todos los textos son propios. Se apoyan en prácticas habituales de la gestión de proyectos (alcance, criterios de aceptación, control de calidad, acta de entrega, lecciones aprendidas).

## Cómo funciona

- Un caso a la vez, con cinco etapas y una Guía.
- **Alcance** define el entregable, la herramienta, el tipo de encargo, el nivel de riesgo y quién hace qué.
- **Encargo** arma un texto copiable con entregable, insumos y método, límites y criterios de aceptación.
- **Control** compara cada dato con las fuentes de la persona y evalúa cada criterio. El riesgo fija el mínimo (3 datos; 5 con riesgo alto, sin nada pendiente).
- **Firma** pide cuatro constancias y muestra «No lo envíes» o «Puedes enviarlo con tu nombre». Un dato incorrecto o un criterio incumplido bloquean la firma.
- **Cierre** guarda la lección aprendida, una plantilla del encargo y una ficha para el portafolio.
- **Mi ruta** analiza un CV y propone cinco casos de práctica del trabajo de la persona.
- **Asistente:** un panel para hacer preguntas sobre el método y el caso abierto. Orienta; no marca resultados por la persona.

## Técnica

- React 19 + Vite. Las reglas de firma están en `src/caso.js` (`evaluar`).
- Los casos se guardan en `localStorage` y se sincronizan con Postgres (Neon) mediante `api/casos.js`, una función de Vercel.
- El asistente (`api/asistente.js`) y el análisis de CV (`api/perfil.js`) comparten `api/_ia.js`. Usan OpenAI si existe `OPENAI_API_KEY` (el modelo se puede fijar con `OPENAI_MODEL`); si falla o no hay llave, usan Vercel AI Gateway. Hay un máximo de 30 consultas por navegador y 600 en total al día (tabla `consultas`).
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
