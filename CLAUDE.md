# Moira Producciones — instrucciones de arranque en un equipo nuevo

Un solo repo (`https://github.com/wuikols/moira-web`) contiene todo: blueprint de negocio,
configuración de agentes/skills, y el código real en la subcarpeta `moiras-producciones/`
(Next.js + Supabase). Antes eran dos repos separados; se fusionaron con `git subtree` para que
clonar sea un único paso — el historial de commits de `moiras-producciones/` se preservó
completo dentro de este repo (ver `git log -- moiras-producciones`).

El repo standalone `https://github.com/wuikols/moiras-producciones` puede seguir existiendo en
GitHub como archivo histórico, pero **ya no es la fuente de verdad** — no trabajar ahí.

Para clonar todo en un equipo nuevo:
```bash
git clone https://github.com/wuikols/moira-web.git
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
