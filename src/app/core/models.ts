export interface Item { id: number; nombre: string; }
export interface Estado { id: number; nombre: string; orden: number; }
export interface ZonaPublica { id: number; nombre: string; descripcion: string | null; codigoQR: string; }
export interface EquipoPublico { id: number; nombre: string; tipo: string; estadoActual: string; }

export interface Catalogos {
  tipos: Item[];
  estados: Estado[];
  zonas: ZonaPublica[];
  empresas: Item[];
}

export interface UsuarioSesion { id: number; nombres: string; apellidos: string; email: string; rol: string; }
export interface LoginResponse { token: string; expiraEn: string; usuario: UsuarioSesion; }

export interface Pagina<T> {
  contenido: T[];
  pagina: number;
  tamanio: number;
  totalElementos: number;
  totalPaginas: number;
}

export interface NuevoReporte {
  idTipoReporte: number | null;
  idZona: number | null;
  idEquipo: number | null;
  idEmpresaInvolucrada: number | null;
  descripcion: string;
  latitud: number | null;
  longitud: number | null;
  /** Opcional: solo si el reportante decide dejar sus datos */
  dni: string | null;
  aceptaPolitica: boolean;
  tiempoLlenadoMs: number;
  website: string;
}

export interface ReporteCreado { idReporte: number; codigoSeguimiento: string; fechaReporte: string; }

export interface ReporteResumen {
  id: number;
  codigoSeguimiento: string | null;
  tipo: string;
  zona: string;
  equipo: string | null;
  empresa: string | null;
  estado: Estado;
  esAnonimo: boolean;
  descripcion: string;
  fechaReporte: string;
  fechaCierre: string | null;
  estadoDni: EstadoDni | null;
}

export type EstadoDni = 'PENDIENTE' | 'VALIDADO' | 'RECHAZADO';

export interface DatosReportante {
  dni: string;
  dniCompleto: boolean;
  estadoDni: EstadoDni;
  aceptaPolitica: boolean;
  versionPolitica: string | null;
  fechaAceptaPolitica: string | null;
  validadoPor: string | null;
  fechaValidacion: string | null;
  observacion: string | null;
  puedeValidar: boolean;
}

export interface DniReporte {
  idReporte: number;
  codigoSeguimiento: string | null;
  fechaReporte: string;
  tipo: string;
  zona: string;
  dni: string;
  estadoDni: EstadoDni;
  versionPolitica: string | null;
  fechaAceptaPolitica: string | null;
  validadoPor: string | null;
  fechaValidacion: string | null;
  observacion: string | null;
}

export interface Evidencia { id: number; tipoArchivo: 'FOTO' | 'VIDEO'; fechaCarga: string; }

export interface Historial {
  id: number;
  estadoAnterior: string | null;
  estadoNuevo: string;
  responsable: string;
  comentario: string | null;
  fechaCambio: string;
}

export interface Multa {
  id: number; idReporte: number; codigoSeguimiento: string | null; idEmpresa: number; empresa: string;
  monto: number; motivo: string; estado: 'PENDIENTE' | 'PAGADA' | 'ANULADA'; fechaEmision: string;
}

export interface Suspension {
  id: number; idReporte: number; codigoSeguimiento: string | null;
  idEmpresa: number | null; empresa: string | null; idUsuario: number | null; usuario: string | null;
  motivo: string; fechaInicio: string; fechaFin: string | null; activo: boolean;
}

export interface ReporteDetalle {
  id: number;
  codigoSeguimiento: string | null;
  tipo: Item;
  zona: Item;
  equipo: Item | null;
  empresa: Item | null;
  esAnonimo: boolean;
  reportante: string | null;
  datosReportante: DatosReportante | null;
  descripcion: string;
  latitud: number | null;
  longitud: number | null;
  estado: Estado;
  fechaReporte: string;
  fechaCierre: string | null;
  evidencias: Evidencia[];
  historial: Historial[];
  multas: Multa[];
  suspensiones: Suspension[];
  transicionesPermitidas: Estado[];
}

export interface Seguimiento {
  codigoSeguimiento: string;
  tipo: string;
  zona: string;
  estado: string;
  fechaReporte: string;
  fechaCierre: string | null;
  historial: { estado: string; comentario: string | null; fecha: string }[];
}

export interface Conteo { etiqueta: string; total: number; }

export interface Dashboard {
  desde: string;
  hasta: string;
  totalReportes: number;
  abiertos: number;
  cerrados: number;
  tiempoPromedioCierreHoras: number | null;
  multasPendientes: number;
  montoMultasPendiente: number;
  suspensionesActivas: number;
  porEstado: Conteo[];
  porTipo: Conteo[];
  porZona: Conteo[];
  empresasReincidentes: { idEmpresa: number; empresa: string; reportes: number }[];
  tendenciaMensual: Conteo[];
}

export interface Zona { id: number; nombre: string; descripcion: string | null; codigoQR: string; activo: boolean; }
export interface Equipo {
  id: number; idZona: number; zona: string; nombre: string; tipo: string; estadoActual: string; fechaRegistro: string;
}
export interface Empresa {
  id: number; razonSocial: string; ruc: string | null; tipo: string; contacto: string | null; telefono: string | null; activo: boolean;
}
export interface Rol { id: number; nombre: string; descripcion: string | null; }
export interface Usuario {
  id: number; idRol: number; rol: string; nombres: string; apellidos: string; email: string;
  telefono: string | null; activo: boolean; fechaCreacion: string;
}
export interface Auditoria {
  id: number; tabla: string; idRegistro: number; accion: string; usuario: string | null; detalle: string | null; fechaHora: string;
}

export interface ApiError { status: number; mensaje: string; campos?: Record<string, string> | null; }
