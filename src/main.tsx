import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import "@fontsource/barlow-condensed/700.css";
import "@fontsource/barlow-condensed/700-italic.css";
import "@fontsource/merriweather/400.css";
import "@fontsource/merriweather/700.css";
import "./index.css";
import Aplicacion from "./Aplicacion";
import ProveedorConsentimiento from "@/componentes/consentimiento/ProveedorConsentimiento";
import "@fontsource/atkinson-hyperlegible/400.css";
import "@fontsource/atkinson-hyperlegible/700.css";
import ProveedorIdioma from "@/componentes/idioma/ProveedorIdioma";

const clienteConsulta = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={clienteConsulta}>
      <BrowserRouter>
        <ProveedorIdioma>
          <ProveedorConsentimiento>
            <Aplicacion />
          </ProveedorConsentimiento>
        </ProveedorIdioma>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
