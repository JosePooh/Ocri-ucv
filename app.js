import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://jpigcsijmglsjzvnbmpn.supabase.co";
const SUPABASE_KEY = "sb_publishable_e75zuHSCQ2OD9Y8sOM6YTw_zC-wVecj";

const supabase = createClient(SUPABASE_URL, SUPABASE_KEY);

const loginPage = document.getElementById("loginPage");
const dashboard = document.getElementById("dashboard");
const loginForm = document.getElementById("loginForm");
const registroForm = document.getElementById("registroForm");
const tabLogin = document.getElementById("tabLogin");
const tabRegistro = document.getElementById("tabRegistro");
const saludo = document.getElementById("saludo");
const listaConvocatorias = document.getElementById("listaConvocatorias");
const buscar = document.getElementById("buscar");
const modoBtn = document.getElementById("modoBtn");
const logoutBtn = document.getElementById("logoutBtn");
const totalConvocatorias = document.getElementById("totalConvocatorias");
const totalPostulaciones = document.getElementById("totalPostulaciones");
const misPostulaciones = document.getElementById("misPostulaciones");
const adminPanel = document.getElementById("adminPanel");
const adminPostulaciones = document.getElementById("adminPostulaciones");
const formConvocatoria = document.getElementById("formConvocatoria");
const listaAdminPostulaciones = document.getElementById("listaAdminPostulaciones");
const recomendacionIA = document.getElementById("recomendacionIA");
const mapaPaises = document.getElementById("mapaPaises");
const totalPaises = document.getElementById("totalPaises");
const panelMisPostulaciones = document.getElementById("panelMisPostulaciones");

let convocatorias = [];
let estudianteActual = JSON.parse(localStorage.getItem("estudianteOCRI")) || null;

if (estudianteActual) {
  mostrarDashboard(estudianteActual);
}

tabLogin.addEventListener("click", () => {
  loginForm.classList.remove("hidden");
  registroForm.classList.add("hidden");
  tabLogin.classList.add("active");
  tabRegistro.classList.remove("active");
});

tabRegistro.addEventListener("click", () => {
  registroForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  tabRegistro.classList.add("active");
  tabLogin.classList.remove("active");
});

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const correo = document.getElementById("loginCorreo").value.trim();
  const codigo = document.getElementById("loginCodigo").value.trim();

  const { data, error } = await supabase
    .from("perfiles")
    .select("*")
    .eq("correo", correo)
    .eq("codigo", codigo)
    .single();

  if (error || !data) {
    alert("Correo o código incorrecto.");
    return;
  }

  localStorage.setItem("estudianteOCRI", JSON.stringify(data));
  estudianteActual = data;
  mostrarDashboard(data);
});

registroForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  const estudiante = {
    nombre: document.getElementById("nombre").value.trim(),
    correo: document.getElementById("correo").value.trim(),
    codigo: document.getElementById("codigo").value.trim(),
    carrera: document.getElementById("carrera").value,
    rol: "estudiante"
  };

  const { error } = await supabase
    .from("perfiles")
    .insert(estudiante);

  if (error) {
    alert("No se pudo registrar. Tal vez ese correo ya existe.");
    return;
  }

  alert("Registro exitoso. Ahora inicia sesión.");
  registroForm.reset();
  tabLogin.click();
});

async function mostrarDashboard(estudiante) {
  loginPage.classList.add("hidden");
  dashboard.classList.remove("hidden");

  saludo.textContent = `Bienvenido, ${estudiante.nombre}`;

  await cargarConvocatorias();

  if (estudiante.rol === "admin") {
    adminPanel.classList.remove("hidden");
    adminPostulaciones.classList.remove("hidden");
    panelMisPostulaciones.classList.add("hidden");
    totalPostulaciones.textContent = "0";

    await cargarAdminPostulaciones();
  } else {
    adminPanel.classList.add("hidden");
    adminPostulaciones.classList.add("hidden");
    panelMisPostulaciones.classList.remove("hidden");

    await cargarPostulaciones();
  }

  generarRecomendacion();
  generarMapaPaises();
}

async function cargarConvocatorias() {
  const { data, error } = await supabase
    .from("convocatorias")
    .select("*")
    .order("id", { ascending: false });

  if (error) {
    listaConvocatorias.innerHTML = `<p>Error al cargar convocatorias.</p>`;
    return;
  }

  convocatorias = data;
  totalConvocatorias.textContent = data.length;
  renderConvocatorias(data);
}

