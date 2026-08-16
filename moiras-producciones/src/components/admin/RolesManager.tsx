"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sileo } from "sileo";
import { ShieldCheck, Plus, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import PermisosMatrix from "./PermisosMatrix";
import type { Rol, RolPermiso } from "@/types";

type RolConUsuarios = Rol & { cantidad_usuarios: number };

export default function RolesManager({
  rolesIniciales,
  permisosIniciales,
}: {
  rolesIniciales: RolConUsuarios[];
  permisosIniciales: RolPermiso[];
}) {
  const router = useRouter();
  const [rolSeleccionado, setRolSeleccionado] = useState<RolConUsuarios | null>(null);
  const [dialogAbierto, setDialogAbierto] = useState<"crear" | RolConUsuarios | null>(null);
  const [nombre, setNombre] = useState("");
  const [descripcion, setDescripcion] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);

  function abrirCrear() {
    setNombre("");
    setDescripcion("");
    setDialogAbierto("crear");
  }

  function abrirEditar(rol: RolConUsuarios) {
    setNombre(rol.nombre);
    setDescripcion(rol.descripcion ?? "");
    setDialogAbierto(rol);
  }

  async function handleGuardar() {
    if (!nombre.trim()) {
      sileo.error({ title: "El nombre es obligatorio" });
      return;
    }
    setGuardando(true);
    try {
      const esEdicion = dialogAbierto !== "crear" && dialogAbierto !== null;
      const url = esEdicion ? `/api/admin/roles/${(dialogAbierto as RolConUsuarios).id}` : "/api/admin/roles";
      const res = await fetch(url, {
        method: esEdicion ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, descripcion: descripcion || undefined }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo guardar");

      sileo.success({ title: esEdicion ? "Rol actualizado" : "Rol creado" });
      setDialogAbierto(null);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo guardar" });
    } finally {
      setGuardando(false);
    }
  }

  async function handleEliminar(rol: RolConUsuarios) {
    if (!confirm(`¿Eliminar el rol "${rol.nombre}"?`)) return;
    setEliminandoId(rol.id);
    try {
      const res = await fetch(`/api/admin/roles/${rol.id}`, { method: "DELETE" });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "No se pudo eliminar");

      sileo.success({ title: "Rol eliminado" });
      if (rolSeleccionado?.id === rol.id) setRolSeleccionado(null);
      router.refresh();
    } catch (err) {
      sileo.error({ title: err instanceof Error ? err.message : "No se pudo eliminar" });
    } finally {
      setEliminandoId(null);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold text-foreground">Roles y permisos</h1>
        <Button onClick={abrirCrear}>
          <Plus className="h-4 w-4" />
          Crear rol
        </Button>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-muted border-b border-border">
            <tr>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Rol
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Descripción
              </th>
              <th className="text-left px-4 py-3 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                Usuarios
              </th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rolesIniciales.map((rol) => (
              <tr
                key={rol.id}
                onClick={() => !rol.es_admin && setRolSeleccionado(rol)}
                className={cn(
                  "transition-colors",
                  !rol.es_admin && "cursor-pointer hover:bg-muted/50",
                  rolSeleccionado?.id === rol.id && "bg-primary/5"
                )}
              >
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-foreground">{rol.nombre}</span>
                    {rol.es_admin && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-primary/15 text-primary">
                        <ShieldCheck className="h-3 w-3" /> Administrador
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3.5 text-muted-foreground">{rol.descripcion || "—"}</td>
                <td className="px-4 py-3.5 text-muted-foreground">{rol.cantidad_usuarios}</td>
                <td className="px-4 py-3.5">
                  {!rol.es_admin && (
                    <div className="flex items-center gap-1 justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation();
                          abrirEditar(rol);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        disabled={rol.cantidad_usuarios > 0 || eliminandoId === rol.id}
                        title={
                          rol.cantidad_usuarios > 0
                            ? `Reasigna a ${rol.cantidad_usuarios} usuario(s) antes de eliminar`
                            : "Eliminar rol"
                        }
                        onClick={(e) => {
                          e.stopPropagation();
                          handleEliminar(rol);
                        }}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {rolSeleccionado && (
        <PermisosMatrix
          key={rolSeleccionado.id}
          rol={rolSeleccionado}
          permisosDelRol={permisosIniciales.filter((p) => p.rol_id === rolSeleccionado.id)}
        />
      )}

      <Dialog open={dialogAbierto !== null} onOpenChange={(open) => !open && setDialogAbierto(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{dialogAbierto === "crear" ? "Crear rol" : "Editar rol"}</DialogTitle>
            <DialogDescription>
              Después de crearlo, elige el rol en la tabla para configurar sus permisos.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="nombre-rol">Nombre</Label>
              <Input id="nombre-rol" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="descripcion-rol">Descripción (opcional)</Label>
              <Textarea
                id="descripcion-rol"
                rows={2}
                value={descripcion}
                onChange={(e) => setDescripcion(e.target.value)}
              />
            </div>
          </div>

          <DialogFooter>
            <Button onClick={handleGuardar} disabled={guardando}>
              {guardando ? "Guardando..." : "Guardar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
