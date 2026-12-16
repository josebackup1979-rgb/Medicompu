export type TipoItem = "Servicio" | "Software" | "Repuesto";
export type EstadoAtencion = "En proceso" | "Listo para notificar" | "Entregado";

export interface ClienteInfo {
  nombre: string;
  documento: string; // DNI o RUC
  telefono: string;
  correo: string;
}

export interface EquipoInfo {
  tipoEquipo: string; // PC, Laptop, Impresora, etc.
  marcaModelo: string;
  serie: string;
}

export interface OrdenServicio {
  id: string;
  codigo: string; // Ej: MED-20261215-001
  fechaCreacion: string; // YYYY-MM-DD
  cliente: ClienteInfo;
  equipo: EquipoInfo;
  tipoItem: TipoItem;
  solicitudInicial: string;
  estado: EstadoAtencion;
  trabajoRealizado: string;
  garantiaActiva: boolean;
  garantiaMeses: number;
  fechaFinGarantia: string | null;
}

export interface NuevaOrdenInput {
  cliente: ClienteInfo;
  equipo: EquipoInfo;
  tipoItem: TipoItem;
  solicitudInicial: string;
}

export interface CierreAtencionInput {
  ordenId: string;
  trabajoRealizado: string;
  garantiaActiva: boolean;
  garantiaMeses: number;
  marcarListo: boolean;
}
