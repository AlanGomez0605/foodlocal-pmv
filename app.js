// =====================================================================
// FoodLocal · PMV v0.1 · INTERFAZ
// Lee la oferta (menu.js), deja armar el pedido y lo envía por WhatsApp.
// No guarda nada: el carrito vive solo en la memoria de la página.
// =====================================================================
(function () {
  "use strict";

  var L = window.FoodLocalLogic;
  var datos = window.FOODLOCAL_MENU;
  var $ = function (id) { return document.getElementById(id); };

  // cantidades por id de platillo: { "mole-rojo": 2, ... }
  var cantidades = {};

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function platilloPorId(id) {
    for (var i = 0; i < datos.platillos.length; i++) {
      if (datos.platillos[i].id === id) return datos.platillos[i];
    }
    return null;
  }

  // Líneas del carrito: platillos con cantidad > 0, en el orden del menú.
  function lineasDelCarrito() {
    var lineas = [];
    datos.platillos.forEach(function (p) {
      var c = cantidades[p.id] || 0;
      if (c > 0) {
        lineas.push({ id: p.id, nombre: p.nombre, precio: p.precio, cantidad: c, disponible: p.disponible });
      }
    });
    return lineas;
  }

  function cambiarCantidad(id, delta) {
    var p = platilloPorId(id);
    if (!p || !p.disponible) return;
    var nueva = (cantidades[id] || 0) + delta;
    if (nueva < 0) nueva = 0;
    if (nueva > L.MAX_CANTIDAD) nueva = L.MAX_CANTIDAD;
    if (nueva === 0) delete cantidades[id]; else cantidades[id] = nueva;
    limpiarErrores();
    pintarCarrito();
  }

  // ---------- encabezado ----------
  function pintarEncabezado() {
    var n = datos.negocio;
    $("negocio-nombre").textContent = n.nombre;
    $("negocio-giro").textContent = n.giro;
    $("negocio-horario").textContent = n.horario.dias + ", de " + n.horario.abre + " a " + n.horario.cierra + " h";
    $("negocio-direccion").textContent = n.direccion;
    $("aviso-demo").hidden = !datos.demo;
    var est = $("estado-oferta");
    if (datos.demo) {
      est.textContent = "Oferta de demostración";
      est.className = "chip chip-demo";
    } else {
      var e = L.estadoOferta(datos.fecha, datos.actualizado);
      est.textContent = e.texto;
      est.className = "chip " + (e.estado === "hoy" ? "chip-ok" : "chip-alerta");
    }
    $("version").textContent = "Versión " + datos.version + " · catálogo publicado a mano por el equipo FoodLocal";
    $("hora").min = n.horario.abre;
    $("hora").max = n.horario.cierra;
    $("hora-ayuda").textContent = "Horario del negocio: " + n.horario.abre + " a " + n.horario.cierra + ".";
  }

  // ---------- menú ----------
  function pintarMenu() {
    var lista = $("lista-platillos");
    lista.textContent = "";
    datos.platillos.forEach(function (p) {
      var li = crear("li", "platillo" + (p.disponible ? "" : " agotado"));
      var cab = crear("div", "platillo-cab");
      cab.appendChild(crear("h3", "platillo-nombre", p.nombre));
      cab.appendChild(crear("span", "precio", L.formatoPesos(p.precio)));
      li.appendChild(cab);
      li.appendChild(crear("p", "platillo-desc", p.descripcion));
      var pie = crear("div", "platillo-pie");
      pie.appendChild(crear("span", "chip " + (p.disponible ? "chip-ok" : "chip-agotado"), p.disponible ? "Disponible" : "Agotado"));
      var btn = crear("button", "boton boton-agregar", "Agregar");
      btn.type = "button";
      btn.disabled = !p.disponible;
      btn.setAttribute("aria-label", p.disponible ? "Agregar " + p.nombre + " al pedido" : p.nombre + " está agotado");
      btn.setAttribute("data-agregar", p.id);
      btn.addEventListener("click", function () { cambiarCantidad(p.id, 1); });
      pie.appendChild(btn);
      li.appendChild(pie);
      lista.appendChild(li);
    });
  }

  // ---------- carrito ----------
  function pintarCarrito() {
    var cont = $("lineas");
    cont.textContent = "";
    var lineas = lineasDelCarrito();
    $("carrito-vacio").hidden = lineas.length > 0;
    lineas.forEach(function (l) {
      var li = crear("li", "linea");
      li.appendChild(crear("span", "linea-nombre", l.nombre));
      var ctrl = crear("span", "linea-ctrl");
      var menos = crear("button", "boton boton-mini", "−");
      menos.type = "button";
      menos.setAttribute("aria-label", "Quitar una unidad de " + l.nombre);
      menos.setAttribute("data-menos", l.id);
      menos.addEventListener("click", function () { cambiarCantidad(l.id, -1); });
      var cant = crear("span", "linea-cant", String(l.cantidad));
      cant.setAttribute("aria-label", l.cantidad + " unidades");
      var mas = crear("button", "boton boton-mini", "+");
      mas.type = "button";
      mas.setAttribute("aria-label", "Agregar una unidad de " + l.nombre);
      mas.setAttribute("data-mas", l.id);
      mas.addEventListener("click", function () { cambiarCantidad(l.id, 1); });
      ctrl.appendChild(menos); ctrl.appendChild(cant); ctrl.appendChild(mas);
      li.appendChild(ctrl);
      li.appendChild(crear("span", "linea-importe", L.formatoPesos(l.precio * l.cantidad)));
      cont.appendChild(li);
    });
    $("total").textContent = L.formatoPesos(L.totalPedido(lineas));
  }

  // ---------- errores ----------
  function limpiarErrores() {
    var cont = $("errores");
    cont.textContent = "";
    cont.hidden = true;
  }
  function mostrarErrores(errores) {
    var cont = $("errores");
    cont.textContent = "";
    var ul = crear("ul");
    errores.forEach(function (e) { ul.appendChild(crear("li", "", e)); });
    cont.appendChild(ul);
    cont.hidden = false;
    cont.focus();
  }

  // ---------- envío ----------
  function datosDelPedido() {
    return {
      lineas: lineasDelCarrito(),
      hora: $("hora").value,
      nota: $("nota").value,
      horario: datos.negocio.horario
    };
  }

  function abrirDialogo(mensaje) {
    $("vista-previa").textContent = mensaje;
    $("btn-abrir-wa").href = L.urlWhatsApp(datos.negocio.whatsapp, mensaje);
    var sinNumero = !String(datos.negocio.whatsapp || "").replace(/\D/g, "");
    $("aviso-contacto").hidden = !sinNumero;
    $("estado-copia").textContent = "";
    var d = $("dialogo");
    if (typeof d.showModal === "function") {
      if (!d.open) d.showModal();
    } else {
      d.setAttribute("open", "");
    }
  }

  function cerrarDialogo() {
    var d = $("dialogo");
    if (typeof d.close === "function") d.close(); else d.removeAttribute("open");
  }

  function enviar(evento) {
    evento.preventDefault();
    var pedido = datosDelPedido();
    var v = L.validarPedido(pedido);
    if (!v.ok) {
      mostrarErrores(v.errores);
      return;
    }
    limpiarErrores();
    abrirDialogo(L.armarMensaje(pedido));
  }

  function copiar() {
    var texto = $("vista-previa").textContent;
    var aviso = $("estado-copia");
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texto).then(
        function () { aviso.textContent = "Mensaje copiado."; },
        function () { aviso.textContent = "No se pudo copiar. Selecciona el texto y cópialo a mano."; }
      );
    } else {
      aviso.textContent = "Tu navegador no permite copiar aquí. Selecciona el texto y cópialo a mano.";
    }
  }

  function contarNota() {
    var n = $("nota").value.length;
    $("contador-nota").textContent = n + " de " + L.MAX_NOTA;
  }

  // ---------- arranque ----------
  function iniciar() {
    if (!datos || !datos.platillos || !L) {
      $("contenido").hidden = true;
      var e = $("error-carga");
      e.hidden = false;
      return;
    }
    $("hora").value = "14:00";
    $("nota").maxLength = L.MAX_NOTA * 2; // la validación avisa antes de bloquear al escribir
    pintarEncabezado();
    pintarMenu();
    pintarCarrito();
    contarNota();
    $("nota").addEventListener("input", contarNota);
    $("hora").addEventListener("input", limpiarErrores);
    $("formulario").addEventListener("submit", enviar);
    $("btn-cerrar").addEventListener("click", cerrarDialogo);
    $("btn-copiar").addEventListener("click", copiar);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", iniciar);
  } else {
    iniciar();
  }
})();
