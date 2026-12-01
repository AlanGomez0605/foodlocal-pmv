// =====================================================================
// FoodLocal · PMV v0.1 · LÓGICA DEL PEDIDO (funciones puras, sin DOM)
// Se usa en la página (app.js) y en las pruebas automáticas (pruebas.js).
// =====================================================================
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrica();
  } else {
    raiz.FoodLocalLogic = fabrica();
  }
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var MAX_NOTA = 140;
  var MAX_CANTIDAD = 10;

  // 55 -> "$55"; 12.5 -> "$12.50"
  function formatoPesos(n) {
    var centavos = Math.round(n * 100);
    var texto = centavos % 100 === 0 ? String(centavos / 100) : (centavos / 100).toFixed(2);
    return "$" + texto;
  }

  // "14:30" -> 870; texto inválido -> NaN
  function aMinutos(hhmm) {
    var m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || "").trim());
    if (!m) return NaN;
    var h = Number(m[1]);
    var mi = Number(m[2]);
    if (h > 23 || mi > 59) return NaN;
    return h * 60 + mi;
  }

  // Suma en centavos para evitar errores de redondeo con decimales.
  function totalPedido(lineas) {
    var centavos = 0;
    for (var i = 0; i < lineas.length; i++) {
      centavos += Math.round(lineas[i].precio * 100) * lineas[i].cantidad;
    }
    return centavos / 100;
  }

  // Quita saltos de línea y espacios repetidos y recorta al máximo permitido.
  function limpiarNota(nota) {
    return String(nota || "").replace(/\s+/g, " ").trim().slice(0, MAX_NOTA);
  }

  // Devuelve { ok, errores: [texto, ...] }
  function validarPedido(datos) {
    var errores = [];
    var lineas = datos.lineas || [];
    if (lineas.length === 0) {
      errores.push("Agrega al menos un platillo.");
    }
    var agotados = [];
    for (var i = 0; i < lineas.length; i++) {
      var l = lineas[i];
      if (l.disponible === false) agotados.push(l.nombre);
      if (!Number.isInteger(l.cantidad) || l.cantidad < 1 || l.cantidad > MAX_CANTIDAD) {
        errores.push("La cantidad de «" + l.nombre + "» debe ser de 1 a " + MAX_CANTIDAD + ".");
      }
    }
    if (agotados.length > 0) {
      errores.push("Hay platillos agotados en tu pedido: " + agotados.join(", ") + ".");
    }
    var minutos = aMinutos(datos.hora);
    if (isNaN(minutos)) {
      errores.push("Elige la hora de recogida.");
    } else if (datos.horario) {
      var abre = aMinutos(datos.horario.abre);
      var cierra = aMinutos(datos.horario.cierra);
      if (!isNaN(abre) && !isNaN(cierra) && (minutos < abre || minutos > cierra)) {
        errores.push("El negocio atiende de " + datos.horario.abre + " a " + datos.horario.cierra + ".");
      }
    }
    if (String(datos.nota || "").replace(/\s+/g, " ").trim().length > MAX_NOTA) {
      errores.push("La nota debe tener máximo " + MAX_NOTA + " caracteres.");
    }
    return { ok: errores.length === 0, errores: errores };
  }

  // Texto exacto que llega por WhatsApp (mismo formato que el prototipo, pantalla 5).
  function armarMensaje(datos) {
    var lineas = datos.lineas;
    var filas = lineas.map(function (l) {
      return "• " + l.cantidad + "x " + l.nombre + " (" + formatoPesos(l.precio * l.cantidad) + ")";
    });
    var partes = ["¡Hola! Pedido desde FoodLocal:"]
      .concat(filas)
      .concat(["Total: " + formatoPesos(totalPedido(lineas)), "Recoger a las " + datos.hora]);
    var nota = limpiarNota(datos.nota);
    if (nota) partes.push("Nota: " + nota);
    partes.push("¡Gracias!");
    return partes.join("\n");
  }

  // Enlace que abre WhatsApp con el mensaje escrito. Sin número válido, la persona elige el contacto.
  function urlWhatsApp(numero, mensaje) {
    var digitos = String(numero || "").replace(/\D/g, "");
    var base = digitos.length >= 10 && digitos.length <= 15 ? "https://wa.me/" + digitos : "https://wa.me/";
    return base + "?text=" + encodeURIComponent(mensaje);
  }

  // ¿La oferta es de hoy? Regla del modelo: si no se actualizó en el día, se muestra "sin confirmar".
  function estadoOferta(fechaOferta, horaActualizado, ahora) {
    var d = ahora || new Date();
    var mes = String(d.getMonth() + 1).padStart(2, "0");
    var dia = String(d.getDate()).padStart(2, "0");
    var hoy = d.getFullYear() + "-" + mes + "-" + dia;
    if (fechaOferta === hoy) {
      return { estado: "hoy", texto: "Oferta actualizada hoy a las " + horaActualizado };
    }
    return { estado: "sin-confirmar", texto: "Sin confirmar: la oferta no se ha actualizado hoy" };
  }

  return {
    MAX_NOTA: MAX_NOTA,
    MAX_CANTIDAD: MAX_CANTIDAD,
    formatoPesos: formatoPesos,
    aMinutos: aMinutos,
    totalPedido: totalPedido,
    limpiarNota: limpiarNota,
    validarPedido: validarPedido,
    armarMensaje: armarMensaje,
    urlWhatsApp: urlWhatsApp,
    estadoOferta: estadoOferta
  };
});
