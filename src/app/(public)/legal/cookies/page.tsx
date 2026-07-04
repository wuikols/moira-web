import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";

export const metadata: Metadata = {
  title: "Política de cookies",
  description: "Qué cookies y almacenamiento local utiliza el sitio de Moiras Producciones.",
};

export default function CookiesPage() {
  return (
    <LegalPage title="Política de cookies" updated="2 de julio de 2026">
      <p>
        Este sitio utiliza cookies y almacenamiento local de forma muy
        limitada, únicamente con fines técnicos necesarios para su
        funcionamiento. No usamos cookies de analítica, publicidad ni
        seguimiento de terceros.
      </p>

      <h2>1. Cookies que utilizamos</h2>
      <p>
        <strong>Preferencia de tema (claro/oscuro):</strong> cookie de
        personalización, propia, que se guarda localmente en tu navegador
        para recordar la preferencia visual que tú mismo eliges entre
        visitas.
      </p>
      <p>
        <strong>Sesión de acceso administrativo:</strong> cookie técnica y
        estrictamente necesaria, propia y de sesión. Se crea únicamente al
        iniciar sesión en el panel de colaboradores (&quot;Acceso
        Colaborador&quot;) para mantenerte autenticado, y se elimina
        automáticamente al cerrar el navegador.
      </p>

      <h2>2. Por qué no pedimos tu consentimiento para estas cookies</h2>
      <p>
        Ambas cookies están exentas de la obligación de consentimiento
        porque son estrictamente necesarias para prestar un servicio que tú
        solicitaste expresamente (iniciar sesión) o reflejan una elección
        tuya sobre la interfaz (tema claro/oscuro), y no se usan para
        publicidad ni para elaborar perfiles.
      </p>

      <h2>3. Cookies de terceros</h2>
      <p>
        Actualmente no utilizamos cookies de analítica, publicidad ni redes
        sociales en el sitio.
      </p>

      <h2>4. Cómo gestionar las cookies</h2>
      <p>
        Puedes eliminar o bloquear las cookies desde la configuración de tu
        navegador. Ten en cuenta que bloquear la cookie de sesión impedirá el
        acceso al panel administrativo.
      </p>

      <h2>5. Más información</h2>
      <p>
        Para conocer cómo tratamos tus datos personales, revisa nuestra{" "}
        <a href="/legal/privacidad">Política de privacidad</a>.
      </p>
    </LegalPage>
  );
}
