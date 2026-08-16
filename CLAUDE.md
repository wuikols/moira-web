# Moira Producciones — instrucciones de arranque en un equipo nuevo

Esta carpeta es el "contenedor" del proyecto: blueprint de negocio y configuración de
agentes/skills. El código real vive en la subcarpeta `moiras-producciones/`, que es **un repo
git separado** con su propio remoto:

- Este repo (Moira WEB): `https://github.com/wuikols/moira-web` — docs + tooling
- Código real: `https://github.com/wuikols/moiras-producciones` — Next.js + Supabase

Para clonar todo en un equipo nuevo:
```bash
git clone https://github.com/wuikols/moira-web.git
cd moira-web
git clone https://github.com/wuikols/moiras-producciones.git
```

## Variables de entorno (secretos) — cifradas en el repo de código
Dentro de `moiras-producciones/`, los archivos `.env.local` y `.env.production.check` tienen
secretos reales (Supabase, WhatsApp Business, Resend, Groq/OpenRouter/NVIDIA, Apify). Están
cifrados con GPG (AES256 simétrico) como `.env.local.gpg` y `.env.production.check.gpg`.

**Para descifrarlos:**
```bash
cd moiras-producciones
gpg --batch --yes --decrypt --passphrase "LA_PASSPHRASE" .env.local.gpg > .env.local
gpg --batch --yes --decrypt --passphrase "LA_PASSPHRASE" .env.production.check.gpg > .env.production.check
```
La passphrase la tiene el usuario en su gestor de contraseñas, entrada
**"Moira Producciones — .env.gpg"**.

No hay base de datos local que restaurar — el proyecto usa **Supabase** (managed), los datos
ya están en la nube; solo se necesitan las credenciales de arriba para conectarse.

## Levantar el entorno local
```bash
cd moiras-producciones
pnpm install
pnpm dev      # http://localhost:3000
```

## Contexto del proyecto
- `moiras-producciones-blueprint.md` — blueprint completo del negocio/producto.
- `moiras-producciones/CLAUDE.md` — arquitectura técnica del código (stack, rutas, design
  system, reglas no negociables). Léelo antes de tocar código.
- `.agents/`, `.claude/` — configuración de skills/agentes de este workspace (no contienen
  secretos).
