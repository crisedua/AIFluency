export default function Guia({ onVolver }) {
  return (
    <>
      <p className="sobretitulo">Cómo funciona</p>
      <h1>Aprendes a trabajar con IA haciéndolo, no leyendo sobre ello.</h1>
      <p className="bajada">
        Aquí descubres qué habilidades de IA pide el trabajo que buscas y las practicas hasta poder
        explicarlas con un ejemplo propio.
      </p>

      <div className="ancho tres">
      <section className="bloque">
        <h2>El recorrido</h2>
        <ol className="lista-pasos">
          <li>
            <strong>Diagnóstico.</strong> Dices a qué trabajo apuntas y subes tu CV. Recibes 5 habilidades
            de IA para ese trabajo y cuáles te faltan.
          </li>
          <li>
            <strong>Práctica.</strong> Por cada habilidad haces un ejercicio de 15 minutos con una
            situación de ese trabajo.
          </li>
          <li>
            <strong>Evaluación.</strong> Ves qué hiciste bien y qué mejorar. Cuando sale bien, la habilidad
            queda lograda y recibes una frase para contarla en una entrevista.
          </li>
        </ol>
      </section>

      <section className="bloque">
        <h2>Cómo es una práctica</h2>
        <ol className="lista-pasos">
          <li>
            <strong>Entiende.</strong> Qué es la habilidad, cómo se ve bien hecha y el error más común.
          </li>
          <li>
            <strong>Pide.</strong> Lees una situación y un material, y le escribes el pedido a una IA aquí
            mismo.
          </li>
          <li>
            <strong>Revisa.</strong> La IA responde. Comparas su respuesta con tu material y decides si la
            enviarías con tu nombre. La IA se equivoca a propósito: encontrar el error es parte del
            ejercicio.
          </li>
          <li>
            <strong>Tu evaluación.</strong> Un evaluador revisa tu pedido y tu revisión, y te muestra un
            pedido más completo para comparar.
          </li>
        </ol>
      </section>

      <section className="bloque">
        <h2>Lo que conviene saber</h2>
        <ul className="lista-pasos">
          <li>
            Las habilidades son una propuesta hecha por una IA a partir de tu CV y del cargo; no son una
            medición del mercado laboral.
          </li>
          <li>Las situaciones y los datos de las prácticas son ficticios.</li>
          <li>La evaluación también la hace una IA y puede equivocarse. Úsala como guía, no como nota.</li>
          <li>
            Esto no garantiza un empleo: te deja practicar y contar con ejemplos concretos cómo trabajas
            con IA.
          </li>
        </ul>
      </section>
      </div>

      <div className="avance">
        <button type="button" className="boton" onClick={onVolver}>
          Ir a mi plan →
        </button>
      </div>
    </>
  )
}
