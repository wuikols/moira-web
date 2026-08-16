import ffmpeg from "fluent-ffmpeg";
import ffmpegPath from "@ffmpeg-installer/ffmpeg";
import { writeFile, readFile, unlink } from "fs/promises";
import { tmpdir } from "os";
import path from "path";

ffmpeg.setFfmpegPath(ffmpegPath.path);

/**
 * Extrae el primer fotograma de un video como imagen JPEG. Devuelve null si
 * falla (video corrupto, formato no soportado, etc.) — nunca lanza.
 */
export async function extraerPrimerFotograma(videoBuffer: ArrayBuffer): Promise<Buffer | null> {
  const id = crypto.randomUUID();
  const videoPath = path.join(tmpdir(), `${id}.mp4`);
  const framePath = path.join(tmpdir(), `${id}.jpg`);

  try {
    await writeFile(videoPath, Buffer.from(videoBuffer));

    await new Promise<void>((resolve, reject) => {
      ffmpeg(videoPath)
        .screenshots({ count: 1, timestamps: [0], filename: `${id}.jpg`, folder: tmpdir() })
        .on("end", () => resolve())
        .on("error", (err) => reject(err));
    });

    const frame = await readFile(framePath);
    return frame;
  } catch (err) {
    console.error("Error extrayendo fotograma de video:", err);
    return null;
  } finally {
    await unlink(videoPath).catch(() => {});
    await unlink(framePath).catch(() => {});
  }
}
