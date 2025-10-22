"use client";
import React, { useMemo, useState } from "react";
import * as XLSX from "xlsx";

function readWorkbookSheets(arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: "array" });
  const sheetNames = wb.SheetNames || [];
  const sheets = {};
  sheetNames.forEach((n) => {
    sheets[n] = XLSX.utils.sheet_to_json(wb.Sheets[n], { defval: "" });
  });
  return { sheetNames, sheets };
}

function toHeaders(rows) {
  if (!rows.length) return [];
  const set = new Set();
  rows.forEach((r) => Object.keys(r).forEach((k) => set.add(k)));
  return Array.from(set);
}

function leftJoin(A, B, keyA, keyB) {
  // índice rápido por clave del dataset B
  const idx = new Map();
  B.forEach((row) => idx.set(String(row[keyB] ?? ""), row));
  // combina conservando A (left join)
  return A.map((a) => {
    const b = idx.get(String(a[keyA] ?? "")) || {};
    // evita pisar la clave duplicada con sufijos si coincide
    const out = { ...a };
    Object.keys(b).forEach((k) => {
      if (k === keyB) return;
      if (out.hasOwnProperty(k)) out[`${k}_from_clientes`] = b[k];
      else out[k] = b[k];
    });
    return out;
  });
}

export default function PedidosClientesJoinUI() {
  // Pedidos
  const [pedidosFileName, setPedidosFileName] = useState("");
  const [pedidosSheets, setPedidosSheets] = useState({});
  const [pedidosSheetNames, setPedidosSheetNames] = useState([]);
  const [pedidosSheetSel, setPedidosSheetSel] = useState("");

  // Clientes
  const [clientesFileName, setClientesFileName] = useState("");
  const [clientesSheets, setClientesSheets] = useState({});
  const [clientesSheetNames, setClientesSheetNames] = useState([]);
  const [clientesSheetSel, setClientesSheetSel] = useState("");

  // Join
  const pedidosRows = useMemo(
    () => (pedidosSheets[pedidosSheetSel] || []),
    [pedidosSheets, pedidosSheetSel]
  );
  const clientesRows = useMemo(
    () => (clientesSheets[clientesSheetSel] || []),
    [clientesSheets, clientesSheetSel]
  );

  const pedidosHeaders = useMemo(() => toHeaders(pedidosRows), [pedidosRows]);
  const clientesHeaders = useMemo(() => toHeaders(clientesRows), [clientesRows]);

  const [keyPedidos, setKeyPedidos] = useState("");
  const [keyClientes, setKeyClientes] = useState("");

  const mergedRows = useMemo(() => {
    if (!pedidosRows.length) return [];
    if (!clientesRows.length || !keyPedidos || !keyClientes) return pedidosRows;
    return leftJoin(pedidosRows, clientesRows, keyPedidos, keyClientes);
  }, [pedidosRows, clientesRows, keyPedidos, keyClientes]);

  async function onUploadPedidos(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setPedidosFileName(f.name);
    const data = await f.arrayBuffer();
    const { sheetNames, sheets } = readWorkbookSheets(data);
    setPedidosSheets(sheets);
    setPedidosSheetNames(sheetNames);
    setPedidosSheetSel(sheetNames[0] || "");
  }

  async function onUploadClientes(e) {
    const f = e.target.files?.[0];
    if (!f) return;
    setClientesFileName(f.name);
    const data = await f.arrayBuffer();
    const { sheetNames, sheets } = readWorkbookSheets(data);
    setClientesSheets(sheets);
    setClientesSheetNames(sheetNames);
    setClientesSheetSel(sheetNames[0] || "");
  }

  function downloadJSON() {
    const blob = new Blob([JSON.stringify(mergedRows, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const fn = `pedidos_merged_${Date.now()}.json`;
    const a = document.createElement("a");
    a.href = url; a.download = fn;
    document.body.appendChild(a);
    a.click(); a.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="min-h-screen bg-gradient-to-b from-white to-gray-50 text-gray-900">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <h1 className="text-2xl font-bold mb-2">Pedidos + Clientes → JSON</h1>
        <p className="text-sm opacity-80 mb-6">
          Sube el Excel de <b>Pedidos</b> y el de <b>Clientes</b>, elige la <b>hoja</b> de cada uno,
          define las <b>claves de unión</b> y descarga el JSON fusionado (left join).
        </p>

        <section className="grid md:grid-cols-2 gap-4 mb-6">
          {/* Pedidos */}
          <div className="p-4 border rounded-2xl bg-white shadow-sm">
            <h2 className="font-semibold mb-2">1) Excel de Pedidos</h2>
            <input type="file" accept=".xlsx,.xls" onChange={onUploadPedidos} />
            {pedidosFileName && (
              <p className="text-xs mt-2">Archivo: <b>{pedidosFileName}</b></p>
            )}

            {!!pedidosSheetNames.length && (
              <div className="mt-3">
                <label className="text-sm font-medium">Hoja</label>
                <select
                  className="border rounded p-2 w-full mt-1"
                  value={pedidosSheetSel}
                  onChange={(e) => setPedidosSheetSel(e.target.value)}
                >
                  {pedidosSheetNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>

                <div className="mt-3">
                  <label className="text-sm font-medium">Clave en Pedidos</label>
                  <select
                    className="border rounded p-2 w-full mt-1"
                    value={keyPedidos}
                    onChange={(e) => setKeyPedidos(e.target.value)}
                  >
                    <option value="">— seleccionar —</option>
                    {pedidosHeaders.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          {/* Clientes */}
          <div className="p-4 border rounded-2xl bg-white shadow-sm">
            <h2 className="font-semibold mb-2">2) Excel de Clientes</h2>
            <input type="file" accept=".xlsx,.xls" onChange={onUploadClientes} />
            {clientesFileName && (
              <p className="text-xs mt-2">Archivo: <b>{clientesFileName}</b></p>
            )}

            {!!clientesSheetNames.length && (
              <div className="mt-3">
                <label className="text-sm font-medium">Hoja</label>
                <select
                  className="border rounded p-2 w-full mt-1"
                  value={clientesSheetSel}
                  onChange={(e) => setClientesSheetSel(e.target.value)}
                >
                  {clientesSheetNames.map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>

                <div className="mt-3">
                  <label className="text-sm font-medium">Clave en Clientes</label>
                  <select
                    className="border rounded p-2 w-full mt-1"
                    value={keyClientes}
                    onChange={(e) => setKeyClientes(e.target.value)}
                  >
                    <option value="">— seleccionar —</option>
                    {clientesHeaders.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Preview */}
        <section className="space-y-4">
          <div className="p-4 border rounded-2xl bg-white shadow-sm">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold">
                Preview resultado (primeras 20 filas)
              </h3>
              <button
                onClick={downloadJSON}
                disabled={!mergedRows.length}
                className="px-4 py-2 border rounded bg-gray-900 text-white disabled:opacity-50"
              >
                Descargar JSON
              </button>
            </div>

            <div className="overflow-auto border rounded mt-3">
              {!mergedRows.length ? (
                <p className="p-3 text-sm opacity-70">Aún no hay datos.</p>
              ) : (
                <table className="min-w-full text-sm">
                  <thead className="bg-gray-50">
                    <tr>
                      {toHeaders(mergedRows.slice(0, 50)).map((h) => (
                        <th key={h} className="text-left p-2 border-b">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {mergedRows.slice(0, 20).map((row, i) => (
                      <tr key={i} className="odd:bg-white even:bg-gray-50">
                        {Object.keys(row).map((k) => (
                          <td key={k} className="p-2 border-b whitespace-nowrap">
                            {String(row[k] ?? "")}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </section>

        <footer className="mt-8 text-xs opacity-70">
          <p>
            Unión: <b>left join</b> (conserva todas las filas de Pedidos). Si no eliges claves, se exportan solo Pedidos.
          </p>
        </footer>
      </div>
    </main>
  );
}
