import ExcelJS from "exceljs";

let map_homecenter_headders = {
  "direccion": "address",
  "nombre": "title",
  "planned_date": "fecha",
}

// create an aobject representing the rows
async function exel_to_obj(file_path) {
  try {
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(file_path);

    const hoja = workbook.worksheets[0];
    if (!hoja) throw new Error("El archivo no contiene hojas válidas.");

    const pedidos = [];

    const headers = hoja.getRow(1).values.slice(1); 

    hoja.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; 

      const valores = row.values.slice(1);
      const pedidoObj = {};

      headers.forEach((col, i) => {
        pedidoObj[col] = valores[i] ?? "";
     });

      pedidos.push(pedidoObj);
    });

    return pedidos;

  } catch (err) {
    console.error("Error leyendo Excel:", err.message);
    return null;
  }
}


// return true if the obj.match_key is in obj_list.match_key
function is_in_object_list(obj_list, match_key, obj){
  if (!match_key in obj_list[0]) {
    console.error(`Error: the {match_key} is not in the obj_list format`)
    return null 
  }

  if (!match_key in obj) {
    console.error(`Error: the {match_key} is not in the obj`)
    return null 
  }

  for (const item of obj_list){
    if (item[match_key] === obj[match_key]){
      return true
    }
  }
  return false
}


export async function convert_xlsx_to_sr_obj_list(visitas_path, black_path){
  let pedidos_list = await exel_to_obj(visitas_path);
  if (pedidos_list == null){
    console.log(`Waring: the file ${visitas_path} dosent exist`)
    return null
  }
  let black_list = await exel_to_obj(black_path);
  if (black_list == null){
    console.log(`Waring: the file ${black_list} dosent exist`)
    return null
  }

  let visit_list = []

  for (const pedido of pedidos_list){
    let new_visit = {};
    for (const key in pedido){
      if (key in map_homecenter_headders){
        new_visit[map_homecenter_headders[key]] = pedido[key]
      } else {
        console.log(`Waring: wyred key -> ${key}`)
      }
    }
    new_visit.planned_date = "2025-10-22";
    if (is_in_object_list(black_list, "rut", pedido)) {
      new_visit["priority_level"] = 3
    } else {
      new_visit["priority_level"] = 5
    }
    visit_list.push(new_visit);
  }

  return visit_list
}
