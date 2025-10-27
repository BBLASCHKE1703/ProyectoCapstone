import * as ExHandler from "./excel_handeling.js";
import * as SimpliRoute from "./simpli_route_api.js";
import * as MulterConfig from "./multer_config.js";

import express from "express";
import path, { dirname } from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import dotenv from "dotenv";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const app = express();

// 1) Servir frontend estático
app.use(express.static(path.join(__dirname, "static")));

// 2) Asegurar que existan las carpetas de uploads (Windows odia que no existan)
const uploadBase = path.join(__dirname, "uploads");
const upload_black_dir = path.join(uploadBase, "black");
const upload_visits_dir = path.join(uploadBase, "visits");

for (const dir of [uploadBase, upload_black_dir, upload_visits_dir]) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

// 3) Configurar Multer con rutas ya verificadas
const upload_black = MulterConfig.multer_disck_config(upload_black_dir, "black");
const upload_visits = MulterConfig.multer_disck_config(upload_visits_dir, "visits");

// 4) Función que arma y envía visitas a SimpliRoute
async function upload_visits_to_sr() {
  try {
    const visitsFile = path.join(upload_visits_dir, "excel-visits.xlsx");
    const blackFile = path.join(upload_black_dir, "excel-black.xlsx");

    const visit_obj_list = await ExHandler.convert_xlsx_to_sr_obj_list(
      visitsFile,
      blackFile
    );

    if (!visit_obj_list) {
      console.log("Warning: the data could not be uploaded to SimpliRoute");
      return null;
    }

    await SimpliRoute.create_visit(visit_obj_list);
    return true;
  } catch (err) {
    console.log("Error uploading to SimpliRoute:", err?.message || err);
    return false;
  }
}

// 5) Rutas de HTML
app.get("/", (_, res) => {
  // si tienes un index.html en /static lo servirá directo;
  // puedes redirigir a la que quieras:
  res.sendFile(path.join(__dirname, "static", "index.html"));
});

app.get("/upload/visits", (_, res) => {
  res.sendFile(path.join(__dirname, "static", "visits.html"));
});

app.get("/upload/black", (_, res) => {
  res.sendFile(path.join(__dirname, "static", "black.html"));
});

// 6) Rutas de subida
app.post("/upload/black", upload_black.single("excel"), async (req, res) => {
  console.log("Archivo recibido (black):", req.file?.originalname, "->", req.file?.path);

  let msg = "";
  try {
    // Disparamos el proceso (puedes quitar el await si no quieres bloquear la respuesta)
    await upload_visits_to_sr();
    msg += "The visits will be sent soon";
  } catch (error) {
    console.log("Warning: the visits list file was not sent");
    msg += "Warning: the visits list file was not sent";
  }

  res.json({
    ok: true,
    mensaje: msg,
    nombreOriginal: req.file?.originalname,
    path: req.file?.path,
    tamaño: req.file?.size,
  });
});

app.post("/upload/visits", upload_visits.single("excel"), async (req, res) => {
  console.log("Archivo recibido (visits):", req.file?.originalname, "->", req.file?.path);

  let msg = "";
  try {
    await upload_visits_to_sr();
    msg += "The visits will be sent soon";
  } catch (error) {
    console.log("Warning: the black list file was not sent");
    msg += "Warning: the black list file was not sent";
  }

  res.json({
    ok: true,
    mensaje: msg,
    nombreOriginal: req.file?.originalname,
    path: req.file?.path,
    tamaño: req.file?.size,
  });
});

// 7) Levantar servidor (PORT desde .env o 3000)
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Servidor en http://localhost:${PORT}`));
