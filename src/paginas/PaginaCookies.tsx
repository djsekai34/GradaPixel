import PaginaLegal from "@/componentes/estructura/PaginaLegal"
import { useConsentimiento } from "@/componentes/consentimiento/contexto-consentimiento"
import { useIdioma } from "@/componentes/idioma/contexto-idioma"
import { sitio } from "@/biblioteca/sitio"

interface Fila {
  name: string
  purpose: string
  provider: string
  duration: string
  consent: string
}

interface ContenidoLegal {
  title: string
  whatH: string
  whatP: (nombre: string) => string
  usedH: (nombre: string) => string
  noTrackingA: string
  noTrackingB: string
  noTrackingC: string
  cols: [string, string, string, string, string]
  rows: Fila[]
  changeH: string
  changeA: string
  changeButton: string
  changeB: string
  thirdH: string
  thirdYouTubeA: string
  thirdYouTubeB: string
  thirdX: string
  deleteH: string
  deleteP: string
  updatesH: string
  updatesP: string
  contactH: string
  contactA: string
}

const ES: ContenidoLegal = {
  title: "Política de cookies",
  whatH: "¿Qué son las cookies y tecnologías similares?",
  whatP: (nombre) =>
    `Son pequeños archivos o datos que una web guarda en tu dispositivo. En ${nombre} usamos también el almacenamiento local del navegador (localStorage), que funciona de forma parecida y está sujeto a las mismas reglas.`,
  usedH: (nombre) => `Qué usamos en ${nombre}`,
  noTrackingA: "Esta web ",
  noTrackingB: "no utiliza cookies de analítica, publicidad ni seguimiento",
  noTrackingC: ". Solo guarda lo siguiente:",
  cols: ["Nombre", "Finalidad", "Titular", "Duración", "¿Requiere tu consentimiento?"],
  rows: [
    {
      name: "gp-cookie-consent",
      purpose: "Recordar tu elección sobre las cookies.",
      provider: "Propia",
      duration: "Hasta 24 meses",
      consent: "No: es necesaria para respetar tu elección.",
    },
    {
      name: "theme",
      purpose: "Recordar si prefieres el modo claro o el oscuro.",
      provider: "Propia",
      duration: "Hasta que la borres",
      consent: "No: es una personalización que eliges tú.",
    },
    {
      name: "gp-voter-id",
      purpose: "Identificador anónimo para que puedas votar una vez por artículo.",
      provider: "Propia",
      duration: "Hasta que la borres",
      consent: "No: es necesaria para la función de votar que tú solicitas.",
    },
    {
      name: "gp-vote:nombre-del-artículo",
      purpose: "Recordar qué voto diste a cada artículo.",
      provider: "Propia",
      duration: "Hasta que la borres",
      consent: "No: misma razón que la anterior.",
    },
    {
      name: "gp-newsletter",
      purpose:
        "Recordar que has cerrado o completado el aviso de la newsletter, para no volver a mostrártelo enseguida.",
      provider: "Propia",
      duration: "Hasta que la borres (el aviso puede volver a mostrarse pasados 30 días)",
      consent: "No: respeta tu elección.",
    },
    {
      name: "Cookies de YouTube",
      purpose: "Reproducir los vídeos incrustados.",
      provider: "Google (YouTube)",
      duration: "Según Google",
      consent:
        "Sí. Solo se cargan si aceptas el contenido externo en el panel de cookies o pulsas «Cargar este vídeo». Antes de eso, YouTube no recibe nada.",
    },
    {
      name: "Cookies de X (Twitter)",
      purpose: "Mostrar los tuits incrustados.",
      provider: "X",
      duration: "Según X",
      consent:
        "Sí. Solo se cargan si aceptas el contenido externo en el panel de cookies o pulsas «Cargar el tuit aquí». Antes de eso, X no recibe nada.",
    },
    {
      name: "gp-accessibility",
      purpose: "Recordar tus ajustes de accesibilidad (tamaño del texto, contraste, fuente…).",
      provider: "Propia",
      duration: "Hasta que la borres o restablezcas los ajustes",
      consent: "No: es una personalización que eliges tú.",
    },
    {
      name: "gp-lang",
      purpose: "Recordar el idioma en el que prefieres leer los artículos.",
      provider: "Propia",
      duration: "Hasta que la borres",
      consent: "No: es una personalización que eliges tú.",
    },
  ],
  changeH: "Cómo cambiar tu elección",
  changeA: "Puedes aceptar, rechazar o cambiar tu elección en cualquier momento, tan fácil como la diste: ",
  changeButton: "abrir la configuración de cookies",
  changeB:
    ". También encontrarás el botón «Configurar cookies» al pie de todas las páginas. Pasados 24 meses, o si cambiamos las categorías, te volveremos a preguntar.",
  thirdH: "Terceros",
  thirdYouTubeA:
    "Cuando se carga un vídeo, se usa el reproductor de YouTube en su modo de privacidad mejorada. Google trata los datos conforme a su propia política. Puedes consultarla en ",
  thirdYouTubeB: ".",
  thirdX:
    "Cuando se carga un tuit, se usa el contenido incrustado de X, que trata los datos conforme a su propia política. Puedes consultarla en la web de X.",
  deleteH: "Cómo borrarlas desde el navegador",
  deleteP:
    "Puedes eliminar los datos guardados desde los ajustes de tu navegador (Chrome, Firefox, Safari, Edge...), en el apartado de privacidad o de datos de sitios. Si lo haces, se perderá tu preferencia de modo claro u oscuro, el recuerdo de tus votos y esta elección, y podrás votar de nuevo como si fuera la primera vez.",
  updatesH: "Cambios en esta política",
  updatesP:
    "Si añadimos otras cookies (por ejemplo, de analítica o publicidad), actualizaremos esta página y te pediremos tu consentimiento antes de usarlas.",
  contactH: "Contacto",
  contactA: "Si tienes dudas, escríbenos a ",
}

