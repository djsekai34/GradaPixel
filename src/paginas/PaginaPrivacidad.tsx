import { Link } from "react-router-dom"
import PaginaLegal from "@/componentes/estructura/PaginaLegal"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { sitio } from "@/biblioteca/sitio"

function VersionEspanol() {
  return (
    <>
      <h2>Responsable del tratamiento</h2>
      <ul>
        <li>Titular: {sitio.owner}</li>
        {sitio.taxId && <li>NIF/CIF: {sitio.taxId}</li>}
        <li>Domicilio: {sitio.address}</li>
        <li>
          Correo electrónico: <a href={`mailto:${sitio.email}`}>{sitio.email}</a>
        </li>
      </ul>

      <h2>Qué datos tratamos y para qué</h2>
      <h3>Valoración de artículos</h3>
      <p>
        Cuando votas un artículo guardamos el artículo, tu puntuación, la fecha y un identificador
        anónimo generado en tu navegador. No te pedimos nombre ni correo. Aun así, un identificador
        único puede considerarse un dato personal, por lo que lo tratamos como tal.
      </p>
      <ul>
        <li>Finalidad: permitir una votación por lector y artículo y calcular la media.</li>
        <li>
          Base jurídica: tu solicitud de usar la función de votar y nuestro interés legítimo en
          evitar votos duplicados.
        </li>
        <li>Conservación: mientras el artículo siga publicado o hasta que solicites su supresión.</li>
      </ul>

      <h3>Mensajes de contacto</h3>
      <p>
        Si nos escribes por el formulario de contacto o por correo, usaremos tu nombre, tu correo y
        tu mensaje solo para responderte.
      </p>
      <ul>
        <li>Base jurídica: tu consentimiento al escribirnos.</li>
        <li>
          Conservación: el tiempo necesario para atender tu consulta y las obligaciones legales
          aplicables.
        </li>
        <li>
          Destinatarios: EmailJS, que envía el mensaje a nuestro correo electrónico como encargado
          del tratamiento.
        </li>
      </ul>

      <h3>Newsletter</h3>
      <p>
        Si te suscribes, guardamos tu correo electrónico, la fecha de tu solicitud y de tu
        confirmación (la suscripción se confirma en dos pasos) y el estado de tu suscripción.
      </p>
      <ul>
        <li>Finalidad: enviarte por correo avisos de los nuevos artículos que publiquemos.</li>
        <li>Base jurídica: tu consentimiento, que puedes retirar en cualquier momento.</li>
        <li>
          Conservación: mientras estés suscrito. Cuando te das de baja, o si no llegas a confirmar tu
          suscripción, eliminamos tu correo de la lista como máximo en un mes. Para poder acreditar
          que hemos respetado tu decisión, conservamos durante tres años un registro seudonimizado:
          no guardamos tu correo en claro, sino una huella cifrada junto con las fechas de
          suscripción, confirmación y baja.
        </li>
        <li>
          Baja: cada correo incluye un enlace para darte de baja, y también puedes hacerlo desde la
          página de <Link to="/newsletter">Newsletter</Link>.
        </li>
      </ul>

      <h3>Datos técnicos</h3>
      <p>
        Como en cualquier web, el proveedor de alojamiento y los servicios que usamos pueden
        registrar datos técnicos de conexión (como la dirección IP) por motivos de seguridad y
        funcionamiento.
      </p>

      <h2>Quién más accede a los datos</h2>
      <ul>
        <li>Supabase, que aloja la base de datos de votos y actúa como encargado del tratamiento.</li>
        <li>{sitio.hosting}, que aloja la web.</li>
        <li>
          Google (YouTube), solo si pulsas «Cargar vídeo». Consulta la{" "}
          <Link to="/cookies">política de cookies</Link>.
        </li>
        <li>
          Google (Gmail), que envía los correos, y Supabase, que guarda la lista de suscriptores,
          como encargados del tratamiento.
        </li>
        <li>
          X (antes Twitter), solo si cargas un tuit incrustado, ya sea al pulsar «Cargar el tuit
          aquí» o al aceptar el contenido externo.
        </li>
      </ul>
      <p>No vendemos tus datos ni los usamos para publicidad ni para elaborar perfiles.</p>

      <h2>Tus derechos</h2>
      <p>
        Puedes ejercer los derechos de acceso, rectificación, supresión, oposición, limitación del
        tratamiento y portabilidad escribiendo a <a href={`mailto:${sitio.email}`}>{sitio.email}</a>.
        Como el identificador de voto es anónimo y se guarda solo en tu navegador, para localizar
        tus votos podemos pedirte el valor de la clave <code>gp-voter-id</code> de tu navegador.
      </p>
      <p>
        Si consideras que no tratamos tus datos correctamente, puedes presentar una reclamación ante
        la Agencia Española de Protección de Datos (
        <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">
          aepd.es
        </a>
        ).
      </p>

      <h2>Normativa aplicable</h2>
      <p>Reglamento (UE) 2016/679 (RGPD), Ley Orgánica 3/2018 (LOPDGDD) y Ley 34/2002 (LSSI-CE).</p>

      <h2>Cambios en esta política</h2>
      <p>Publicaremos aquí cualquier cambio e indicaremos la fecha de la última actualización.</p>
    </>
  )
}

