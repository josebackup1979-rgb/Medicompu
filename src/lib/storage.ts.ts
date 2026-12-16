import type { CierreAtencionInput, NuevaOrdenInput, OrdenServicio } from "@/types/medicompu";

const STORAGE_KEY = "medicompu_ordenes_v1";

function esEntornoCliente(): boolean {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

function obtenerFechaHoyISO(): string {
  const ahora = new Date();
  const anio = ahora.getFullYear();
  const mes = String(ahora.getMonth() + 1).padStart(2, "0");
  const dia = String(ahora.getDate()).padStart(2, "0");
  return `${anio}-${mes}-${dia}`;
}

function sumarMesesAFecha(fechaBaseISO: string, meses: number): string {
  const [anio, mes, dia] = fechaBaseISO.split("-").map(Number);
  const fecha = new Date(anio, (mes || 1) - 1 + meses, dia || 1);
  const y = fecha.getFullYear();
  const m = String(fecha.getMonth() + 1).padStart(2, "0");
  const d = String(fecha.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function generarCodigoServicio(ordenesExistentes: OrdenServicio[]): string {
  const hoy = new Date();
  const yyyymmdd = `${hoy.getFullYear()}${String(hoy.getMonth() + 1).padStart(2, "0")}${String(
    hoy.getDate()
  ).padStart(2, "0")}`;
  const prefijo = `MED-${yyyymmdd}-`;

  let maxCorrelativo = 0;
  for (const orden of ordenesExistentes) {
    if (orden.codigo.startsWith(prefijo)) {
      const parteFinal = orden.codigo.slice(prefijo.length);
      const numero = Number.parseInt(parteFinal, 10);
      if (!Number.isNaN(numero) && numero > maxCorrelativo) {
        maxCorrelativo = numero;
      }
    }
  }

  const siguiente = String(maxCorrelativo + 1).padStart(3, "0");
  return `${prefijo}${siguiente}`;
}

export function cargarOrdenes(): OrdenServicio[] {
  if (!esEntornoCliente()) return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OrdenServicio[]) : [];
  } catch {
    return [];
  }
}

export function guardarOrdenes(ordenes: OrdenServicio[]): void {
  if (!esEntornoCliente()) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(ordenes));
  } catch {
    // Evita fallos si el almacenamiento está lleno o bloqueado
  }
}

export function crearOrdenServicio(input: NuevaOrdenInput): OrdenServicio[] {
  const actuales = cargarOrdenes();
  const fechaCreacion = obtenerFechaHoyISO();
  const codigo = generarCodigoServicio(actuales);
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

  const nueva: OrdenServicio = {
    id,
    codigo,
    fechaCreacion,
    cliente: {
      nombre: input.cliente.nombre.trim(),
      documento: input.cliente.documento.trim(),
      telefono: input.cliente.telefono.trim(),
      correo: input.cliente.correo.trim(),
    },
    equipo: {
      tipoEquipo: input.equipo.tipoEquipo.trim(),
      marcaModelo: input.equipo.marcaModelo.trim(),
      serie: input.equipo.serie.trim(),
    },
    tipoItem: input.tipoItem,
    solicitudInicial: input.solicitudInicial.trim(),
    estado: "En proceso",
    trabajoRealizado: "",
    garantiaActiva: false,
    garantiaMeses: 0,
    fechaFinGarantia: null,
  };

  const actualizadas = [nueva, ...actuales];
  guardarOrdenes(actualizadas);
  return actualizadas;
}

export function actualizarCierreOrden(input: CierreAtencionInput): OrdenServicio[] {
  const actuales = cargarOrdenes();
  const actualizadas = actuales.map((orden) => {
    if (orden.id !== input.ordenId) return orden;

    const mesesValidos = input.garantiaActiva ? Math.max(1, input.garantiaMeses || 3) : 0;
    const fechaFinGarantia = input.garantiaActiva
      ? sumarMesesAFecha(obtenerFechaHoyISO(), mesesValidos)
      : null;

    return {
      ...orden,
      trabajoRealizado: input.trabajoRealizado.trim(),
      garantiaActiva: input.garantiaActiva,
      garantiaMeses: mesesValidos,
      fechaFinGarantia,
      estado: input.marcarListo ? ("Listo para notificar" as const) : orden.estado,
    };
  });

  guardarOrdenes(actualizadas);
  return actualizadas;
}

export function cambiarEstadoOrden(ordenId: string, estado: OrdenServicio["estado"]): OrdenServicio[] {
  const actuales = cargarOrdenes();
  const actualizadas = actuales.map((orden) =>
    orden.id === ordenId ? { ...orden, estado } : orden
  );
  guardarOrdenes(actualizadas);
  return actualizadas;
}

export function obtenerExpedientePorCodigo(
  ordenes: OrdenServicio[],
  codigoBuscado: string
): { ordenPrincipal: OrdenServicio | null; historialCliente: OrdenServicio[] } {
  const limpio = codigoBuscado.trim().toUpperCase();
  if (!limpio) {
    return { ordenPrincipal: null, historialCliente: [] };
  }

  const ordenPrincipal =
    ordenes.find((o) => o.codigo.toUpperCase() === limpio) ??
    ordenes.find((o) => o.codigo.toUpperCase().includes(limpio)) ??
    null;

  if (!ordenPrincipal) {
    return { ordenPrincipal: null, historialCliente: [] };
  }

  const doc = ordenPrincipal.cliente.documento.trim().toLowerCase();
  const correo = ordenPrincipal.cliente.correo.trim().toLowerCase();
  const nombre = ordenPrincipal.cliente.nombre.trim().toLowerCase();

  const historialCliente = ordenes.filter((o) => {
    const mismoDoc = doc && o.cliente.documento.trim().toLowerCase() === doc;
    const mismoCorreo = correo && o.cliente.correo.trim().toLowerCase() === correo;
    const mismoNombre = !doc && !correo && nombre && o.cliente.nombre.trim().toLowerCase() === nombre;
    return Boolean(mismoDoc || mismoCorreo || mismoNombre);
  });

  return { ordenPrincipal, historialCliente };
}