const EN: ContenidoLegal = {
  title: "Cookie policy",
  whatH: "What are cookies and similar technologies?",
  whatP: (nombre) =>
    `They are small files or pieces of data that a website stores on your device. At ${nombre} we also use the browser's local storage (localStorage), which works in a similar way and is subject to the same rules.`,
  usedH: (nombre) => `What we use at ${nombre}`,
  noTrackingA: "This website ",
  noTrackingB: "does not use analytics, advertising or tracking cookies",
  noTrackingC: ". It only stores the following:",
  cols: ["Name", "Purpose", "Provider", "Duration", "Does it require your consent?"],
  rows: [
    {
      name: "gp-cookie-consent",
      purpose: "Remember your choice about cookies.",
      provider: "Own",
      duration: "Up to 24 months",
      consent: "No: it is necessary to respect your choice.",
    },
    {
      name: "theme",
      purpose: "Remember whether you prefer light or dark mode.",
      provider: "Own",
      duration: "Until you delete it",
      consent: "No: it is a personalisation that you choose.",
    },
    {
      name: "gp-voter-id",
      purpose: "Anonymous identifier so that you can vote once per article.",
      provider: "Own",
      duration: "Until you delete it",
      consent: "No: it is necessary for the voting feature that you request.",
    },
    {
      name: "gp-vote:article-name",
      purpose: "Remember which vote you gave to each article.",
      provider: "Own",
      duration: "Until you delete it",
      consent: "No: same reason as the previous one.",
    },
    {
      name: "gp-newsletter",
      purpose:
        "Remember that you have closed or completed the newsletter notice, so that we don't show it to you again straight away.",
      provider: "Own",
      duration: "Until you delete it (the notice may be shown again after 30 days)",
      consent: "No: it respects your choice.",
    },
    {
      name: "YouTube cookies",
      purpose: "Play embedded videos.",
      provider: "Google (YouTube)",
      duration: "According to Google",
      consent:
        "Yes. They are only loaded if you accept external content in the cookie panel or click “Load this video”. Before that, YouTube receives nothing.",
    },
    {
      name: "X (Twitter) cookies",
      purpose: "Display embedded tweets.",
      provider: "X",
      duration: "According to X",
      consent:
        "Yes. They are only loaded if you accept external content in the cookie panel or click “Load the tweet here”. Before that, X receives nothing.",
    },
    {
      name: "gp-accessibility",
      purpose: "Remember your accessibility settings (text size, contrast, font…).",
      provider: "Own",
      duration: "Until you delete it or reset the settings",
      consent: "No: it is a personalisation that you choose.",
    },
    {
      name: "gp-lang",
      purpose: "Remember the language in which you prefer to read the articles.",
      provider: "Own",
      duration: "Until you delete it",
      consent: "No: it is a personalisation that you choose.",
    },
  ],
  changeH: "How to change your choice",
  changeA: "You can accept, reject or change your choice at any time, as easily as you gave it: ",
  changeButton: "open the cookie settings",
  changeB:
    ". You will also find the “Cookie settings” button at the bottom of every page. After 24 months, or if we change the categories, we will ask you again.",
  thirdH: "Third parties",
  thirdYouTubeA:
    "When a video is loaded, the YouTube player is used in its enhanced privacy mode. Google processes the data under its own policy. You can read it at ",
  thirdYouTubeB: ".",
  thirdX:
    "When a tweet is loaded, X's embedded content is used, and X processes the data under its own policy. You can read it on X's website.",
  deleteH: "How to delete them from your browser",
  deleteP:
    "You can delete the stored data from your browser settings (Chrome, Firefox, Safari, Edge...), in the privacy or site data section. If you do, your light or dark mode preference, the record of your votes and this choice will be lost, and you will be able to vote again as if it were the first time.",
  updatesH: "Changes to this policy",
  updatesP:
    "If we add other cookies (for example, for analytics or advertising), we will update this page and ask for your consent before using them.",
  contactH: "Contact",
  contactA: "If you have any questions, write to us at ",
}