function renderConvocatorias(data) {
  listaConvocatorias.innerHTML = "";

  if (data.length === 0) {
    listaConvocatorias.innerHTML = "<p>No se encontraron convocatorias.</p>";
    return;
  }

  data.forEach((item) => {
    const card = document.createElement("div");
    card.className = "card";

    let botones = "";

    if (estudianteActual?.rol === "admin") {
      botones = `
        <div class="acciones-admin">
          <button class="btn-editar" onclick="editarConvocatoria(${item.id})">Editar</button>
          <button class="btn-eliminar" onclick="eliminarConvocatoria(${item.id})">Eliminar</button>
        </div>
      `;
    } else {
      botones = `<button onclick="postular(${item.id})">Postular</button>`;
    }

    card.innerHTML = `
      <span class="badge">${item.tipo}</span>
      <h3>${item.titulo}</h3>
      <p>${item.descripcion || "Sin descripción disponible."}</p>
      <p><strong>País:</strong> ${item.pais}</p>
      <p><strong>Carrera:</strong> ${item.carrera_recomendada || "Todas"}</p>
      <p class="fecha">Fecha límite: ${item.fecha_limite}</p>
      ${
        item.documento_url 
        ? `<a class="documento-link" href="${item.documento_url}" target="_blank">📄 Descargar requisitos</a>` 
        : ""
      }
      ${botones}
    `;

    listaConvocatorias.appendChild(card);
  });
}

buscar.addEventListener("input", () => {
  const texto = buscar.value.toLowerCase();

  const filtradas = convocatorias.filter((c) =>
    c.titulo.toLowerCase().includes(texto) ||
    c.tipo.toLowerCase().includes(texto) ||
    c.pais.toLowerCase().includes(texto)
  );

  renderConvocatorias(filtradas);
});

window.postular = async function(id) {
  if (!estudianteActual) return;

  const { error } = await supabase
    .from("postulaciones")
    .insert({
      estudiante_correo: estudianteActual.correo,
      convocatoria_id: id,
      estado: "En revisión"
    });

  if (error) {
    alert("Error al postular: " + error.message);
    return;
  }

  alert("Postulación registrada correctamente.");
  await cargarPostulaciones();
};

async function cargarPostulaciones() {
  const { data, error } = await supabase
    .from("postulaciones")
    .select(`
      id,
      estado,
      created_at,
      convocatorias (
        titulo,
        pais,
        tipo
      )
    `)
    .eq("estudiante_correo", estudianteActual.correo)
    .order("id", { ascending: false });

  if (error) {
    misPostulaciones.innerHTML = "<p>Error al cargar postulaciones.</p>";
    return;
  }

  totalPostulaciones.textContent = data.length;
  misPostulaciones.innerHTML = "";

  if (data.length === 0) {
    misPostulaciones.innerHTML = "<p>Aún no tienes postulaciones registradas.</p>";
    return;
  }

  data.forEach((p) => {
    const div = document.createElement("div");
    div.className = "postulacion";

    div.innerHTML = `
      <strong>${p.convocatorias.titulo}</strong>
      <p>${p.convocatorias.tipo} - ${p.convocatorias.pais}</p>
      <small>Estado: ${p.estado}</small>
    `;

    misPostulaciones.appendChild(div);
  });
}

modoBtn.addEventListener("click", () => {
  document.body.classList.toggle("dark");

  if (document.body.classList.contains("dark")) {
    modoBtn.textContent = "☀️ Modo claro";
  } else {
    modoBtn.textContent = "🌙 Modo oscuro";
  }
});

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("estudianteOCRI");
  location.reload();
});

window.scrollConvocatorias = function() {
  document.getElementById("convocatoriasSection").scrollIntoView({
    behavior: "smooth"
  });
};

formConvocatoria.addEventListener("submit", async (e) => {
  e.preventDefault();

  const id = document.getElementById("convocatoriaId").value;

  const convocatoria = {
    titulo: document.getElementById("tituloConv").value.trim(),
    tipo: document.getElementById("tipoConv").value,
    pais: document.getElementById("paisConv").value.trim(),
    carrera_recomendada: document.getElementById("carreraConv").value,
    fecha_limite: document.getElementById("fechaConv").value,
    documento_url: document.getElementById("documentoConv").value.trim(),
    descripcion: document.getElementById("descripcionConv").value.trim(),
    estado: "Abierto"
  };

  let respuesta;

  if (id) {
    respuesta = await supabase
      .from("convocatorias")
      .update(convocatoria)
      .eq("id", id);
  } else {
    respuesta = await supabase
      .from("convocatorias")
      .insert(convocatoria);
  }

  if (respuesta.error) {
    alert("Error al guardar convocatoria: " + respuesta.error.message);
    return;
  }

  alert("Convocatoria guardada correctamente.");
  formConvocatoria.reset();
  document.getElementById("convocatoriaId").value = "";

  await cargarConvocatorias();
  generarRecomendacion();
  generarMapaPaises();
});

