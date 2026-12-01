// Pruebas automáticas del generador de la oferta (admin-logic.js), sin navegador.
// Uso:  node pruebas_admin.js      (devuelve código 0 si todo pasa, 1 si algo falla)
"use strict";
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const A = require("./admin-logic.js");
const L = require("./logic.js");

let pasadas = 0;
function prueba(nombre, fn) {
  try { fn(); pasadas++; console.log("OK    " + nombre); }
  catch (e) { console.log("FALLA " + nombre + " -> " + e.message); process.exitCode = 1; }
}

const copia = (o) => JSON.parse(JSON.stringify(o));

// Carga un texto de menu.js como lo haría el navegador y devuelve la oferta.
function cargarMenu(texto) {
  const caja = { window: {} };
  vm.runInNewContext(texto, caja);
  return copia(caja.window.FOODLOCAL_MENU);
}

const TEXTO_MENU = fs.readFileSync(path.join(__dirname, "menu.js"), "utf8").replace(/\r\n/g, "\n");
const ACTUAL = cargarMenu(TEXTO_MENU);
const AHORA = new Date(2026, 11, 1, 12, 0, 0);

// Oferta mínima válida de un negocio real (para variar un solo dato en cada prueba).
function base() {
  return {
    version: "v0.1",
    demo: false,
    negocio: {
      codigo: "N01", nombre: "Tacos Doña Mary", giro: "Tacos y antojitos", direccion: "Calle Hidalgo #10, Centro",
      horario: { abre: "12:00", cierra: "19:00", dias: "Martes a domingo" }, whatsapp: ""
    },
    fecha: "2026-12-01",
    actualizado: "09:15",
    platillos: [
      { id: "", nombre: "Tacos de pastor", precio: "18", descripcion: "Con piña y cilantro.", disponible: true },
      { id: "", nombre: "Agua de jamaica", precio: "$15,50", descripcion: "", disponible: false }
    ]
  };
}

prueba("identificador: sin acentos ni signos, y uno por defecto si el nombre queda vacío", () => {
  assert.strictEqual(A.aSlug("Tamales oaxaqueños"), "tamales-oaxaquenos");
  assert.strictEqual(A.aSlug("¡Tacos al pastor!!"), "tacos-al-pastor");
  assert.strictEqual(A.aSlug("***"), "platillo");
});

prueba("identificadores: se conservan los válidos y los repetidos se renombran", () => {
  const ids = A.asignarIds([{ id: "mole-rojo", nombre: "Mole" }, { id: "", nombre: "Taco" }, { id: "", nombre: "Taco" }, { id: "mole-rojo", nombre: "Otro mole" }]);
  assert.deepStrictEqual(ids, ["mole-rojo", "taco", "taco-2", "otro-mole"]);
});

prueba("WhatsApp: 10 dígitos agregan el 52, vacío es válido y longitudes raras se rechazan", () => {
  assert.deepStrictEqual(A.normalizarWhatsApp("771 123 4567"), { ok: true, valor: "527711234567", agregoPais: true });
  assert.deepStrictEqual(A.normalizarWhatsApp("+52 (771) 123-4567"), { ok: true, valor: "527711234567", agregoPais: false });
  assert.deepStrictEqual(A.normalizarWhatsApp("  "), { ok: true, valor: "", agregoPais: false });
  assert.strictEqual(A.normalizarWhatsApp("12345").ok, false);
  assert.strictEqual(A.normalizarWhatsApp("77112345678").ok, false);
});

prueba("precio: acepta 55, $12,50 y 12.5; rechaza 0, texto, 3 decimales y más de 9999.99", () => {
  assert.strictEqual(A.precioValido("55"), 55);
  assert.strictEqual(A.precioValido("$12,50"), 12.5);
  assert.strictEqual(A.precioValido(12.5), 12.5);
  ["0", "", "abc", "1.234", "10000", "-5", "5 pesos"].forEach((v) => assert.ok(Number.isNaN(A.precioValido(v)), "debía rechazar " + JSON.stringify(v)));
});

prueba("fecha: solo fechas reales del calendario", () => {
  assert.strictEqual(A.fechaValida("2026-12-01"), true);
  assert.strictEqual(A.fechaValida("2028-02-29"), true);
  ["2026-02-30", "2026-13-01", "01/12/2026", "2026-1-5", ""].forEach((v) => assert.strictEqual(A.fechaValida(v), false, v));
});

