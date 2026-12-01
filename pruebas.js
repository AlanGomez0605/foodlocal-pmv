// Pruebas automáticas de la lógica del pedido (sin navegador).
// Uso:  node pruebas.js      (devuelve código 0 si todo pasa, 1 si algo falla)
"use strict";
const assert = require("assert");
const L = require("./logic.js");

let pasadas = 0;
function prueba(nombre, fn) {
  try { fn(); pasadas++; console.log("OK    " + nombre); }
  catch (e) { console.log("FALLA " + nombre + " -> " + e.message); process.exitCode = 1; }
}

const mole = { id: "mole-rojo", nombre: "Mole rojo", precio: 55, cantidad: 2, disponible: true };
const horchata = { id: "agua-horchata", nombre: "Agua de horchata", precio: 15, cantidad: 1, disponible: true };
const horario = { abre: "11:00", cierra: "18:00" };

prueba("formato de pesos: enteros y centavos", () => {
  assert.strictEqual(L.formatoPesos(55), "$55");
  assert.strictEqual(L.formatoPesos(12.5), "$12.50");
  assert.strictEqual(L.formatoPesos(0), "$0");
});

prueba("total del pedido del prototipo: 2 x $55 + $15 = $125", () => {
  assert.strictEqual(L.totalPedido([mole, horchata]), 125);
});

prueba("total con decimales no acumula error de redondeo", () => {
  const l = [{ precio: 0.1, cantidad: 3 }, { precio: 0.2, cantidad: 3 }];
  assert.strictEqual(L.totalPedido(l), 0.9);
});

prueba("mensaje de WhatsApp igual al del prototipo (pantalla 5)", () => {
  const esperado = [
    "¡Hola! Pedido desde FoodLocal:",
    "• 2x Mole rojo ($110)",
    "• 1x Agua de horchata ($15)",
    "Total: $125",
    "Recoger a las 14:00",
    "Nota: sin cebolla.",
    "¡Gracias!"
  ].join("\n");
  assert.strictEqual(L.armarMensaje({ lineas: [mole, horchata], hora: "14:00", nota: "sin cebolla." }), esperado);
});

prueba("sin nota no se agrega la línea de nota", () => {
  const m = L.armarMensaje({ lineas: [mole], hora: "13:30", nota: "   " });
  assert.ok(!m.includes("Nota:"));
  assert.ok(m.includes("Total: $110"));
});

prueba("la nota se limpia: sin saltos de línea ni espacios repetidos", () => {
  assert.strictEqual(L.limpiarNota("  sin \n\n cebolla   por favor "), "sin cebolla por favor");
});

prueba("pedido válido", () => {
  const v = L.validarPedido({ lineas: [mole, horchata], hora: "14:00", nota: "sin cebolla", horario });
  assert.deepStrictEqual(v, { ok: true, errores: [] });
});

prueba("carrito vacío se rechaza", () => {
  const v = L.validarPedido({ lineas: [], hora: "14:00", nota: "", horario });
  assert.strictEqual(v.ok, false);
  assert.ok(v.errores.includes("Agrega al menos un platillo."));
});

prueba("sin hora o con hora inválida se rechaza", () => {
  assert.ok(L.validarPedido({ lineas: [mole], hora: "", nota: "", horario }).errores.includes("Elige la hora de recogida."));
  assert.ok(L.validarPedido({ lineas: [mole], hora: "25:99", nota: "", horario }).errores.includes("Elige la hora de recogida."));
});

prueba("hora fuera del horario del negocio se rechaza", () => {
  const v = L.validarPedido({ lineas: [mole], hora: "20:00", nota: "", horario });
  assert.ok(v.errores.includes("El negocio atiende de 11:00 a 18:00."));
  assert.strictEqual(L.validarPedido({ lineas: [mole], hora: "11:00", nota: "", horario }).ok, true);
  assert.strictEqual(L.validarPedido({ lineas: [mole], hora: "18:00", nota: "", horario }).ok, true);
});

prueba("un platillo agotado no se puede pedir", () => {
  const agotado = { id: "tamales", nombre: "Tamales oaxaqueños", precio: 35, cantidad: 1, disponible: false };
  const v = L.validarPedido({ lineas: [agotado], hora: "14:00", nota: "", horario });
  assert.strictEqual(v.ok, false);
  assert.ok(v.errores.some((e) => e.includes("agotados") && e.includes("Tamales oaxaqueños")));
});

prueba("cantidad fuera de 1 a 10 se rechaza", () => {
  const v = L.validarPedido({ lineas: [{ ...mole, cantidad: 11 }], hora: "14:00", nota: "", horario });
  assert.strictEqual(v.ok, false);
  const w = L.validarPedido({ lineas: [{ ...mole, cantidad: 0 }], hora: "14:00", nota: "", horario });
  assert.strictEqual(w.ok, false);
});

prueba("nota de más de 140 caracteres se rechaza", () => {
  const v = L.validarPedido({ lineas: [mole], hora: "14:00", nota: "x".repeat(141), horario });
  assert.ok(v.errores.includes("La nota debe tener máximo 140 caracteres."));
  assert.strictEqual(L.validarPedido({ lineas: [mole], hora: "14:00", nota: "x".repeat(140), horario }).ok, true);
});

prueba("enlace de WhatsApp: sin número vacío la persona elige contacto", () => {
  const m = "Hola\nTotal: $125";
  const u = L.urlWhatsApp("", m);
  assert.ok(u.startsWith("https://wa.me/?text="));
  assert.strictEqual(decodeURIComponent(u.split("?text=")[1]), m);
});

prueba("enlace de WhatsApp: con número usa solo dígitos", () => {
  const u = L.urlWhatsApp("+52 (771) 123-4567", "Hola");
  assert.ok(u.startsWith("https://wa.me/527711234567?text="));
});

prueba("estado de la oferta: hoy o sin confirmar", () => {
  const ahora = new Date(2026, 11, 1, 12, 0, 0);
  assert.deepStrictEqual(L.estadoOferta("2026-12-01", "10:30", ahora), { estado: "hoy", texto: "Oferta actualizada hoy a las 10:30" });
  assert.strictEqual(L.estadoOferta("2026-11-30", "10:30", ahora).estado, "sin-confirmar");
});

console.log("\n" + pasadas + " pruebas pasadas" + (process.exitCode ? " (hay fallas)" : " · todo en orden"));