function VersionIngles() {
  return (
    <>
      <h2>Data controller</h2>
      <ul>
        <li>Owner: {sitio.owner}</li>
        {sitio.taxId && <li>Tax ID (NIF/CIF): {sitio.taxId}</li>}
        <li>Address: {sitio.address}</li>
        <li>
          Email: <a href={`mailto:${sitio.email}`}>{sitio.email}</a>
        </li>
      </ul>

      <h2>What data we process and why</h2>
      <h3>Article ratings</h3>
      <p>
        When you vote on an article we store the article, your score, the date and an anonymous
        identifier generated in your browser. We do not ask for your name or email. Even so, a unique
        identifier can be considered personal data, so we treat it as such.
      </p>
      <ul>
        <li>Purpose: to allow one vote per reader and article, and to calculate the average.</li>
        <li>
          Legal basis: your request to use the voting feature and our legitimate interest in
          preventing duplicate votes.
        </li>
        <li>Retention: while the article remains published or until you request its deletion.</li>
      </ul>

      <h3>Contact messages</h3>
      <p>
        If you write to us through the contact form or by email, we will use your name, your email
        and your message only to reply to you.
      </p>
      <ul>
        <li>Legal basis: your consent when you write to us.</li>
        <li>
          Retention: the time needed to handle your enquiry and the applicable legal obligations.
        </li>
        <li>
          Recipients: EmailJS, which delivers the message to our email address as a data processor.
        </li>
      </ul>

      <h3>Newsletter</h3>
      <p>
        If you subscribe, we store your email address, the date of your request and of your
        confirmation (the subscription is confirmed in two steps) and the status of your
        subscription.
      </p>
      <ul>
        <li>Purpose: to email you notices about the new articles we publish.</li>
        <li>Legal basis: your consent, which you can withdraw at any time.</li>
        <li>
          Retention: while you are subscribed. When you unsubscribe, or if you never confirm your
          subscription, we delete your email address from the list within one month at most. To be
          able to prove that we have respected your decision, we keep a pseudonymised record for
          three years: we do not store your email address in plain text, but an encrypted
          fingerprint together with the subscription, confirmation and unsubscription dates.
        </li>
        <li>
          Unsubscribing: every email includes a link to unsubscribe, and you can also do it from the{" "}
          <Link to="/newsletter">Newsletter</Link> page.
        </li>
      </ul>

      <h3>Technical data</h3>
      <p>
        As on any website, the hosting provider and the services we use may record technical
        connection data (such as the IP address) for security and operational reasons.
      </p>

      <h2>Who else has access to the data</h2>
      <ul>
        <li>
          Supabase, which hosts the votes database and acts as a data processor.
        </li>
        <li>{sitio.hosting}, which hosts the website.</li>
        <li>
          Google (YouTube), only if you click “Load this video”. See the{" "}
          <Link to="/cookies">cookie policy</Link>.
        </li>
        <li>
          Google (Gmail), which sends the emails, and Supabase, which stores the subscriber list, as
          data processors.
        </li>
        <li>
          X (formerly Twitter), only if you load an embedded tweet, either by clicking “Load the
          tweet here” or by accepting external content.
        </li>
      </ul>
      <p>We do not sell your data, or use it for advertising or to build profiles.</p>

      <h2>Your rights</h2>
      <p>
        You can exercise your rights of access, rectification, erasure, objection, restriction of
        processing and portability by writing to <a href={`mailto:${sitio.email}`}>{sitio.email}</a>.
        As the voting identifier is anonymous and is stored only in your browser, to locate your
        votes we may ask you for the value of the <code>gp-voter-id</code> key in your browser.
      </p>
      <p>
        If you believe we are not processing your data correctly, you can lodge a complaint with the
        Spanish Data Protection Agency (AEPD) (
        <a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer">
          aepd.es
        </a>
        ).
      </p>

      <h2>Applicable legislation</h2>
      <p>
        Regulation (EU) 2016/679 (GDPR), Organic Law 3/2018 (LOPDGDD) and Law 34/2002 (LSSI-CE).
      </p>

      <h2>Changes to this policy</h2>
      <p>We will publish any changes here and indicate the date of the last update.</p>
    </>
  )
}

export default function PaginaPrivacidad() {
  const { lang: idioma } = useIdioma()

  return (
    <PaginaLegal titulo={idioma === "en" ? "Privacy policy" : "Política de privacidad"} idiomaContenido={idioma}>
      {idioma === "en" ? <VersionIngles /> : <VersionEspanol />}
    </PaginaLegal>
  )
}