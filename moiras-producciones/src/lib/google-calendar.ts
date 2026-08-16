import { google } from "googleapis";

const SCOPES = ["https://www.googleapis.com/auth/calendar"];

function getCalendarClient() {
  const clientEmail = process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const privateKey = process.env.GOOGLE_PRIVATE_KEY;
  const calendarId = process.env.GOOGLE_CALENDAR_ID;

  if (!clientEmail || !privateKey || !calendarId) {
    return null;
  }

  try {
    const auth = new google.auth.JWT({
      email: clientEmail,
      key: privateKey.replace(/\\n/g, "\n"),
      scopes: SCOPES
    });
    return {
      calendar: google.calendar({ version: "v3", auth }),
      calendarId,
    };
  } catch (err) {
    console.error("Error inicializando Google Calendar client:", err);
    return null;
  }
}

export async function syncProyectoToGoogleCalendar(proyecto: {
  id: string;
  nombre: string;
  fecha_evento: string;
  lugar_evento: string;
  tipo_evento: string;
}) {
  const client = getCalendarClient();
  if (!client) {
    console.log("Google Calendar sync omitido (falta configuración)");
    return;
  }

  const { calendar, calendarId } = client;

  // El ID del evento en Google Calendar debe ser determinista para poder actualizarlo/eliminarlo.
  // Requisitos de Google Calendar Event ID: caracteres base32hex (a-v, 0-9), longitud de 5 a 1024.
  // El UUID sin guiones cumple con esto perfectamente.
  const eventId = proyecto.id.replace(/-/g, "").toLowerCase();

  // Calcular el día siguiente para el fin del evento de todo el día
  const eventDate = new Date(proyecto.fecha_evento);
  eventDate.setDate(eventDate.getDate() + 1);
  const nextDayStr = eventDate.toISOString().split("T")[0];

  const resource = {
    id: eventId,
    summary: proyecto.nombre,
    description: `Proyecto en Moira CRM:\nTipo de evento: ${proyecto.tipo_evento}\nLugar: ${proyecto.lugar_evento}\nLink: ${process.env.NEXT_PUBLIC_SITE_URL}/admin/proyectos/${proyecto.id}`,
    location: proyecto.lugar_evento,
    start: {
      date: proyecto.fecha_evento,
    },
    end: {
      date: nextDayStr,
    },
  };

  try {
    // Intentamos hacer un patch (actualizar) por si ya existe.
    // Si no existe, patch arrojará 404 y entonces hacemos un insert.
    try {
      await calendar.events.patch({
        calendarId,
        eventId,
        requestBody: resource,
      });
      console.log(`Google Calendar: Evento actualizado para proyecto ${proyecto.id}`);
    } catch (err: unknown) {
      const status = (err as { status?: number }).status;
      if (status === 404) {
        await calendar.events.insert({
          calendarId,
          requestBody: resource,
        });
        console.log(`Google Calendar: Evento creado para proyecto ${proyecto.id}`);
      } else {
        throw err;
      }
    }
  } catch (err) {
    console.error("Error sincronizando proyecto con Google Calendar:", err);
  }
}

export async function deleteProyectoFromGoogleCalendar(proyectoId: string) {
  const client = getCalendarClient();
  if (!client) return;

  const { calendar, calendarId } = client;
  const eventId = proyectoId.replace(/-/g, "").toLowerCase();

  try {
    await calendar.events.delete({
      calendarId,
      eventId,
    });
    console.log(`Google Calendar: Evento eliminado para proyecto ${proyectoId}`);
  } catch (err: unknown) {
    // Si ya no existe, ignorar el error
    const status = (err as { status?: number }).status;
    if (status !== 404) {
      console.error("Error eliminando evento de Google Calendar:", err);
    }
  }
}
