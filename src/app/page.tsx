"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  actualizarCierreOrden,
  cambiarEstadoOrden,
  cargarOrdenes,
  crearOrdenServicio,
  obtenerExpedientePorCodigo,
} from "@/lib/storage";
import type { EstadoAtencion, OrdenServicio, TipoItem } from "@/types/medicompu";

export default function MedicompuPage() {
  const [ordenes, setOrdenes] = useState<OrdenServicio[]>([]);
  const [hidratado, setHidratado] = useState(false);

  // Formulario de nueva orden
  const [nombre, setNombre] = useState("");
  const [documento, setDocumento] = useState("");
  const [telefono, setTelefono] = useState("");
  const [correo, setCorreo] = useState("");
  const [tipoEquipo, setTipoEquipo] = useState("Laptop");
  const [marcaModelo, setMarcaModelo] = useState("");
  const [serie, setSerie] = useState("");
  const [tipoItem, setTipoItem] = useState<TipoItem>("Servicio");
  const [solicitudInicial, setSolicitudInicial] = useState("");
  const [mensajeFeedback, setMensajeFeedback] = useState<string | null>(null);

  // Selección para registrar trabajo / garantía / estado
  const [ordenSeleccionadaId, setOrdenSeleccionadaId] = useState<string>("");
  const [trabajoRealizado, setTrabajoRealizado] = useState("");
  const [garantiaActiva, setGarantiaActiva] = useState(false);
  const [garantiaMeses, setGarantiaMeses] = useState(3);
  const [marcarListo, setMarcarListo] = useState(true);

  // Búsqueda por código e historial por cliente
  const [codigoBusqueda, setCodigoBusqueda] = useState("");

  useEffect(() => {
    const datos = cargarOrdenes();
    setOrdenes(datos);
    if (datos.length > 0) {
      setOrdenSeleccionadaId(datos[0].id);
      setTrabajoRealizado(datos[0].trabajoRealizado);
      setGarantiaActiva(datos[0].garantiaActiva);
      setGarantiaMeses(datos[0].garantiaMeses || 3);
      setMarcarListo(datos[0].estado === "Listo para notificar");
    }
    setHidratado(true);
  }, []);

  const ordenSeleccionada = useMemo(
    () => ordenes.find((o) => o.id === ordenSeleccionadaId) ?? null,
    [ordenes, ordenSeleccionadaId]
  );

  const seleccionarOrdenParaGestion = (orden: OrdenServicio) => {
    setOrdenSeleccionadaId(orden.id);
    setTrabajoRealizado(orden.trabajoRealizado);
    setGarantiaActiva(orden.garantiaActiva);
    setGarantiaMeses(orden.garantiaMeses || 3);
    setMarcarListo(orden.estado === "Listo para notificar");
  };

  const handleCrearOrden = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim() || !solicitudInicial.trim()) {
      setMensajeFeedback("Ingresa al menos el nombre del cliente y la solicitud/detalle.");
      return;
    }

    const actualizadas = crearOrdenServicio({
      cliente: { nombre, documento, telefono, correo },
      equipo: { tipoEquipo, marcaModelo, serie },
      tipoItem,
      solicitudInicial,
    });

    setOrdenes(actualizadas);
    const creada = actualizadas[0];
    if (creada) {
      seleccionarOrdenParaGestion(creada);
      setCodigoBusqueda(creada.codigo);
      setMensajeFeedback(`Orden generada con código ${creada.codigo} (Estado: En proceso).`);
    }

    setSolicitudInicial("");
    setMarcaModelo("");
    setSerie("");
  };

  const handleGuardarCierre = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ordenSeleccionada) return;

    const actualizadas = actualizarCierreOrden({
      ordenId: ordenSeleccionada.id,
      trabajoRealizado,
      garantiaActiva,
      garantiaMeses,
      marcarListo,
    });

    setOrdenes(actualizadas);
    setMensajeFeedback(`Actualización guardada para la orden ${ordenSeleccionada.codigo}.`);
  };

  const handleEstadoRapido = (ordenId: string, estado: EstadoAtencion) => {
    const actualizadas = cambiarEstadoOrden(ordenId, estado);
    setOrdenes(actualizadas);
    setMensajeFeedback(`Estado actualizado a "${estado}".`);
  };

  const expediente = useMemo(
    () => obtenerExpedientePorCodigo(ordenes, codigoBusqueda),
    [ordenes, codigoBusqueda]
  );

  return (
    <main className="min-h-screen bg-slate-50 p-4 md:p-8 text-slate-900">
      <div className="mx-auto max-w-6xl space-y-6">
        <header className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Medicompu — Gestión de Servicios Técnicos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Registro de clientes, órdenes con código automático, garantías, estados e historial por código.
          </p>
          {mensajeFeedback && (
            <div className="mt-3 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-sm text-blue-900">
              {mensajeFeedback}
            </div>
          )}
        </header>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {/* 1. Registro de Cliente, Equipo y Nueva Orden */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">1. Nueva Orden de Servicio</h2>
            <form onSubmit={handleCrearOrden} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Nombre / Razón Social *</label>
                  <input
                    type="text"
                    required
                    value={nombre}
                    onChange={(e) => setNombre(e.target.value)}
                    placeholder="Ej. Carlos Mendoza"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">DNI o RUC</label>
                  <input
                    type="text"
                    value={documento}
                    onChange={(e) => setDocumento(e.target.value)}
                    placeholder="Ej. 45891230 o 20601234567"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Teléfono</label>
                  <input
                    type="text"
                    value={telefono}
                    onChange={(e) => setTelefono(e.target.value)}
                    placeholder="Ej. 987654321"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Correo electrónico</label>
                  <input
                    type="email"
                    value={correo}
                    onChange={(e) => setCorreo(e.target.value)}
                    placeholder="cliente@correo.com"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Tipo de equipo</label>
                  <input
                    type="text"
                    value={tipoEquipo}
                    onChange={(e) => setTipoEquipo(e.target.value)}
                    placeholder="Laptop / PC / Impresora"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">Marca y modelo</label>
                  <input
                    type="text"
                    value={marcaModelo}
                    onChange={(e) => setMarcaModelo(e.target.value)}
                    placeholder="HP Pavilion / Epson L3250"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700">N° de serie</label>
                  <input
                    type="text"
                    value={serie}
                    onChange={(e) => setSerie(e.target.value)}
                    placeholder="Opcional"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
                <div>
                  <label className="block text-xs font-medium text-slate-700">Asignación</label>
                  <select
                    value={tipoItem}
                    onChange={(e) => setTipoItem(e.target.value as TipoItem)}
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="Servicio">Servicio</option>
                    <option value="Software">Software</option>
                    <option value="Repuesto">Repuesto</option>
                  </select>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700">
                    Detalle de solicitud / diagnóstico inicial *
                  </label>
                  <input
                    type="text"
                    required
                    value={solicitudInicial}
                    onChange={(e) => setSolicitudInicial(e.target.value)}
                    placeholder="Ej. Instalación de Office, mantenimiento preventivo o cambio de SSD"
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="mt-2 w-full rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-slate-800"
              >
                Generar Orden (Estado inicial: En proceso)
              </button>
            </form>
          </section>

          {/* 2. Registro de Trabajo Realizado, Garantía y Estado */}
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">2. Atención, Garantía y Notificación</h2>

            {!ordenSeleccionada ? (
              <p className="mt-4 text-sm text-slate-500">
                Crea o selecciona una orden para registrar el trabajo realizado y activar garantía.
              </p>
            ) : (
              <form onSubmit={handleGuardarCierre} className="mt-4 space-y-3">
                <div className="rounded-lg bg-slate-100 p-3 text-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-slate-900">{ordenSeleccionada.codigo}</span>
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-slate-800 border border-slate-200">
                      {ordenSeleccionada.estado}
                    </span>
                  </div>
                  <p className="mt-1 text-slate-700">
                    {ordenSeleccionada.cliente.nombre} — {ordenSeleccionada.equipo.tipoEquipo}{" "}
                    {ordenSeleccionada.equipo.marcaModelo}
                  </p>
                  <p className="text-xs text-slate-500">
                    {ordenSeleccionada.tipoItem}: {ordenSeleccionada.solicitudInicial}
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700">
                    Trabajo realizado / solución aplicada
                  </label>
                  <textarea
                    rows={3}
                    value={trabajoRealizado}
                    onChange={(e) => setTrabajoRealizado(e.target.value)}
                    placeholder="Describe la reparación, instalación o repuesto colocado..."
                    className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-4 rounded-lg border border-slate-200 p-3">
                  <label className="flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      checked={garantiaActiva}
                      onChange={(e) => setGarantiaActiva(e.target.checked)}
                    />
                    Activar garantía
                  </label>

                  {garantiaActiva && (
                    <label className="flex items-center gap-2 text-sm">
                      <span>Duración (meses):</span>
                      <input
                        type="number"
                        min={1}
                        max={36}
                        value={garantiaMeses}
                        onChange={(e) => setGarantiaMeses(Number(e.target.value) || 1)}
                        className="w-20 rounded border border-slate-300 px-2 py-1 text-sm"
                      />
                    </label>
                  )}
                </div>

                <label className="flex items-center gap-2 text-sm font-medium">
                  <input
                    type="checkbox"
                    checked={marcarListo}
                    onChange={(e) => setMarcarListo(e.target.checked)}
                  />
                  Marcar equipo como &ldquo;Listo para notificar&rdquo; al cliente
                </label>

                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="submit"
                    className="flex-1 rounded-lg bg-blue-700 px-4 py-2 text-sm font-medium text-white hover:bg-blue-800"
                  >
                    Guardar Atención y Garantía
                  </button>
                  {ordenSeleccionada.estado !== "Entregado" && (
                    <button
                      type="button"
                      onClick={() => handleEstadoRapido(ordenSeleccionada.id, "Entregado")}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      Marcar Entregado
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        </div>

        {/* 3. Búsqueda por Código e Historial Completo del Cliente */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">3. Consulta por Código e Historial del Cliente</h2>
          <div className="mt-3 flex flex-col gap-2 sm:flex-row">
            <input
              type="text"
              value={codigoBusqueda}
              onChange={(e) => setCodigoBusqueda(e.target.value)}
              placeholder="Buscar por código (ej. MED-20261215-001)"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
            />
            {codigoBusqueda && (
              <button
                type="button"
                onClick={() => setCodigoBusqueda("")}
                className="rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
              >
                Limpiar
              </button>
            )}
          </div>

          {codigoBusqueda.trim() !== "" && (
            <div className="mt-4">
              {!expediente.ordenPrincipal ? (
                <p className="text-sm text-slate-500">No se encontró ninguna orden con ese código.</p>
              ) : (
                <div className="space-y-3">
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                    <p className="font-semibold text-slate-900">
                      Expediente de: {expediente.ordenPrincipal.cliente.nombre}
                    </p>
                    <p className="text-xs text-slate-600">
                      Doc: {expediente.ordenPrincipal.cliente.documento || "—"} | Tel:{" "}
                      {expediente.ordenPrincipal.cliente.telefono || "—"} | Correo:{" "}
                      {expediente.ordenPrincipal.cliente.correo || "—"}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {expediente.historialCliente.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-col justify-between gap-2 rounded-lg border border-slate-200 p-3 text-sm sm:flex-row sm:items-center"
                      >
                        <div>
                          <span className="font-semibold">{item.codigo}</span> · {item.fechaCreacion} ·{" "}
                          <span className="font-medium">{item.tipoItem}</span>
                          <p className="text-slate-700">{item.solicitudInicial}</p>
                          {item.trabajoRealizado && (
                            <p className="text-xs text-slate-600">Trabajo: {item.trabajoRealizado}</p>
                          )}
                          <p className="text-xs text-slate-600">
                            Garantía:{" "}
                            {item.garantiaActiva
                              ? `Activa (${item.garantiaMeses} meses, vence ${item.fechaFinGarantia})`
                              : "Sin garantía activa"}
                          </p>
                        </div>
                        <span className="self-start rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-800 sm:self-center">
                          {item.estado}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </section>

        {/* 4. Listado General de Órdenes */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="text-lg font-semibold">4. Órdenes Registradas</h2>
          {!hidratado ? (
            <p className="mt-3 text-sm text-slate-500">Cargando registros...</p>
          ) : ordenes.length === 0 ? (
            <p className="mt-3 text-sm text-slate-500">Aún no hay órdenes registradas.</p>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                    <th className="py-2 pr-3">Código</th>
                    <th className="py-2 pr-3">Cliente</th>
                    <th className="py-2 pr-3">Equipo / Tipo</th>
                    <th className="py-2 pr-3">Estado</th>
                    <th className="py-2 pr-3">Garantía</th>
                    <th className="py-2">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ordenes.map((orden) => (
                    <tr key={orden.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-medium">{orden.codigo}</td>
                      <td className="py-2.5 pr-3">
                        <div>{orden.cliente.nombre}</div>
                        <div className="text-xs text-slate-500">{orden.cliente.documento || "Sin doc."}</div>
                      </td>
                      <td className="py-2.5 pr-3">
                        <div>
                          {orden.equipo.tipoEquipo} {orden.equipo.marcaModelo}
                        </div>
                        <div className="text-xs text-slate-500">
                          {orden.tipoItem}: {orden.solicitudInicial}
                        </div>
                      </td>
                      <td className="py-2.5 pr-3">{orden.estado}</td>
                      <td className="py-2.5 pr-3">
                        {orden.garantiaActiva ? `Hasta ${orden.fechaFinGarantia}` : "No"}
                      </td>
                      <td className="py-2.5">
                        <button
                          type="button"
                          onClick={() => seleccionarOrdenParaGestion(orden)}
                          className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium hover:bg-slate-100"
                        >
                          Gestionar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
