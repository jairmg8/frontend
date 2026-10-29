import { Pipe, PipeTransform } from '@angular/core';

/** Textos legibles para los codigos que vienen de la BD. */
export const ETIQUETAS: Record<string, string> = {
  // Tipos de reporte
  MALA_PRACTICA: 'Mala práctica',
  INCIDENTE: 'Incidente',
  FALLA_EQUIPO: 'Falla de equipo / estructura',
  // Estados
  NUEVO: 'Nuevo',
  EN_REVISION: 'En revisión',
  EN_PROCESO: 'En proceso',
  SUBSANADO: 'Subsanado',
  CERRADO: 'Cerrado',
  // Equipos
  EQUIPO: 'Equipo',
  ESTRUCTURA: 'Estructura',
  OPERATIVO: 'Operativo',
  EN_MANTENIMIENTO: 'En mantenimiento',
  FUERA_DE_SERVICIO: 'Fuera de servicio',
  // Empresas
  PORTUARIA: 'Portuaria',
  LOGISTICA: 'Logística',
  TERCERA: 'Tercera',
  OTRA: 'Otra',
  // DNI
  VALIDADO: 'Validado',
  RECHAZADO: 'Rechazado',
  // Multas
  PENDIENTE: 'Pendiente',
  PAGADA: 'Pagada',
  ANULADA: 'Anulada',
};

export function etiqueta(codigo: string | null | undefined): string {
  if (!codigo) return '';
  return ETIQUETAS[codigo] ?? codigo;
}

@Pipe({ name: 'etiqueta' })
export class EtiquetaPipe implements PipeTransform {
  transform(codigo: string | null | undefined): string {
    return etiqueta(codigo);
  }
}
