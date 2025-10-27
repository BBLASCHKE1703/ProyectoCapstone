const params = new URLSearchParams(window.location.search);
const type = params.get("type") || "visits"; // default a visits si falta
const endpoint = `/upload/${type}`;

const title = document.getElementById("title");
const subtitle = document.getElementById("subtitle");
const fileInput = document.getElementById("file");
const previewDiv = document.getElementById("preview");
const previewBtn = document.getElementById("previewBtn");
const sendBtn = document.getElementById("sendBtn");
const alertBox = document.getElementById("alert");

title.textContent = type === "black" ? "🖤 Subir Excel Black" : "📘 Subir Excel de Visitas";

previewBtn.addEventListener("click", handlePreview);
sendBtn.addEventListener("click", handleSend);
fileInput.addEventListener("change", () => {
  sendBtn.disabled = true;
  previewDiv.innerHTML = "—";
});

function showAlert(message, kind = "success") {
  alertBox.className = "";
  alertBox.classList.add(kind === "success" ? "alert-success" : "alert-error");
  alertBox.textContent = message;
  alertBox.classList.remove("hidden");
  // no autohide si error; sí si éxito
  if (kind === "success") setTimeout(() => alertBox.classList.add("hidden"), 3500);
}

// util: arma tabla HTML de las primeras 10 filas
function renderTable(rows) {
  let html = "<table><thead><tr>";
  (rows[0] || []).forEach(col => { html += `<th>${col ?? ""}</th>`; });
  html += "</tr></thead><tbody>";
  for (let i = 1; i < Math.min(rows.length, 11); i++) {
    html += "<tr>";
    (rows[i] || []).forEach(col => { html += `<td>${col ?? ""}</td>`; });
    html += "</tr>";
  }
  html += "</tbody></table>";
  previewDiv.innerHTML = html;
}

// intenta leer como arraybuffer; si falla, intenta binario
function readWorkbook(file, onSuccess, onError) {
  // 1) arraybuffer
  const reader1 = new FileReader();
  reader1.onload = e => {
    try {
      const data = new Uint8Array(e.target.result);
      const wb = XLSX.read(data, { type: "array" });
      return onSuccess(wb);
    } catch (err) {
      // 2) fallback: binario
      const reader2 = new FileReader();
      reader2.onload = ev => {
        try {
          const wb = XLSX.read(ev.target.result, { type: "binary" });
          return onSuccess(wb);
        } catch (err2) {
          return onError(err2);
        }
      };
      reader2.onerror = () => onError(new Error("No se pudo leer en modo binario."));
      reader2.readAsBinaryString(file);
    }
  };
  reader1.onerror = () => onError(new Error("No se pudo leer el archivo (arraybuffer)."));
  reader1.readAsArrayBuffer(file);
}

function handlePreview() {
  const file = fileInput.files?.[0];
  if (!file) {
    showAlert("⚠️ Selecciona un archivo antes de previsualizar.", "error");
    return;
  }
  if (!window.XLSX) {
    showAlert("❌ No se pudo cargar la librería XLSX. Revisa tu conexión o intenta nuevamente.", "error");
    return;
  }
  const ext = (file.name.split(".").pop() || "").toLowerCase();
  if (!["xlsx", "xls"].includes(ext)) {
    showAlert("⚠️ Formato no soportado. Sube un .xlsx o .xls", "error");
    return;
  }

  showAlert("⏳ Leyendo archivo para previsualización...");
  readWorkbook(file, (wb) => {
    try {
      const sheetName = wb.SheetNames[0];
      const ws = wb.Sheets[sheetName];
      const rows = XLSX.utils.sheet_to_json(ws, { header: 1 });

      if (!rows || !rows.length) {
        previewDiv.innerHTML = "—";
        showAlert("⚠️ El archivo parece vacío o no tiene filas legibles.", "error");
        return;
      }
      renderTable(rows);
      showAlert(`✅ Previsualización lista (${rows.length - 1} filas aprox.).`);
      sendBtn.disabled = false;
    } catch (e) {
      previewDiv.innerHTML = "—";
      showAlert("❌ No se pudo procesar la hoja. ¿Está protegida o corrupta?", "error");
    }
  }, (err) => {
    console.error(err);
    previewDiv.innerHTML = "—";
    showAlert("❌ No se pudo leer el archivo. Asegúrate de que no esté protegido/encriptado.", "error");
  });
}

async function handleSend() {
  const file = fileInput.files?.[0];
  if (!file) {
    showAlert("⚠️ Selecciona un archivo antes de enviar.", "error");
    return;
  }

  sendBtn.disabled = true;
  showAlert("⏳ Enviando archivo, por favor espera...");

  const data = new FormData();
  data.append("excel", file);

  try {
    const res = await fetch(endpoint, { method: "POST", body: data });
    const json = await res.json().catch(() => ({}));
    if (res.ok && json.ok !== false) {
      showAlert("✅ Archivo enviado correctamente.");
    } else {
      showAlert("⚠️ El servidor no pudo procesar el archivo. Revisa el formato y reintenta.", "error");
    }
  } catch (err) {
    showAlert("❌ Error de conexión con el servidor.", "error");
  } finally {
    sendBtn.disabled = false;
  }
}