prueba("la oferta publicada (menu.js) es válida y no cambia al pasar por el generador", () => {
  const r = A.validarMenu(ACTUAL, AHORA);
  assert.strictEqual(r.ok, true, r.errores.join(" | "));
  assert.deepStrictEqual(r.datos, ACTUAL);
});

prueba("el texto generado con la oferta publicada es idéntico, letra por letra, a menu.js", () => {
  const r = A.generarMenuJs(ACTUAL, AHORA);
  assert.strictEqual(r.ok, true);
  assert.strictEqual(r.texto, TEXTO_MENU);
});

prueba("el texto generado se carga como menu.js y reproduce los datos", () => {
  const r = A.generarMenuJs(base(), AHORA);
  assert.strictEqual(r.ok, true, r.errores.join(" | "));
  assert.deepStrictEqual(cargarMenu(r.texto), r.datos);
  assert.deepStrictEqual(r.datos.platillos.map((p) => [p.id, p.precio, p.disponible]), [["tacos-de-pastor", 18, true], ["agua-de-jamaica", 15.5, false]]);
});

prueba("comillas, barras, etiquetas y saltos de línea no rompen el archivo", () => {
  const e = base();
  e.negocio.nombre = 'Tacos "El Güero" \\ <b>';
  e.platillos[0].nombre = "</script><img src=x onerror=alert(1)>";
  e.platillos[0].descripcion = "Línea uno\nlínea dos\t" + String.fromCharCode(0x2028) + "fin 😀";
  const r = A.generarMenuJs(e, AHORA);
  assert.strictEqual(r.ok, true, r.errores.join(" | "));
  assert.ok(!r.texto.includes("</script>"), "no debe quedar </script> literal");
  assert.ok(!r.texto.includes("<img"), "no debe quedar una etiqueta literal");
  const cargado = cargarMenu(r.texto);
  assert.deepStrictEqual(cargado, r.datos);
  assert.strictEqual(cargado.negocio.nombre, 'Tacos "El Güero" \\ <b>');
  assert.strictEqual(cargado.platillos[0].descripcion, "Línea uno línea dos fin 😀");
});

prueba("negocio: faltas de nombre, giro, dirección y días se avisan una por una", () => {
  const e = base();
  e.negocio.nombre = "  "; e.negocio.giro = ""; e.negocio.direccion = ""; e.negocio.horario.dias = "";
  const r = A.validarMenu(e, AHORA);
  assert.strictEqual(r.ok, false);
  ["Escribe el nombre del negocio.", "Escribe el giro del negocio (por ejemplo, comida casera).", "Escribe la dirección del negocio.",
   "Escribe los días de atención (por ejemplo, Lunes a sábado)."].forEach((m) => assert.ok(r.errores.includes(m), "falta el aviso: " + m));
});

prueba("horario: apertura posterior al cierre y horas vacías se rechazan", () => {
  const e = base();
  e.negocio.horario.abre = "19:00"; e.negocio.horario.cierra = "12:00";
  assert.ok(A.validarMenu(e, AHORA).errores.includes("La hora de apertura debe ser anterior a la de cierre."));
  e.negocio.horario.abre = ""; e.negocio.horario.cierra = "25:00";
  const r = A.validarMenu(e, AHORA);
  assert.ok(r.errores.includes("Elige la hora de apertura.") && r.errores.includes("Elige la hora de cierre."));
});

prueba("fecha y hora de actualización inválidas se rechazan", () => {
  const e = base();
  e.fecha = "2026-02-30"; e.actualizado = "";
  const r = A.validarMenu(e, AHORA);
  assert.ok(r.errores.some((m) => m.startsWith("Escribe la fecha de la oferta")));
  assert.ok(r.errores.includes("Escribe la hora en que se actualizó la oferta (HH:MM)."));
});

