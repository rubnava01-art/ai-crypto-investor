// Estrategia de camisetas (2026-12-30, orden de Ruben): las 3
// tacticas verificadas del reel Dhix1zFhd7D, con la cuenta honesta.
// Cifras de ejemplo editables: el costo real lo pone cada negocio.
// Nada promete ingresos; el margen sale de los numeros del usuario.

export interface FotoCredito {
  /** Lo que paga el cliente por la primera camiseta. */
  precio: number;
  /** Costo real por camiseta impresa. */
  costo: number;
  /** Credito que devuelve la foto etiquetando la marca. */
  credito: number;
  /** Fee de pago en % sobre el precio (ej. 3 = 3 %). */
  feePct: number;
}

export interface FotoCreditoResultado {
  fee: number;
  /** Margen si el cliente NO vuelve a usar el credito. */
  margenSinFoto: number;
  /** Margen total si vuelve y usa el credito en la segunda. */
  margenConFoto: number;
  /** Lo que pone el cliente de su bolsillo en la segunda. */
  segundaClientePone: number;
  /** Costo maximo por camiseta para no perder con el credito. */
  costoMaximo: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const pos = (n: number) => (Number.isFinite(n) && n > 0 ? n : 0);

export function fotoCredito(i: FotoCredito): FotoCreditoResultado {
  const precio = pos(i.precio);
  const costo = pos(i.costo);
  const credito = Math.min(pos(i.credito), precio);
  const fee = r2((precio * pos(i.feePct)) / 100);
  const segundaClientePone = r2(precio - credito);
  const feeSegunda = r2((segundaClientePone * pos(i.feePct)) / 100);
  return {
    fee,
    margenSinFoto: r2(precio - costo - fee),
    // Dos ventas: entra precio + (precio-credito), salen 2 costos y 2 fees.
    margenConFoto: r2(precio + segundaClientePone - 2 * costo - fee - feeSegunda),
    segundaClientePone,
    costoMaximo: r2((precio + segundaClientePone - fee - feeSegunda) / 2),
  };
}

export interface Preventa {
  precio: number;
  costo: number;
  /** Meta de unidades numeradas. */
  meta: number;
  feePct: number;
}

export interface PreventaResultado {
  entra: number;
  fabricar: number;
  fees: number;
  queda: number;
}

export function preventa(i: Preventa): PreventaResultado {
  const precio = pos(i.precio);
  const costo = pos(i.costo);
  const meta = Math.floor(pos(i.meta));
  const entra = r2(precio * meta);
  const fees = r2((entra * pos(i.feePct)) / 100);
  const fabricar = r2(costo * meta);
  return { entra, fabricar, fees, queda: r2(entra - fabricar - fees) };
}

export interface Talonario {
  precio: number;
  costo: number;
  /** Descuento del vale para el cliente final. */
  vale: number;
  /** Lo que paga el negocio local por cada vale. */
  pagoNegocio: number;
  /** Vales por talonario. */
  vales: number;
  feePct: number;
}

export interface TalonarioResultado {
  clientePone: number;
  margenPorCamiseta: number;
  talonarioNegocioPaga: number;
  margenTalonarioCompleto: number;
}

export function talonario(i: Talonario): TalonarioResultado {
  const precio = pos(i.precio);
  const costo = pos(i.costo);
  const vale = Math.min(pos(i.vale), precio);
  const pagoNegocio = pos(i.pagoNegocio);
  const vales = Math.floor(pos(i.vales));
  const clientePone = r2(precio - vale);
  const fee = r2((clientePone * pos(i.feePct)) / 100);
  const margenPorCamiseta = r2(clientePone + pagoNegocio - costo - fee);
  return {
    clientePone,
    margenPorCamiseta,
    talonarioNegocioPaga: r2(pagoNegocio * vales),
    margenTalonarioCompleto: r2(margenPorCamiseta * vales),
  };
}
