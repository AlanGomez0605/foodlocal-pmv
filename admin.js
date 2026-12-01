// =====================================================================
// FoodLocal · PMV v0.1 · GENERADOR DE LA OFERTA (interfaz de admin.html)
// Lee la oferta publicada (menu.js) como punto de partida, deja cambiarla en un formulario
// y arma el texto del nuevo menu.js. No guarda nada, no envía nada y no pide contraseñas.
// =====================================================================
(function () {
  "use strict";

  var A = window.FoodLocalAdminLogic;
  var L = window.FoodLocalLogic;
  var base = window.FOODLOCAL_MENU;
  var $ = function (id) { return document.getElementById(id); };

  var contador = 0;        // numera los campos de cada fila para que sus ids no se repitan
  var urlDescarga = null;  // enlace temporal del archivo para descargar

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  // ---------- filas de platillos ----------
  function campo(etiqueta, control, idControl) {
    var div = crear("div", "campo");
    var lab = crear("label", "", etiqueta);
    lab.setAttribute("for", idControl);
    div.appendChild(lab);
    div.appendChild(control);
    return div;
  }

  function filaPlatillo(p) {
    p = p || {};
    contador++;
    var n = contador;
    var li = crear("li", "fila-platillo");
    li.setAttribute("data-id", p.id || "");
    li.appendChild(crear("h3", "fila-titulo", "Platillo"));

    var nombre = crear("input");
    nombre.type = "text"; nombre.id = "p-nombre-" + n; nombre.maxLength = A.LIM.platillo;
    nombre.autocomplete = "off"; nombre.setAttribute("data-campo", "nombre");
    nombre.value = p.nombre || "";
    li.appendChild(campo("Nombre", nombre, nombre.id));

    var precio = crear("input");
    precio.type = "text"; precio.id = "p-precio-" + n; precio.maxLength = 8;
    precio.setAttribute("inputmode", "decimal"); precio.autocomplete = "off"; precio.setAttribute("data-campo", "precio");
    precio.placeholder = "Ej. 55";
    precio.value = p.precio === undefined || p.precio === null ? "" : String(p.precio);
    li.appendChild(campo("Precio en pesos", precio, precio.id));

    var desc = crear("textarea");
    desc.id = "p-desc-" + n; desc.rows = 2; desc.maxLength = A.LIM.descripcion; desc.setAttribute("data-campo", "descripcion");
    desc.value = p.descripcion || "";
    li.appendChild(campo("Descripción (opcional)", desc, desc.id));

    var divCheck = crear("div", "campo");
    var labCheck = crear("label", "etiqueta-check");
    labCheck.setAttribute("for", "p-disp-" + n);
    var check = crear("input");
    check.type = "checkbox"; check.id = "p-disp-" + n; check.setAttribute("data-campo", "disponible");
    check.checked = p.disponible !== false;
    labCheck.appendChild(check);
    labCheck.appendChild(document.createTextNode(" Disponible hoy"));
    divCheck.appendChild(labCheck);
    li.appendChild(divCheck);

    var quitar = crear("button", "boton boton-quitar", "Quitar este platillo");
    quitar.type = "button";
    quitar.setAttribute("data-quitar", "");
    quitar.addEventListener("click", function () {
      li.parentNode.removeChild(li);
      renumerar();
    });
    li.appendChild(quitar);
    return li;
  }

  // Mantiene "Platillo 1, 2, 3…" en orden y avisa al lector de pantalla qué fila se quita.
  function renumerar() {
    var filas = $("filas-platillos").children;
    for (var i = 0; i < filas.length; i++) {
      filas[i].querySelector(".fila-titulo").textContent = "Platillo " + (i + 1);
      filas[i].querySelector("[data-quitar]").setAttribute("aria-label", "Quitar el platillo " + (i + 1));
    }
    $("btn-agregar").disabled = filas.length >= A.LIM.platillos;
  }

  function agregarFila() {
    var fila = filaPlatillo({ disponible: true });
    $("filas-platillos").appendChild(fila);
    renumerar();
    fila.querySelector('[data-campo="nombre"]').focus();
  }

  // ---------- formulario <-> datos ----------
  function usarAhora() {
    var ahora = new Date();
    $("f-fecha").value = A.fechaLocal(ahora);
    $("f-actualizado").value = A.horaLocal(ahora);
  }

  function cargarFormulario(d) {
    var n = d.negocio || {};
    var h = n.horario || {};
    $("f-nombre").value = n.nombre || "";
    $("f-giro").value = n.giro || "";
    $("f-direccion").value = n.direccion || "";
    $("f-dias").value = h.dias || "";
    $("f-abre").value = h.abre || "";
    $("f-cierra").value = h.cierra || "";
    $("f-whatsapp").value = n.whatsapp || "";
    $("f-codigo").value = n.codigo || "";
    $("f-demo").checked = d.demo === true;
    var lista = $("filas-platillos");
    lista.textContent = "";
    (d.platillos || []).forEach(function (p) { lista.appendChild(filaPlatillo(p)); });
    renumerar();
  }

  function leerFormulario() {
    var filas = $("filas-platillos").children;
    var platillos = [];
    for (var i = 0; i < filas.length; i++) {
      var li = filas[i];
      platillos.push({
        id: li.getAttribute("data-id") || "",
        nombre: li.querySelector('[data-campo="nombre"]').value,
        precio: li.querySelector('[data-campo="precio"]').value,
        descripcion: li.querySelector('[data-campo="descripcion"]').value,
        disponible: li.querySelector('[data-campo="disponible"]').checked
      });
    }
    return {
      version: (base && base.version) || "v0.1",
      demo: $("f-demo").checked,
      negocio: {
        codigo: $("f-codigo").value,
        nombre: $("f-nombre").value,
        giro: $("f-giro").value,
        direccion: $("f-direccion").value,
        horario: { abre: $("f-abre").value, cierra: $("f-cierra").value, dias: $("f-dias").value },
        whatsapp: $("f-whatsapp").value
      },
      fecha: $("f-fecha").value,
      actualizado: $("f-actualizado").value,
      platillos: platillos
    };
  }

  // ---------- mensajes ----------
  function pintarLista(contenedor, mensajes) {
    contenedor.textContent = "";
    if (mensajes.length === 0) { contenedor.hidden = true; return; }
    var ul = crear("ul");
    mensajes.forEach(function (m) { ul.appendChild(crear("li", "", m)); });
    contenedor.appendChild(ul);
    contenedor.hidden = false;
  }

  // ---------- salida ----------
  function prepararDescarga(texto) {
    if (urlDescarga) URL.revokeObjectURL(urlDescarga);
    urlDescarga = URL.createObjectURL(new Blob([texto], { type: "text/javascript;charset=utf-8" }));
    $("btn-descargar").href = urlDescarga;
  }

  function generar(evento) {
    evento.preventDefault();
    var r = A.generarMenuJs(leerFormulario(), new Date());
    pintarLista($("errores-admin"), r.errores);
    pintarLista($("avisos-admin"), r.avisos);
    if (!r.ok) {
      $("salida").hidden = true;
      $("errores-admin").focus();
      return;
    }
    // Los identificadores quedan fijos en las filas, así un cambio de nombre no cambia el id del platillo.
    var filas = $("filas-platillos").children;
    for (var i = 0; i < filas.length; i++) filas[i].setAttribute("data-id", r.datos.platillos[i].id);
    $("texto-menu").value = r.texto;
    $("resumen").textContent = "Listo: " + A.resumenOferta(r.datos) + ", oferta del " + r.datos.fecha + " actualizada a las " + r.datos.actualizado + ".";
    $("estado-copia-admin").textContent = "";
    prepararDescarga(r.texto);
    $("salida").hidden = false;
    if (typeof $("salida").scrollIntoView === "function") $("salida").scrollIntoView();
  }

  function copiar() {
    var area = $("texto-menu");
    var aviso = $("estado-copia-admin");
    area.focus();
    area.select();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(area.value).then(
        function () { aviso.textContent = "Texto copiado. Pégalo en menu.js."; },
        function () { aviso.textContent = "No se pudo copiar solo. El texto quedó seleccionado: presiona Ctrl+C."; }
      );
    } else {
      aviso.textContent = "Tu navegador no permite copiar aquí. El texto quedó seleccionado: presiona Ctrl+C.";
    }
  }

  // ---------- arranque ----------
  function iniciar() {
    if (!A || !L) {
      $("contenido").hidden = true;
      $("error-carga").hidden = false;
      return;
    }
    var inicial = base && Array.isArray(base.platillos)
      ? base
      : { demo: false, negocio: { horario: { abre: "11:00", cierra: "18:00", dias: "Lunes a sábado" } }, platillos: [{ disponible: true }] };
    cargarFormulario(inicial);
    usarAhora();
    $("btn-ahora").addEventListener("click", usarAhora);
    $("btn-agregar").addEventListener("click", agregarFila);
    $("form-admin").addEventListener("submit", generar);
    $("btn-copiar-menu").addEventListener("click", copiar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
