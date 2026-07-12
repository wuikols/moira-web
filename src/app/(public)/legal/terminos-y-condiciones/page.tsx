import type { Metadata } from "next";
import LegalPage from "@/components/legal/LegalPage";
import { getConfiguracionSitio } from "@/lib/config-sitio";

export const metadata: Metadata = {
  title: "Términos y condiciones",
  description: "Términos y condiciones de uso del sitio web de Moiras Producciones.",
};

export default async function TerminosPage() {
  const config = await getConfiguracionSitio();
  const email = config?.email_contacto ?? "ventas@moirasproducciones.cl";
  return (
    <LegalPage title="Términos y condiciones" updated="2 de julio de 2026">
      <p>
        Este sitio web es operado por <strong>Mayar Solutions SpA</strong>{" "}
        (RUT 77.796.206-K), bajo el nombre comercial{" "}
        <strong>Moiras Producciones</strong>, empresa de producción de
        eventos con domicilio en Santiago, Chile, contactable en{" "}
        <a href={`mailto:${email}`}>{email}</a>
        . Al navegar o utilizar nuestros servicios a través de este sitio,
        aceptas los términos descritos a continuación.
      </p>

      <h2>1. Uso del sitio</h2>
      <p>
        El contenido de este sitio (textos, imágenes, diseño) tiene fines
        informativos y comerciales. Puedes navegarlo libremente y utilizar el
        formulario de cotización o contacto para solicitar nuestros
        servicios. No está permitido copiar, reproducir o distribuir el
        contenido sin autorización previa por escrito, ni utilizar recursos
        técnicos destinados a sobrecargar, dañar o vulnerar la seguridad del
        sitio.
      </p>

      <h2>2. Cotizaciones y contratación de servicios</h2>
      <p>
        El envío del formulario de cotización es una solicitud de
        información y <strong>
          no constituye un contrato, un presupuesto definitivo ni una reserva
          confirmada de fecha
        </strong>
        . Los valores estimados que entrega el cotizador en línea pueden
        variar según la disponibilidad y el alcance final del evento. El
        servicio se formaliza únicamente mediante un contrato escrito entre
        Moiras Producciones y el cliente, con sus propias condiciones de
        pago, anticipo, fechas y alcance.
      </p>

      <h2>3. Propiedad intelectual</h2>
      <p>
        La marca, el logotipo, el diseño de este sitio y las fotografías y
        producciones audiovisuales propias publicadas aquí son propiedad de
        Moiras Producciones o de sus autores, y están protegidos por la Ley
        N° 17.336 sobre Propiedad Intelectual. El acceso al sitio no otorga
        ninguna licencia sobre estos contenidos.
      </p>
      <p>
        Queda prohibido copiar, reproducir, modificar, distribuir o explotar
        comercialmente cualquier fotografía, video o material de nuestro
        portafolio sin autorización previa por escrito. Podemos incorporar
        marcas de agua o metadatos de autoría en nuestros archivos; está
        prohibido retirarlos o alterarlos.
      </p>

      <h2>4. Limitación de responsabilidad</h2>
      <p>
        Hacemos nuestro mejor esfuerzo para mantener la información del sitio
        —incluyendo los precios estimados del cotizador— actualizada y
        correcta, pero no garantizamos la ausencia total de errores
        tipográficos ni la disponibilidad ininterrumpida del servicio. No nos
        hacemos responsables por daños indirectos derivados del uso del
        sitio.
      </p>

      <h2>5. Enlaces a terceros</h2>
      <p>
        Este sitio puede contener enlaces a redes sociales u otros sitios de
        terceros (como WhatsApp). No controlamos ni somos responsables del
        contenido o las políticas de esos sitios externos.
      </p>

      <h2>6. Protección de datos personales</h2>
      <p>
        El tratamiento de los datos que nos entregas al cotizar o
        contactarnos se rige por nuestra{" "}
        <a href="/legal/privacidad">Política de privacidad</a>, elaborada
        conforme a la Ley N° 19.628 y a la Ley N° 21.719 sobre Protección de
        Datos Personales de Chile.
      </p>

      <h2>7. Ley aplicable</h2>
      <p>
        Estos términos se rigen por las leyes de la República de Chile.
        Cualquier controversia derivada del uso del sitio será sometida a los
        tribunales competentes de Santiago, Chile.
      </p>

      <h2>8. Contacto</h2>
      <p>
        Para consultas sobre estos términos, escríbenos a{" "}
        <a href={`mailto:${email}`}>{email}</a>
        .
      </p>
    </LegalPage>
  );
}