export default function PaginaCookies() {
  const { setPanel: establecerPanel } = useConsentimiento()
  const { lang: idioma } = useIdioma()
  const contenidoLegal = idioma === "en" ? EN : ES

  return (
    <PaginaLegal titulo={contenidoLegal.title} idiomaContenido={idioma}>
      <h2>{contenidoLegal.whatH}</h2>
      <p>{contenidoLegal.whatP(sitio.name)}</p>

      <h2>{contenidoLegal.usedH(sitio.name)}</h2>
      <p>
        {contenidoLegal.noTrackingA}
        <strong>{contenidoLegal.noTrackingB}</strong>
        {contenidoLegal.noTrackingC}
      </p>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr>
              {contenidoLegal.cols.map((columna) => (
                <th key={columna}>{columna}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {contenidoLegal.rows.map((fila) => (
              <tr key={fila.name}>
                <td>{fila.name}</td>
                <td>{fila.purpose}</td>
                <td>{fila.provider}</td>
                <td>{fila.duration}</td>
                <td>{fila.consent}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>{contenidoLegal.changeH}</h2>
      <p>
        {contenidoLegal.changeA}
        <button type="button" onClick={() => establecerPanel("settings")} className="text-azul underline">
          {contenidoLegal.changeButton}
        </button>
        {contenidoLegal.changeB}
      </p>

      <h2>{contenidoLegal.thirdH}</h2>
      <p>
        {contenidoLegal.thirdYouTubeA}
        <a
          href="https://policies.google.com/technologies/cookies"
          target="_blank"
          rel="noopener noreferrer"
        >
          policies.google.com/technologies/cookies
        </a>
        {contenidoLegal.thirdYouTubeB}
      </p>
      <p>{contenidoLegal.thirdX}</p>

      <h2>{contenidoLegal.deleteH}</h2>
      <p>{contenidoLegal.deleteP}</p>

      <h2>{contenidoLegal.updatesH}</h2>
      <p>{contenidoLegal.updatesP}</p>

      <h2>{contenidoLegal.contactH}</h2>
      <p>
        {contenidoLegal.contactA}
        <a href={`mailto:${sitio.email}`}>{sitio.email}</a>.
      </p>
    </PaginaLegal>
  )
}