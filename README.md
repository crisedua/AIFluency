# Con mi firma

Herramienta en español para descubrir qué habilidades de IA pide el trabajo que buscas y practicarlas.

## Cómo funciona

1. **Diagnóstico.** La persona indica el trabajo al que apunta (un cargo o un aviso) y sube su CV. Recibe 5 habilidades de IA para ese trabajo y cuáles le faltan.
2. **Práctica.** Cada habilidad tiene un ejercicio de unos 15 minutos en cuatro momentos: Entiende, Pide (escribe un pedido a una IA dentro de la app), Revisa (compara la respuesta con su material; la IA se equivoca a propósito) y Tu evaluación.
3. **Evaluación.** Un evaluador revisa el pedido y la revisión. Si sale bien, la habilidad queda lograda y se entrega una frase para contarla en una entrevista.

Un asistente acompaña en todas las pantallas; durante una práctica actúa como tutor y no resuelve el ejercicio.

## Técnica

- React 19 + Vite. El plan y las prácticas se guardan en `localStorage` (`con-mi-firma:v2`); no hay cuentas.
- Funciones de Vercel en `/api`: `perfil` (diagnóstico), `practica` (lección, ejecución y evaluación) y `asistente`. `_ia.js` reúne proveedores y límite de uso.
- IA: OpenAI si existe `OPENAI_API_KEY`; si no, Vercel AI Gateway.
- Neon Postgres (`DATABASE_URL`) solo para el límite diario de consultas (60 por navegador, 1200 en total).

## Desarrollo

```bash
npm install
npm run dev
npm run build
npx oxlint
```
