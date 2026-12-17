# Cuatro D

Herramienta de práctica en español para trabajar con IA con criterio: **Delegar, Describir, Discernir y Diligencia**. La persona decide, comprueba y firma.

Basada en el *AI Fluency Framework* de Rick Dakan, Joseph Feller y Anthropic, publicado bajo [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.es). Es una herramienta independiente; no es el curso oficial ni está afiliada a sus autores. Los textos adaptados del marco se comparten bajo la misma licencia (uso no comercial, con atribución).

## Cómo funciona

- Un caso a la vez, con cuatro pasos y una Guía.
- **Describir** arma un encargo copiable a partir de Producto, Proceso y Desempeño.
- **Discernir** exige al menos tres afirmaciones revisadas y tres puntajes. Una afirmación que falla bloquea la firma.
- **Diligencia** pide tres controles y muestra «No lo envíes» o «Puedes enviarlo con tu nombre».
- La app no llama a ningún modelo de IA.

## Técnica

- React 19 + Vite. Las reglas de firma están en `src/caso.js` (`evaluar`).
- Los casos se guardan en `localStorage` y se sincronizan con Postgres (Neon) mediante `api/casos.js`, una función de Vercel.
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