prueba("platillos: sin platillos, sin nombre, precio inválido y nombre repetido se rechazan", () => {
  const e = base();
  e.platillos = [];
  assert.ok(A.validarMenu(e, AHORA).errores.includes("Agrega al menos un platillo."));
  const f = base();
  f.platillos = [
    { nombre: "", precio: "10", disponible: true },
    { nombre: "Sopa", precio: "0", disponible: true },
    { nombre: "Pozole", precio: "60", disponible: true },
    { nombre: "pozole ", precio: "60", disponible: true }
  ];
  const r = A.validarMenu(f, AHORA);
  assert.ok(r.errores.includes("Platillo 1: escribe el nombre."));
  assert.ok(r.errores.includes("Platillo 2 (Sopa): el precio debe ser un número mayor que cero, por ejemplo 55 o 12.50."));
  assert.ok(r.errores.includes("Hay dos platillos con el mismo nombre: «pozole»."));
});

prueba("máximo de 30 platillos", () => {
  const e = base();
  e.platillos = Array.from({ length: 30 }, (_, i) => ({ nombre: "Platillo " + (i + 1), precio: "10", disponible: true }));
  assert.strictEqual(A.validarMenu(e, AHORA).ok, true);
  e.platillos.push({ nombre: "Uno más", precio: "10", disponible: true });
  assert.ok(A.validarMenu(e, AHORA).errores.includes("Son demasiados platillos: el máximo es 30."));
});

prueba("avisos que no bloquean: demostración, sin WhatsApp, fecha distinta de hoy y todo agotado", () => {
  const e = base();
  e.demo = true; e.platillos.forEach((p) => { p.disponible = false; });
  let r = A.validarMenu(e, AHORA);
  assert.strictEqual(r.ok, true);
  assert.ok(r.avisos.some((a) => a.startsWith("Está marcado como demostración")));
  assert.ok(r.avisos.some((a) => a.startsWith("Sin número de WhatsApp")));
  assert.ok(r.avisos.includes("Todos los platillos están agotados."));
  e.demo = false; e.fecha = "2026-11-30";
  r = A.validarMenu(e, AHORA);
  assert.ok(r.avisos.some((a) => a.startsWith("La fecha de la oferta no es la de hoy")));
});

prueba("negocio real con WhatsApp de 10 dígitos: el enlace del sitio usa el 52", () => {
  const e = base();
  e.negocio.whatsapp = "771 123 4567";
  const r = A.generarMenuJs(e, AHORA);
  assert.strictEqual(r.ok, true);
  assert.ok(r.avisos.includes("Se agregó el código de país 52 (México) al número de WhatsApp."));
  assert.ok(r.texto.includes('whatsapp: "527711234567"'));
  assert.ok(L.urlWhatsApp(cargarMenu(r.texto).negocio.whatsapp, "Hola").startsWith("https://wa.me/527711234567?text="));
});

prueba("con errores no se genera texto", () => {
  const e = base(); e.negocio.nombre = "";
  const r = A.generarMenuJs(e, AHORA);
  assert.strictEqual(r.ok, false);
  assert.strictEqual(r.texto, "");
  assert.strictEqual(r.datos, null);
});

prueba("el generador no modifica los datos que recibe", () => {
  const e = base();
  const antes = JSON.stringify(e);
  A.generarMenuJs(e, AHORA);
  assert.strictEqual(JSON.stringify(e), antes);
});

prueba("el menú generado funciona con la lógica del pedido: total correcto y agotado no se pide", () => {
  const r = A.generarMenuJs(base(), AHORA);
  const [taco, agua] = r.datos.platillos;
  const horario = r.datos.negocio.horario;
  const ok = L.validarPedido({ lineas: [{ ...taco, cantidad: 3 }], hora: "13:00", nota: "", horario });
  assert.deepStrictEqual(ok, { ok: true, errores: [] });
  assert.strictEqual(L.totalPedido([{ ...taco, cantidad: 3 }]), 54);
  const mal = L.validarPedido({ lineas: [{ ...agua, cantidad: 1 }], hora: "13:00", nota: "", horario });
  assert.strictEqual(mal.ok, false);
});

prueba("resumen de la oferta en singular y plural", () => {
  assert.strictEqual(A.resumenOferta(ACTUAL), "5 platillos (4 disponibles, 1 agotado)");
  assert.strictEqual(A.resumenOferta({ platillos: [{ disponible: true }] }), "1 platillo (1 disponible, 0 agotados)");
});

console.log("\n" + pasadas + " pruebas pasadas" + (process.exitCode ? " (hay fallas)" : " · todo en orden"));
