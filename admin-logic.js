// =====================================================================
// FoodLocal · PMV v0.1 · GENERADOR DE LA OFERTA DEL DÍA (funciones puras, sin DOM)
// Lo usan admin.html (admin.js) y las pruebas automáticas (pruebas_admin.js).
// Valida los datos del negocio y de los platillos y escribe el texto de menu.js.
// No guarda nada ni publica nada: solo devuelve texto.
// =====================================================================
(function (raiz, fabrica) {
  if (typeof module === "object" && module.exports) {
    module.exports = fabrica(require("./logic.js"));
  } else {
    raiz.FoodLocalAdminLogic = fabrica(raiz.FoodLocalLogic);
  }
})(typeof self !== "undefined" ? self : this, function (L) {
  "use strict";

  var LIM = {
    codigo: 10,
    nombre: 80,
    giro: 80,
    direccion: 120,
    dias: 60,
    platillo: 60,
    descripcion: 160,
    platillos: 30,
    precioMax: 9999.99
  };

  // Mismo encabezado que lleva menu.js: así el archivo generado y el publicado son iguales.
  var ENCABEZADO = [
    "// =====================================================================",
    "// FoodLocal · PMV v0.1 · OFERTA DEL DÍA",
    "// Este es el ÚNICO archivo que cambia cada mañana (servicio concierge:",
    "// el negocio manda su oferta por WhatsApp y el equipo la publica aquí).",
    "// Se puede generar con admin.html o editar a mano (pasos: ver README.md).",
    "//",
    "// Reglas:",
    "//  - precio: número en pesos, sin símbolo ($).",
    "//  - disponible: false marca el platillo como \"Agotado\" (no se puede pedir).",
    "//  - fecha: día de la oferta (AAAA-MM-DD). actualizado: hora en que se publicó (HH:MM).",
    "//  - demo: true muestra el aviso de \"datos de demostración\".",
    "//  - whatsapp: número del negocio con código de país (52 para México), solo dígitos.",
    "//    Si está vacío, WhatsApp deja que la persona elija el contacto (así no se publica ningún teléfono).",
    "// ====================================================================="
  ].join("\n");

  var PATRON_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

  // Separadores de línea y de párrafo de Unicode: se construyen por su número para que el archivo no los contenga.
  var SEP_LINEA = String.fromCharCode(0x2028);
  var SEP_PARRAFO = String.fromCharCode(0x2029);
  var RE_CONTROL = new RegExp("[\\u0000-\\u001F\\u007F" + SEP_LINEA + SEP_PARRAFO + "]+", "g");

  // ---------- utilidades de texto y fechas ----------

  // Quita caracteres de control y espacios repetidos.
  function limpiar(texto) {
    return String(texto === undefined || texto === null ? "" : texto)
      .replace(RE_CONTROL, " ")
      .replace(/\s+/g, " ")
      .trim();
  }

  function relleno(n) { return (n < 10 ? "0" : "") + n; }
  function fechaLocal(d) { return d.getFullYear() + "-" + relleno(d.getMonth() + 1) + "-" + relleno(d.getDate()); }
  function horaLocal(d) { return relleno(d.getHours()) + ":" + relleno(d.getMinutes()); }
  function aHHMM(minutos) { return relleno(Math.floor(minutos / 60)) + ":" + relleno(minutos % 60); }

  // "Tamales oaxaqueños" -> "tamales-oaxaquenos"
  function aSlug(texto) {
    var s = String(texto === undefined || texto === null ? "" : texto)
      .normalize("NFD").replace(/[̀-ͯ]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 40)
      .replace(/-+$/, "");
    return s || "platillo";
  }

  // Conserva los id existentes que sean válidos y únicos; a los demás les crea uno a partir del nombre.
  function asignarIds(lista) {
    var usados = {};
    var fijos = lista.map(function (p) {
      var id = String(p.id || "");
      if (PATRON_ID.test(id) && id.length <= 50 && !usados[id]) { usados[id] = true; return id; }
      return null;
    });
    return lista.map(function (p, i) {
      if (fijos[i] !== null) return fijos[i];
      var base = aSlug(p.nombre);
      var id = base;
      var n = 2;
      while (usados[id]) { id = base + "-" + n; n++; }
      usados[id] = true;
      return id;
    });
  }

  // 10 dígitos -> se agrega el 52 de México; 12 a 15 dígitos -> número completo; vacío -> sin número.
  function normalizarWhatsApp(texto) {
    var d = String(texto === undefined || texto === null ? "" : texto).replace(/\D/g, "");
    if (d === "") return { ok: true, valor: "", agregoPais: false };
    if (d.length === 10) return { ok: true, valor: "52" + d, agregoPais: true };
    if (d.length >= 12 && d.length <= 15) return { ok: true, valor: d, agregoPais: false };
    return { ok: false, valor: d, agregoPais: false };
  }

  // "55" -> 55; "$12,50" -> 12.5; "0", "abc" o más de 2 decimales -> NaN
  function precioValido(valor) {
    var t = String(valor === undefined || valor === null ? "" : valor)
      .trim().replace(/^\$\s*/, "").replace(",", ".");
    if (!/^\d{1,4}(\.\d{1,2})?$/.test(t)) return NaN;
    var n = Number(t);
    return n > 0 && n <= LIM.precioMax ? n : NaN;
  }

  // Fecha real del calendario con formato AAAA-MM-DD.
  function fechaValida(texto) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(texto || ""));
    if (!m) return false;
    var a = Number(m[1]);
    var mes = Number(m[2]);
    var dia = Number(m[3]);
    var d = new Date(Date.UTC(a, mes - 1, dia));
    return a >= 2000 && a <= 2100 && d.getUTCFullYear() === a && d.getUTCMonth() === mes - 1 && d.getUTCDate() === dia;
  }

  // ---------- validación ----------

  // Devuelve { ok, errores, avisos, datos }. "datos" es la oferta ya limpia, con la misma forma que menu.js.
  function validarMenu(entrada, ahora) {
    var errores = [];
    var avisos = [];
    var e = entrada || {};
    var n = e.negocio || {};
    var h = n.horario || {};
    var hoy = fechaLocal(ahora || new Date());

    function obligatorio(valor, max, falta, largo) {
      var t = limpiar(valor);
      if (!t) errores.push(falta);
      else if (t.length > max) errores.push(largo);
      return t;
    }

    var nombre = obligatorio(n.nombre, LIM.nombre, "Escribe el nombre del negocio.",
      "El nombre del negocio debe tener máximo " + LIM.nombre + " caracteres.");
    var giro = obligatorio(n.giro, LIM.giro, "Escribe el giro del negocio (por ejemplo, comida casera).",
      "El giro debe tener máximo " + LIM.giro + " caracteres.");
    var direccion = obligatorio(n.direccion, LIM.direccion, "Escribe la dirección del negocio.",
      "La dirección debe tener máximo " + LIM.direccion + " caracteres.");
    var dias = obligatorio(h.dias, LIM.dias, "Escribe los días de atención (por ejemplo, Lunes a sábado).",
      "Los días de atención deben tener máximo " + LIM.dias + " caracteres.");

    var codigo = limpiar(n.codigo).toUpperCase();
    if (codigo && !/^[A-Z0-9-]{1,10}$/.test(codigo)) {
      errores.push("El código del negocio solo puede llevar letras, números y guion (máximo " + LIM.codigo + "), por ejemplo N01.");
    }

    var abreMin = L.aMinutos(h.abre);
    var cierraMin = L.aMinutos(h.cierra);
    if (isNaN(abreMin)) errores.push("Elige la hora de apertura.");
    if (isNaN(cierraMin)) errores.push("Elige la hora de cierre.");
    if (!isNaN(abreMin) && !isNaN(cierraMin) && abreMin >= cierraMin) {
      errores.push("La hora de apertura debe ser anterior a la de cierre.");
    }

    var wa = normalizarWhatsApp(n.whatsapp);
    if (!wa.ok) {
      errores.push("El WhatsApp debe tener 10 dígitos con lada (por ejemplo 771 123 4567) o el número completo con código de país. Déjalo vacío si el negocio no autorizó publicarlo.");
    }

    var fecha = String(e.fecha || "").trim();
    if (!fechaValida(fecha)) {
      errores.push("Escribe la fecha de la oferta con el formato AAAA-MM-DD (por ejemplo " + hoy + ").");
    }
    var actualizadoMin = L.aMinutos(e.actualizado);
    if (isNaN(actualizadoMin)) errores.push("Escribe la hora en que se actualizó la oferta (HH:MM).");

    var lista = Array.isArray(e.platillos) ? e.platillos : [];
    if (lista.length === 0) errores.push("Agrega al menos un platillo.");
    if (lista.length > LIM.platillos) errores.push("Son demasiados platillos: el máximo es " + LIM.platillos + ".");
    var limpios = lista.map(function (p, i) {
      p = p || {};
      var et = "Platillo " + (i + 1);
      var nom = limpiar(p.nombre);
      if (!nom) errores.push(et + ": escribe el nombre.");
      else if (nom.length > LIM.platillo) errores.push(et + ": el nombre debe tener máximo " + LIM.platillo + " caracteres.");
      var precio = precioValido(p.precio);
      if (isNaN(precio)) {
        errores.push(et + (nom ? " (" + nom + ")" : "") + ": el precio debe ser un número mayor que cero, por ejemplo 55 o 12.50.");
      }
      var desc = limpiar(p.descripcion);
      if (desc.length > LIM.descripcion) {
        errores.push(et + ": la descripción debe tener máximo " + LIM.descripcion + " caracteres.");
      }
      return { id: p.id, nombre: nom, precio: precio, descripcion: desc, disponible: p.disponible !== false };
    });

    var vistos = {};
    var repetidos = {};
    limpios.forEach(function (p) {
      if (!p.nombre) return;
      var clave = aSlug(p.nombre);
      if (vistos[clave] && !repetidos[clave]) {
        repetidos[clave] = true;
        errores.push("Hay dos platillos con el mismo nombre: «" + p.nombre + "».");
      }
      vistos[clave] = true;
    });

    if (e.demo === true) {
      avisos.push("Está marcado como demostración: la página mostrará el aviso de datos de demostración y no la hora de actualización. Desmárcalo para un negocio real.");
    } else if (fechaValida(fecha) && fecha !== hoy) {
      avisos.push("La fecha de la oferta no es la de hoy: la página mostrará «Sin confirmar».");
    }
    if (wa.ok && wa.agregoPais) avisos.push("Se agregó el código de país 52 (México) al número de WhatsApp.");
    if (wa.ok && wa.valor === "") {
      avisos.push("Sin número de WhatsApp: WhatsApp pedirá elegir el contacto. Publica el número solo si el negocio lo autorizó.");
    }
    if (limpios.length > 0 && limpios.every(function (p) { return !p.disponible; })) {
      avisos.push("Todos los platillos están agotados.");
    }

    if (errores.length > 0) return { ok: false, errores: errores, avisos: avisos, datos: null };

    var ids = asignarIds(limpios);
    var datos = {
      version: /^v\d+(\.\d+){0,2}$/.test(String(e.version || "")) ? String(e.version) : "v0.1",
      demo: e.demo === true,
      negocio: {
        codigo: codigo,
        nombre: nombre,
        giro: giro,
        direccion: direccion,
        horario: { abre: aHHMM(abreMin), cierra: aHHMM(cierraMin), dias: dias },
        whatsapp: wa.valor
      },
      fecha: fecha,
      actualizado: aHHMM(actualizadoMin),
      platillos: limpios.map(function (p, i) {
        return { id: ids[i], nombre: p.nombre, precio: p.precio, descripcion: p.descripcion, disponible: p.disponible };
      })
    };
    return { ok: true, errores: [], avisos: avisos, datos: datos };
  }

  // ---------- texto de menu.js ----------

  // Cadena JavaScript entre comillas dobles; "<" y ">" se escriben como < y > por seguridad.
  function cadena(valor) {
    return JSON.stringify(String(valor))
      .replace(/</g, "\\u003c")
      .replace(/>/g, "\\u003e")
      .split(SEP_LINEA).join("\\u202" + "8")
      .split(SEP_PARRAFO).join("\\u202" + "9");
  }

  // Escribe el archivo con el mismo formato que el menu.js publicado.
  function serializar(d) {
    var h = d.negocio.horario;
    var l = [];
    l.push(ENCABEZADO);
    l.push("window.FOODLOCAL_MENU = {");
    l.push("  version: " + cadena(d.version) + ",");
    l.push("  demo: " + (d.demo ? "true" : "false") + ",");
    l.push("  negocio: {");
    l.push("    codigo: " + cadena(d.negocio.codigo) + ",");
    l.push("    nombre: " + cadena(d.negocio.nombre) + ",");
    l.push("    giro: " + cadena(d.negocio.giro) + ",");
    l.push("    direccion: " + cadena(d.negocio.direccion) + ",");
    l.push("    horario: { abre: " + cadena(h.abre) + ", cierra: " + cadena(h.cierra) + ", dias: " + cadena(h.dias) + " },");
    l.push("    whatsapp: " + cadena(d.negocio.whatsapp));
    l.push("  },");
    l.push("  fecha: " + cadena(d.fecha) + ",");
    l.push("  actualizado: " + cadena(d.actualizado) + ",");
    l.push("  platillos: [");
    d.platillos.forEach(function (p, i) {
      l.push("    {");
      l.push("      id: " + cadena(p.id) + ",");
      l.push("      nombre: " + cadena(p.nombre) + ",");
      l.push("      precio: " + String(p.precio) + ",");
      l.push("      descripcion: " + cadena(p.descripcion) + ",");
      l.push("      disponible: " + (p.disponible ? "true" : "false"));
      l.push("    }" + (i < d.platillos.length - 1 ? "," : ""));
    });
    l.push("  ]");
    l.push("};");
    return l.join("\n") + "\n";
  }

  // Punto de entrada: valida y, si todo está bien, devuelve el texto listo para pegar en menu.js.
  function generarMenuJs(entrada, ahora) {
    var v = validarMenu(entrada, ahora);
    if (!v.ok) return { ok: false, errores: v.errores, avisos: v.avisos, datos: null, texto: "" };
    return { ok: true, errores: [], avisos: v.avisos, datos: v.datos, texto: serializar(v.datos) };
  }

  // "5 platillos (4 disponibles, 1 agotado)"
  function resumenOferta(d) {
    var total = d.platillos.length;
    var disp = d.platillos.filter(function (p) { return p.disponible; }).length;
    var ago = total - disp;
    return total + (total === 1 ? " platillo" : " platillos") +
      " (" + disp + (disp === 1 ? " disponible" : " disponibles") + ", " + ago + (ago === 1 ? " agotado" : " agotados") + ")";
  }

  return {
    LIM: LIM,
    ENCABEZADO: ENCABEZADO,
    limpiar: limpiar,
    fechaLocal: fechaLocal,
    horaLocal: horaLocal,
    aSlug: aSlug,
    asignarIds: asignarIds,
    normalizarWhatsApp: normalizarWhatsApp,
    precioValido: precioValido,
    fechaValida: fechaValida,
    validarMenu: validarMenu,
    serializar: serializar,
    generarMenuJs: generarMenuJs,
    resumenOferta: resumenOferta
  };
});
