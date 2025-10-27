import axios from "axios";

const token = "e02a9fa08d71cb331f59d92c9df6e86d043e717f";


function log_err(err, err_title){
  if (err.response) {
    console.error(`Error: ${err_title}`);
    console.error("Código:", err.response.status);
    console.error("Mensaje:", err.response.data);
  } else {
    console.error("Error:", err.message);
  }

}

export async function create_visit(pedido) {
  try {
    const body = pedido

    const res = await axios.post(
      "https://api.simpliroute.com/v1/routes/visits/",
      body,
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Token ${token}`,
        },
      }
    );

    console.log("Visita creada:");
    console.log(res.data);
  } catch (err) {
    log_err(err, "creaand visita"); 
  }
}


export async function borrar_visita(visit_id) {
  try {
    const res = await axios.delete(
      `https://api.simpliroute.com/v1/routes/visits/${visit_id}/`,
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Token ${token}`,
        },
      }
    );

    console.log("Visita borrada:");
    console.log(res.data);
  } catch (err) {
    log_err(err, "borrando visita"); 
  }
}

export async function get_visits_by_date(plannedDate = "2025-10-22") {
  try {
    const res = await axios.get(
      `https://api.simpliroute.com/v1/routes/visits/`,
      {
        params: { planned_date: plannedDate }, // YYYY-MM-DD
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Token ${token}`,
        },
      }
    );
    console.log("Visitas:", res.data);
  } catch (err) {
    if (err.response) {
      console.error("Error", err.response.status, err.response.data);
    } else {
      console.error("Error", err.message);
    }
  }
}
