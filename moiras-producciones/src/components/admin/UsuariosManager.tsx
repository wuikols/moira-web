"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import {
  KeyRound,
  ShieldCheck,
  UserPlus,
  Copy,
  Check,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PasswordInput } from "@/components/ui/password-input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn, formatCelularCL, formatRutMientrasEscribe, isValidRutCL, isValidEmail, isValidTelefonoCL } from "@/lib/utils";
import type { Rol, UsuarioCrmConRol } from "@/types";
import SelectorUbicacionChile from "./SelectorUbicacionChile";

interface Props {
  usuariosIniciales: UsuarioCrmConRol[];
  roles: Rol[];
}

type FormPerfil = {
  nombre_completo: string;
  email: string;
  rut: string;
  telefono_whatsapp: string;
  cargo: string;
  area: string;
  direccion: string;
  comuna: string;
  celular: string;
};

const PERFIL_VACIO: FormPerfil = {
  nombre_completo: "",
  email: "",
  rut: "",
  telefono_whatsapp: "",
  cargo: "",
  area: "",
  direccion: "",
  comuna: "",
  celular: "",
};

export default function UsuariosManager({ usuariosIniciales, roles }: Props) {
  const router = useRouter();
  const [usuarios, setUsuarios] = useState(usuariosIniciales);

  // usuariosIniciales cambia cuando router.refresh() vuelve a pedir los
  // datos al servidor (ej. tras crear un usuario) — sin este efecto, el
  // estado local se quedaría pegado en los datos de la primera carga y el
  // usuario nuevo no aparecería hasta recargar la página entera.
  useEffect(() => {
    setUsuarios(usuariosIniciales);
  }, [usuariosIniciales]);

  // Crear usuario
  const [username, setUsername] = useState("");
  const [perfil, setPerfil] = useState<FormPerfil>(PERFIL_VACIO);
  // Fuerza el remonte del selector de ubicación al limpiar el formulario tras crear.
  const [formKey, setFormKey] = useState(0);
  const [rolId, setRolId] = useState(roles[0]?.id ?? "");
  const [passwordModo, setPasswordModo] = useState<"auto" | "manual">("auto");
  const [passwordManual, setPasswordManual] = useState("");
  const [creando, setCreando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [rutTouched, setRutTouched] = useState(false);
  const [emailTouched, setEmailTouched] = useState(false);
  const [celularTouched, setCelularTouched] = useState(false);
  const rutValido = !perfil.rut || isValidRutCL(perfil.rut);
  const emailValido = !perfil.email || isValidEmail(perfil.email);
  const celularValido = !perfil.celular || isValidTelefonoCL(perfil.celular);

  // Credenciales generadas (post-crear / post-resetear)
  const [credenciales, setCredenciales] = useState<{ username: string; password: string } | null>(null);
  const [copiado, setCopiado] = useState(false);

  // Editar usuario
  const [editando, setEditando] = useState<UsuarioCrmConRol | null>(null);
  const [editForm, setEditForm] = useState<FormPerfil>(PERFIL_VACIO);
  const [editRolId, setEditRolId] = useState("");
  const [guardandoEdicion, setGuardandoEdicion] = useState(false);
  const [errorEdicion, setErrorEdicion] = useState<string | null>(null);
  const [rutTouchedEdit, setRutTouchedEdit] = useState(false);
  const [emailTouchedEdit, setEmailTouchedEdit] = useState(false);
  const [celularTouchedEdit, setCelularTouchedEdit] = useState(false);
  const rutValidoEdit = !editForm.rut || isValidRutCL(editForm.rut);
  const emailValidoEdit = !editForm.email || isValidEmail(editForm.email);
  const celularValidoEdit = !editForm.celular || isValidTelefonoCL(editForm.celular);

  // Regenerar contraseña
  const [passwordUser, setPasswordUser] = useState<UsuarioCrmConRol | null>(null);
  const [resetModo, setResetModo] = useState<"auto" | "manual">("auto");
  const [resetManual, setResetManual] = useState("");
  const [reseteando, setReseteando] = useState(false);

  // Eliminar
  const [eliminando, setEliminando] = useState<string | null>(null);

  function actualizarPerfil(campo: keyof FormPerfil, valor: string) {
    setPerfil((prev) => ({ ...prev, [campo]: valor }));
  }

  async function handleCrear(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (passwordModo === "manual" && passwordManual.length < 8) {
      setError("La contraseña manual debe tener al menos 8 caracteres");
      return;
    }
    if (!rutValido) {
      setError("El RUT ingresado no es válido");
      return;
    }
    if (!emailValido) {
      setError("El correo ingresado no es válido");
      return;
    }
    if (!celularValido) {
      setError("El celular ingresado no es válido");
      return;
    }

    setCreando(true);
    try {
      const res = await fetch("/api/admin/usuarios", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username,
          nombre_completo: perfil.nombre_completo,
          email: perfil.email,
          rut: perfil.rut || undefined,
          telefono_whatsapp: perfil.telefono_whatsapp || undefined,
          cargo: perfil.cargo || undefined,
          area: perfil.area || undefined,
          direccion: perfil.direccion || undefined,
          comuna: perfil.comuna || undefined,
          celular: perfil.celular || undefined,
          rol_id: rolId,
          password: passwordModo === "manual" ? passwordManual : undefined,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Error al crear usuario");

      if (body.passwordTemporal) {
        setCredenciales({ username: body.username, password: body.passwordTemporal });
      } else {
        sileo.success({ title: "Usuario creado con la contraseña que definiste" });
      }
      setUsername("");
      setPerfil(PERFIL_VACIO);
      setFormKey((k) => k + 1);
      setPasswordModo("auto");
      setPasswordManual("");
      router.refresh();
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al crear usuario";
      setError(msg);
      sileo.error({ title: msg });
    } finally {
      setCreando(false);
    }
  }

  async function handleCambiarRol(userId: string, nuevoRolId: string) {
    const nuevoRol = roles.find((r) => r.id === nuevoRolId);
    setUsuarios((prev) =>
      prev.map((u) => (u.id === userId && nuevoRol ? { ...u, rol_id: nuevoRolId, rol: nuevoRol } : u))
    );
    const res = await fetch(`/api/admin/usuarios/${userId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ rol_id: nuevoRolId }),
    });
    if (!res.ok) {
      sileo.error({ title: "No se pudo cambiar el rol" });
      router.refresh();
    } else {
      sileo.success({ title: "Rol actualizado" });
    }
  }

  async function handleToggleActivo(user: UsuarioCrmConRol) {
    const nuevoEstado = !user.activo;
    setUsuarios((prev) => prev.map((u) => (u.id === user.id ? { ...u, activo: nuevoEstado } : u)));
    const res = await fetch(`/api/admin/usuarios/${user.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ activo: nuevoEstado }),
    });
    if (!res.ok) {
      sileo.error({ title: "No se pudo actualizar el estado" });
      router.refresh();
    } else {
      sileo.success({ title: nuevoEstado ? "Usuario activado" : "Usuario desactivado" });
    }
  }

  function abrirEdicion(user: UsuarioCrmConRol) {
    setEditando(user);
    setEditForm({
      nombre_completo: user.nombre_completo,
      email: user.email,
      rut: user.rut ?? "",
      telefono_whatsapp: user.telefono_whatsapp ?? "",
      cargo: user.cargo ?? "",
      area: user.area ?? "",
      direccion: user.direccion ?? "",
      comuna: user.comuna ?? "",
      celular: user.celular ?? "",
    });
    setEditRolId(user.rol_id);
    setErrorEdicion(null);
  }

  async function handleGuardarEdicion() {
    if (!editando) return;
    if (!rutValidoEdit) {
      setErrorEdicion("El RUT ingresado no es válido");
      return;
    }
    if (!emailValidoEdit) {
      setErrorEdicion("El correo ingresado no es válido");
      return;
    }
    if (!celularValidoEdit) {
      setErrorEdicion("El celular ingresado no es válido");
      return;
    }
    setGuardandoEdicion(true);
    setErrorEdicion(null);
    try {
      const res = await fetch(`/api/admin/usuarios/${editando.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre_completo: editForm.nombre_completo,
          email: editForm.email,
          rut: editForm.rut || null,
          telefono_whatsapp: editForm.telefono_whatsapp || null,
          cargo: editForm.cargo || null,
          area: editForm.area || null,
          direccion: editForm.direccion || null,
          comuna: editForm.comuna || null,
          celular: editForm.celular || null,
          rol_id: editRolId,
        }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "Error al guardar cambios");

      setUsuarios((prev) => prev.map((u) => (u.id === editando.id ? { ...u, ...body.data } : u)));
      setEditando(null);
      router.refresh();
      sileo.success({ title: "Usuario actualizado" });
    } catch (err) {
      setErrorEdicion(err instanceof Error ? err.message : "Error al guardar cambios");
    } finally {
      setGuardandoEdicion(false);
    }
  }

  function abrirResetPassword(user: UsuarioCrmConRol) {
    setPasswordUser(user);
    setResetModo("auto");
    setResetManual("");
  }

  async function handleConfirmarReset() {
    if (!passwordUser) return;
    if (resetModo === "manual" && resetManual.length < 8) {
      sileo.error({ title: "La contraseña manual debe tener al menos 8 caracteres" });
      return;
    }

    setReseteando(true);
    try {
      const res = await fetch(`/api/admin/usuarios/${passwordUser.id}/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: resetModo === "manual" ? resetManual : undefined }),
      });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "No se pudo resetear la contraseña");

      setPasswordUser(null);
      if (body.passwordTemporal) {
        setCredenciales({ username: passwordUser.username, password: body.passwordTemporal });
      } else {
        sileo.success({ title: "Contraseña actualizada" });
      }
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo resetear la contraseña" });
    } finally {
      setReseteando(false);
    }
  }

  async function handleEliminar(user: UsuarioCrmConRol) {
    if (
      !confirm(
        `¿Eliminar a ${user.nombre_completo} (${user.username})? Esta acción no se puede deshacer.`
      )
    )
      return;

    setEliminando(user.id);
    try {
      const res = await fetch(`/api/admin/usuarios/${user.id}`, { method: "DELETE" });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error ?? "No se pudo eliminar el usuario");

      setUsuarios((prev) => prev.filter((u) => u.id !== user.id));
      sileo.success({ title: "Usuario eliminado" });
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo eliminar el usuario" });
    } finally {
      setEliminando(null);
    }
  }

  function copiarCredenciales() {
    if (!credenciales) return;
    navigator.clipboard.writeText(
      `Usuario: ${credenciales.username}\nContraseña temporal: ${credenciales.password}`
    );
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-heading text-2xl text-foreground mb-1">Usuarios y permisos</h1>
        <p className="text-muted-foreground text-sm">
          Crea cuentas para tu equipo y decide qué puede hacer cada rol.
        </p>
      </div>

      {/* Crear usuario */}
      <div className="bg-card rounded-xl border border-border p-5">
        <h2 className="font-semibold text-foreground mb-4 flex items-center gap-2">
          <UserPlus className="h-4 w-4" />
          Crear usuario
        </h2>
        <form onSubmit={handleCrear} className="flex flex-col gap-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-username">Usuario</Label>
              <Input
                id="new-username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="maria.perez"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-nombre">Nombre completo</Label>
              <Input
                id="new-nombre"
                value={perfil.nombre_completo}
                onChange={(e) => actualizarPerfil("nombre_completo", e.target.value)}
                placeholder="María Pérez"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-email">Correo</Label>
              <Input
                id="new-email"
                type="email"
                value={perfil.email}
                onChange={(e) => actualizarPerfil("email", e.target.value)}
                onBlur={() => setEmailTouched(true)}
                aria-invalid={emailTouched && !emailValido}
                placeholder="maria@moirasproducciones.cl"
                required
              />
              {emailTouched && !emailValido && (
                <span className="text-xs text-destructive">Ingresa un correo válido, con @ y dominio.</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-rut">RUT</Label>
              <Input
                id="new-rut"
                placeholder="12.345.678-9"
                value={perfil.rut}
                onChange={(e) => actualizarPerfil("rut", formatRutMientrasEscribe(e.target.value))}
                onBlur={() => setRutTouched(true)}
                aria-invalid={rutTouched && !rutValido}
              />
              {rutTouched && !rutValido && (
                <span className="text-xs text-destructive">El RUT ingresado no es válido.</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Rol</Label>
              <Select value={rolId} onValueChange={(v) => setRolId(v ?? "")}>
                <SelectTrigger>
                  <SelectValue placeholder="Selecciona un rol">
                    {(v: string) => roles.find((r) => r.id === v)?.nombre}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {roles.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-cargo">Cargo</Label>
              <Input
                id="new-cargo"
                value={perfil.cargo}
                onChange={(e) => actualizarPerfil("cargo", e.target.value)}
                placeholder="Ejecutiva de Ventas"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-area">Área</Label>
              <Input
                id="new-area"
                value={perfil.area}
                onChange={(e) => actualizarPerfil("area", e.target.value)}
                placeholder="Comercial"
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-celular">Celular</Label>
              <Input
                id="new-celular"
                value={perfil.celular}
                onChange={(e) => actualizarPerfil("celular", formatCelularCL(e.target.value))}
                onBlur={() => setCelularTouched(true)}
                aria-invalid={celularTouched && !celularValido}
                placeholder="+56 9 1234 5678"
              />
              {celularTouched && !celularValido && (
                <span className="text-xs text-destructive">Ingresa un celular chileno completo, ej: +56 9 1234 5678.</span>
              )}
            </div>
          </div>

          <SelectorUbicacionChile
            key={formKey}
            comuna={perfil.comuna}
            onChange={(comuna) => setPerfil((p) => ({ ...p, comuna }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="new-direccion">Dirección</Label>
              <Input
                id="new-direccion"
                value={perfil.direccion}
                onChange={(e) => actualizarPerfil("direccion", e.target.value)}
                placeholder="Av. Siempre Viva 123, Santiago"
              />
            </div>
          </div>

          {/* Contraseña */}
          <div className="rounded-lg border border-border p-4 flex flex-col gap-3">
            <Label>Contraseña</Label>
            <div className="flex gap-4 text-sm">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={passwordModo === "auto"}
                  onChange={() => setPasswordModo("auto")}
                  className="accent-primary"
                />
                Generar automáticamente
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  checked={passwordModo === "manual"}
                  onChange={() => setPasswordModo("manual")}
                  className="accent-primary"
                />
                Definir manualmente
              </label>
            </div>
            {passwordModo === "manual" && (
              <PasswordInput
                value={passwordManual}
                onChange={(e) => setPasswordManual(e.target.value)}
                placeholder="Mínimo 8 caracteres"
                className="max-w-xs"
              />
            )}
          </div>

          <Button type="submit" disabled={creando || !rolId} className="self-start">
            {creando ? "Creando..." : "Crear usuario"}
          </Button>
        </form>
        {error && (
          <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2 mt-3">
            {error}
          </p>
        )}
      </div>

      {/* Lista de usuarios */}
      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted-foreground">
                <th className="px-4 py-3 font-medium">Usuario</th>
                <th className="px-4 py-3 font-medium">Nombre</th>
                <th className="px-4 py-3 font-medium">Cargo</th>
                <th className="px-4 py-3 font-medium">Correo</th>
                <th className="px-4 py-3 font-medium">Rol</th>
                <th className="px-4 py-3 font-medium">Estado</th>
                <th className="px-4 py-3 font-medium text-right">Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuarios.map((u) => (
                <tr key={u.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3 font-medium text-foreground">{u.username}</td>
                  <td className="px-4 py-3 text-foreground">{u.nombre_completo}</td>
                  <td className="px-4 py-3 text-muted-foreground">{u.cargo || "—"}</td>
                  <td className="px-4 py-3 text-muted-foreground">{u.email}</td>
                  <td className="px-4 py-3">
                    <Select value={u.rol_id} onValueChange={(v) => v && handleCambiarRol(u.id, v)}>
                      <SelectTrigger size="sm">
                        <SelectValue>
                          {(v: string) => roles.find((r) => r.id === v)?.nombre}
                        </SelectValue>
                      </SelectTrigger>
                      <SelectContent>
                        {roles.map((r) => (
                          <SelectItem key={r.id} value={r.id}>
                            {r.nombre}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => handleToggleActivo(u)}
                      className={cn(
                        "flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition-colors",
                        u.activo
                          ? "bg-success/10 text-success"
                          : "bg-muted text-muted-foreground"
                      )}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {u.activo ? "Activo" : "Desactivado"}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center justify-end gap-3">
                      <button
                        onClick={() => abrirEdicion(u)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </button>
                      <button
                        onClick={() => abrirResetPassword(u)}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary transition-colors"
                      >
                        <KeyRound className="h-3.5 w-3.5" />
                        Clave
                      </button>
                      <button
                        onClick={() => handleEliminar(u)}
                        disabled={eliminando === u.id}
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-destructive transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Eliminar
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Credenciales generadas */}
      <Dialog open={!!credenciales} onOpenChange={(open) => !open && setCredenciales(null)}>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Credenciales generadas</DialogTitle>
            <DialogDescription>
              Guarda o copia esta contraseña ahora — no se puede volver a ver.
              Compártela con la persona por un canal seguro.
            </DialogDescription>
          </DialogHeader>
          <div className="bg-muted rounded-lg p-4 font-mono text-sm flex flex-col gap-1">
            <span>
              <span className="text-muted-foreground">Usuario: </span>
              {credenciales?.username}
            </span>
            <span>
              <span className="text-muted-foreground">Contraseña: </span>
              {credenciales?.password}
            </span>
          </div>
          <div className="flex justify-between items-center">
            <Button variant="outline" size="sm" onClick={copiarCredenciales}>
              {copiado ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copiado ? "Copiado" : "Copiar"}
            </Button>
            <Button size="sm" onClick={() => setCredenciales(null)}>
              Listo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Editar usuario */}
      <Dialog open={!!editando} onOpenChange={(open) => !open && setEditando(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar usuario</DialogTitle>
            <DialogDescription>
              {editando?.username} — actualiza su información y permisos.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-nombre">Nombre completo</Label>
              <Input
                id="edit-nombre"
                value={editForm.nombre_completo}
                onChange={(e) => setEditForm((f) => ({ ...f, nombre_completo: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-email">Correo</Label>
              <Input
                id="edit-email"
                type="email"
                value={editForm.email}
                onChange={(e) => setEditForm((f) => ({ ...f, email: e.target.value }))}
                onBlur={() => setEmailTouchedEdit(true)}
                aria-invalid={emailTouchedEdit && !emailValidoEdit}
              />
              {emailTouchedEdit && !emailValidoEdit && (
                <span className="text-xs text-destructive">Ingresa un correo válido, con @ y dominio.</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-rut">RUT</Label>
              <Input
                id="edit-rut"
                placeholder="12.345.678-9"
                value={editForm.rut}
                onChange={(e) => setEditForm((f) => ({ ...f, rut: formatRutMientrasEscribe(e.target.value) }))}
                onBlur={() => setRutTouchedEdit(true)}
                aria-invalid={rutTouchedEdit && !rutValidoEdit}
              />
              {rutTouchedEdit && !rutValidoEdit && (
                <span className="text-xs text-destructive">El RUT ingresado no es válido.</span>
              )}
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-cargo">Cargo</Label>
              <Input
                id="edit-cargo"
                value={editForm.cargo}
                onChange={(e) => setEditForm((f) => ({ ...f, cargo: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-area">Área</Label>
              <Input
                id="edit-area"
                value={editForm.area}
                onChange={(e) => setEditForm((f) => ({ ...f, area: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="edit-celular">Celular</Label>
              <Input
                id="edit-celular"
                value={editForm.celular}
                onChange={(e) => setEditForm((f) => ({ ...f, celular: formatCelularCL(e.target.value) }))}
                onBlur={() => setCelularTouchedEdit(true)}
                aria-invalid={celularTouchedEdit && !celularValidoEdit}
              />
              {celularTouchedEdit && !celularValidoEdit && (
                <span className="text-xs text-destructive">Ingresa un celular chileno completo, ej: +56 9 1234 5678.</span>
              )}
            </div>
          </div>

          <SelectorUbicacionChile
            key={editando?.id}
            comuna={editForm.comuna}
            onChange={(comuna) => setEditForm((f) => ({ ...f, comuna }))}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label htmlFor="edit-direccion">Dirección</Label>
              <Input
                id="edit-direccion"
                value={editForm.direccion}
                onChange={(e) => setEditForm((f) => ({ ...f, direccion: e.target.value }))}
              />
            </div>
            <div className="flex flex-col gap-1.5 sm:col-span-2">
              <Label>Rol</Label>
              <Select value={editRolId} onValueChange={(v) => v && setEditRolId(v)}>
                <SelectTrigger>
                  <SelectValue>{(v: string) => roles.find((r) => r.id === v)?.nombre}</SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {roles.map((r) => (
                    <SelectItem key={r.id} value={r.id}>
                      {r.nombre}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {errorEdicion && (
            <p className="text-sm text-destructive bg-destructive/10 rounded-lg px-3 py-2">
              {errorEdicion}
            </p>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setEditando(null)}>
              Cancelar
            </Button>
            <Button onClick={handleGuardarEdicion} disabled={guardandoEdicion}>
              {guardandoEdicion ? "Guardando..." : "Guardar cambios"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Regenerar contraseña */}
      <Dialog open={!!passwordUser} onOpenChange={(open) => !open && setPasswordUser(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Regenerar contraseña</DialogTitle>
            <DialogDescription>{passwordUser?.username}</DialogDescription>
          </DialogHeader>

          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={resetModo === "auto"}
                onChange={() => setResetModo("auto")}
                className="accent-primary"
              />
              Generar automáticamente
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="radio"
                checked={resetModo === "manual"}
                onChange={() => setResetModo("manual")}
                className="accent-primary"
              />
              Definir manualmente
            </label>
          </div>

          {resetModo === "manual" && (
            <PasswordInput
              value={resetManual}
              onChange={(e) => setResetManual(e.target.value)}
              placeholder="Mínimo 8 caracteres"
              autoFocus
            />
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setPasswordUser(null)}>
              Cancelar
            </Button>
            <Button onClick={handleConfirmarReset} disabled={reseteando}>
              {reseteando ? "Actualizando..." : "Actualizar contraseña"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
