export interface VideoEmbed {
  provider: "youtube" | "vimeo";
  embedUrl: string;
}

/**
 * Acepta links normales de YouTube o Vimeo (no embeds) y los convierte a
 * URL de reproductor embebido. Devuelve null si el link no es reconocido —
 * los formularios deben validar contra esto antes de guardar.
 */
export function parseVideoUrl(url: string): VideoEmbed | null {
  const trimmed = url.trim();
  if (!trimmed) return null;

  try {
    const u = new URL(trimmed);
    const host = u.hostname.replace(/^www\./, "");

    if (host === "youtube.com" || host === "m.youtube.com") {
      const id = u.pathname.startsWith("/embed/")
        ? u.pathname.split("/embed/")[1]
        : u.searchParams.get("v");
      if (id) return { provider: "youtube", embedUrl: `https://www.youtube.com/embed/${id}` };
    }

    if (host === "youtu.be") {
      const id = u.pathname.slice(1);
      if (id) return { provider: "youtube", embedUrl: `https://www.youtube.com/embed/${id}` };
    }

    if (host === "vimeo.com") {
      const id = u.pathname.split("/").filter(Boolean)[0];
      if (id && /^\d+$/.test(id)) {
        return { provider: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}` };
      }
    }

    if (host === "player.vimeo.com") {
      const id = u.pathname.split("/video/")[1];
      if (id) return { provider: "vimeo", embedUrl: `https://player.vimeo.com/video/${id}` };
    }
  } catch {
    return null;
  }

  return null;
}
