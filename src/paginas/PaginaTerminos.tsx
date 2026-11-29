import { Link } from "react-router-dom"
import PaginaLegal from "@/componentes/estructura/PaginaLegal"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { sitio } from "@/biblioteca/sitio"

function VersionEspanol() {
  return (
    <>
      <h2>Titular del sitio web</h2>
      <p>
        En cumplimiento del artículo 10 de la Ley 34/2002 de servicios de la sociedad de la
        información y de comercio electrónico, te informamos de que este sitio web, {sitio.name}{" "}
        ({sitio.url}), es titularidad de:
      </p>
      <ul>
        <li>Titular: {sitio.owner}</li>
        {sitio.taxId && <li>NIF/CIF: {sitio.taxId}</li>}
        <li>Domicilio: {sitio.address}</li>
        <li>
          Correo electrónico: <a href={`mailto:${sitio.email}`}>{sitio.email}</a>
        </li>
      </ul>

      <h2>Objeto</h2>
      <p>
        {sitio.name} es un medio digital de información sobre deporte y videojuegos. El acceso y uso
        del sitio implican la aceptación de estos términos.
      </p>

      <h2>Uso del sitio</h2>
      <p>
        Te comprometes a usar la web de forma lícita y a no realizar acciones que puedan dañarla,
        sobrecargarla o falsear las valoraciones de los artículos (por ejemplo, votando de forma
        automatizada).
      </p>

      <h2>Propiedad intelectual</h2>
      <p>
        Los textos, imágenes, logotipos, diseños y demás contenidos de {sitio.name} están protegidos
        por la normativa de propiedad intelectual e industrial. Queda prohibida su reproducción,
        distribución o comunicación pública sin autorización, salvo los usos permitidos por la ley,
        como el derecho de cita con mención de la fuente y enlace al artículo original. Las marcas y
        contenidos de terceros mencionados pertenecen a sus respectivos titulares.
      </p>

      <h2>Contenidos y responsabilidad</h2>
      <p>
        Procuramos que la información sea rigurosa y esté actualizada, pero no garantizamos que
        carezca de errores ni que el sitio funcione sin interrupciones. Si detectas un error en una
        noticia, escríbenos para que lo revisemos. Las opiniones firmadas por sus autores no reflejan
        necesariamente la posición de {sitio.name}.
      </p>

      <h2>Enlaces y contenidos de terceros</h2>
      <p>
        Esta web puede enlazar a sitios externos o incrustar contenidos de terceros, como vídeos de
        YouTube. No controlamos esos sitios ni somos responsables de sus contenidos o políticas.
      </p>

      <h2>Privacidad y cookies</h2>
      <p>
        El tratamiento de tus datos se explica en la{" "}
        <Link to="/privacidad">política de privacidad</Link> y el uso de cookies en la{" "}
        <Link to="/cookies">política de cookies</Link>.
      </p>

      <h2>Modificaciones</h2>
      <p>
        Podemos modificar estos términos cuando sea necesario. La versión vigente es la publicada en
        esta página, con su fecha de actualización.
      </p>

      <h2>Legislación aplicable</h2>
      <p>
        Estos términos se rigen por la legislación española. Para cualquier controversia, serán
        competentes los juzgados y tribunales que correspondan conforme a la normativa vigente.
      </p>
    </>
  )
}

function VersionIngles() {
  return (
    <>
      <h2>Website owner</h2>
      <p>
        In compliance with Article 10 of Law 34/2002 on information society services and electronic
        commerce, we inform you that this website, {sitio.name} ({sitio.url}), is owned by:
      </p>
      <ul>
        <li>Owner: {sitio.owner}</li>
        {sitio.taxId && <li>Tax ID (NIF/CIF): {sitio.taxId}</li>}
        <li>Address: {sitio.address}</li>
        <li>
          Email: <a href={`mailto:${sitio.email}`}>{sitio.email}</a>
        </li>
      </ul>

      <h2>Purpose</h2>
      <p>
        {sitio.name} is a digital news outlet covering sports and video games. Accessing and using
        the website implies acceptance of these terms.
      </p>

      <h2>Use of the website</h2>
      <p>
        You agree to use the website lawfully and not to carry out actions that could damage or
        overload it, or distort the ratings of the articles (for example, by voting in an automated
        way).
      </p>

      <h2>Intellectual property</h2>
      <p>
        The texts, images, logos, designs and other content of {sitio.name} are protected by
        intellectual and industrial property legislation. Their reproduction, distribution or public
        communication without authorisation is prohibited, except for the uses permitted by law,
        such as the right to quote with credit to the source and a link to the original article.
        Third-party trademarks and content mentioned belong to their respective owners.
      </p>

      <h2>Content and liability</h2>
      <p>
        We strive to keep the information accurate and up to date, but we do not guarantee that it
        is free of errors or that the website will work without interruption. If you spot a mistake
        in a news story, write to us so that we can review it. Opinions signed by their authors do
        not necessarily reflect the position of {sitio.name}.
      </p>

      <h2>Third-party links and content</h2>
      <p>
        This website may link to external sites or embed third-party content, such as YouTube
        videos. We do not control those sites and we are not responsible for their content or
        policies.
      </p>

      <h2>Privacy and cookies</h2>
      <p>
        The processing of your data is explained in the <Link to="/privacidad">privacy policy</Link>{" "}
        and the use of cookies in the <Link to="/cookies">cookie policy</Link>.
      </p>

      <h2>Changes</h2>
      <p>
        We may modify these terms whenever necessary. The version in force is the one published on
        this page, with its update date.
      </p>

      <h2>Governing law</h2>
      <p>
        These terms are governed by Spanish law. For any dispute, the courts and tribunals that
        have jurisdiction under the applicable legislation will be competent.
      </p>
    </>
  )
}

export default function PaginaTerminos() {
  const { lang: idioma } = useIdioma()

  return (
    <PaginaLegal
      titulo={idioma === "en" ? "Terms and conditions of use" : "Términos y condiciones de uso"}
      idiomaContenido={idioma}
    >
      {idioma === "en" ? <VersionIngles /> : <VersionEspanol />}
    </PaginaLegal>
  )
}