window.editarConvocatoria = function(id) {
  const c = convocatorias.find(item => item.id === id);
  if (!c) return;

  document.getElementById("convocatoriaId").value = c.id;
  document.getElementById("tituloConv").value = c.titulo;
  document.getElementById("tipoConv").value = c.tipo;
  document.getElementById("paisConv").value = c.pais;
  document.getElementById("carreraConv").value = c.carrera_recomendada || "Todas";
  document.getElementById("fechaConv").value = c.fecha_limite;
  document.getElementById("documentoConv").value = c.documento_url || "";
  document.getElementById("descripcionConv").value = c.descripcion || "";

  adminPanel.scrollIntoView({ behavior: "smooth" });
};

window.eliminarConvocatoria = async function(id) {
  const confirmar = confirm("¿Seguro que deseas eliminar esta convocatoria?");
  if (!confirmar) return;

  const { error } = await supabase
    .from("convocatorias")
    .delete()
    .eq("id", id);

  if (error) {
    alert("Error al eliminar: " + error.message);
    return;
  }

  alert("Convocatoria eliminada.");
  await cargarConvocatorias();
};

async function cargarAdminPostulaciones() {
  const { data, error } = await supabase
    .from("postulaciones")
    .select(`
      id,
      estudiante_correo,
      estado,
      created_at,
      convocatorias (
        titulo,
        pais,
        tipo
      )
    `)
    .order("id", { ascending: false });

  if (error) {
    listaAdminPostulaciones.innerHTML = "<p>Error al cargar postulaciones.</p>";
    return;
  }

  listaAdminPostulaciones.innerHTML = "";

  if (data.length === 0) {
    listaAdminPostulaciones.innerHTML = "<p>No hay postulaciones registradas.</p>";
    return;
  }

  data.forEach((p) => {
    const div = document.createElement("div");
    div.className = "postulacion";

    div.innerHTML = `
      <strong>${p.convocatorias?.titulo || "Convocatoria eliminada"}</strong>
      <p>${p.convocatorias?.tipo || ""} - ${p.convocatorias?.pais || ""}</p>
      <p><strong>Estudiante:</strong> ${p.estudiante_correo}</p>
      <small>Estado: ${p.estado}</small>

      <div class="acciones-admin">
        <button class="btn-aprobar" onclick="cambiarEstadoPostulacion(${p.id}, 'Aprobado')">Aprobar</button>
        <button class="btn-rechazar" onclick="cambiarEstadoPostulacion(${p.id}, 'Rechazado')">Rechazar</button>
      </div>
    `;

    listaAdminPostulaciones.appendChild(div);
  });
}

window.cambiarEstadoPostulacion = async function(id, estado) {
  const { error } = await supabase
    .from("postulaciones")
    .update({ estado })
    .eq("id", id);

  if (error) {
    alert("Error al actualizar estado.");
    return;
  }

  await cargarAdminPostulaciones();
  await cargarPostulaciones();
};

function generarRecomendacion() {
  if (!estudianteActual) return;

  if (estudianteActual.rol === "admin") {
    recomendacionIA.innerHTML = `
      <strong>Panel OCRI:</strong>
      Según las convocatorias registradas, puedes revisar qué carreras tienen más oportunidades y actualizar la información disponible para los estudiantes.
    `;
    return;
  }

  const recomendadas = convocatorias.filter(c =>
    c.carrera_recomendada === estudianteActual.carrera ||
    c.carrera_recomendada === "Todas"
  );

  if (recomendadas.length === 0) {
    recomendacionIA.innerHTML = `
      No se encontraron convocatorias específicas para tu carrera por ahora.
    `;
    return;
  }

  recomendacionIA.innerHTML = `
    Según tu carrera de <strong>${estudianteActual.carrera}</strong>, te recomendamos revisar 
    <strong>${recomendadas.length}</strong> convocatoria(s) relacionadas con tu perfil académico.
  `;
}

function generarMapaPaises() {
  const paises = [...new Set(convocatorias.map(c => c.pais))];

  mapaPaises.innerHTML = "";

  paises.forEach(pais => {
    const chip = document.createElement("div");
    chip.className = "pais-chip";
    chip.textContent = `🌎 ${pais}`;
    mapaPaises.appendChild(chip);
  });
  totalPaises.textContent = paises.length;
}