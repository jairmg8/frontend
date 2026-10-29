import { Routes } from '@angular/router';
import { authGuard } from './core/guards';

const GESTION = ['SSOMA', 'SUPERVISOR', 'GERENCIA', 'ADMINISTRADOR'];

export const routes: Routes = [
  /* ---------------- Registro publico (sin login) ---------------- */
  {
    path: '',
    loadComponent: () => import('./layout/publico').then((m) => m.LayoutPublico),
    children: [
      // Menu de zonas (el logo siempre vuelve aqui)
      { path: '', loadComponent: () => import('./pages/publico/zonas-menu').then((m) => m.ZonasMenuPage), title: 'SIMAP - Reportar' },
      // RF06/RF17: el QR de cada zona apunta a /r/<CodigoQR> y abre directo la pantalla 1
      { path: 'r/:codigo', loadComponent: () => import('./pages/publico/reportar').then((m) => m.ReportarPage), title: 'SIMAP - Nuevo reporte' },
      { path: 'seguimiento', loadComponent: () => import('./pages/publico/seguimiento').then((m) => m.SeguimientoPage), title: 'SIMAP - Seguimiento' },
      { path: 'seguimiento/:codigo', loadComponent: () => import('./pages/publico/seguimiento').then((m) => m.SeguimientoPage), title: 'SIMAP - Seguimiento' },
      { path: 'reportar', redirectTo: '', pathMatch: 'full' },
    ],
  },
  { path: 'login', loadComponent: () => import('./pages/login').then((m) => m.LoginPage), title: 'SIMAP - Ingresar' },

  /* ---------------- Gestion interna (con login) ---------------- */
  {
    path: '',
    loadComponent: () => import('./layout/interno').then((m) => m.LayoutInterno),
    canActivateChild: [authGuard],
    children: [
      { path: 'panel', data: { roles: GESTION }, loadComponent: () => import('./pages/panel').then((m) => m.PanelPage), title: 'SIMAP - Panel SSOMA' },
      { path: 'reportes/:id', data: { roles: GESTION }, loadComponent: () => import('./pages/reporte-detalle').then((m) => m.ReporteDetallePage), title: 'SIMAP - Reporte' },
      { path: 'dashboard', data: { roles: GESTION }, loadComponent: () => import('./pages/dashboard').then((m) => m.DashboardPage), title: 'SIMAP - Dashboard' },
      { path: 'sanciones', data: { roles: ['SSOMA', 'GERENCIA', 'ADMINISTRADOR'] }, loadComponent: () => import('./pages/sanciones').then((m) => m.SancionesPage), title: 'SIMAP - Sanciones' },
      { path: 'admin/dni', data: { roles: ['ADMINISTRADOR'] }, loadComponent: () => import('./pages/admin/validacion-dni').then((m) => m.ValidacionDniPage), title: 'SIMAP - Validación de DNI' },
      { path: 'admin/zonas', data: { roles: ['SSOMA', 'ADMINISTRADOR'] }, loadComponent: () => import('./pages/admin/zonas').then((m) => m.ZonasPage), title: 'SIMAP - Zonas y QR' },
      { path: 'admin/equipos', data: { roles: ['SSOMA', 'ADMINISTRADOR', 'SUPERVISOR'] }, loadComponent: () => import('./pages/admin/equipos').then((m) => m.EquiposPage), title: 'SIMAP - Equipos' },
      { path: 'admin/empresas', data: { roles: ['SSOMA', 'ADMINISTRADOR'] }, loadComponent: () => import('./pages/admin/empresas').then((m) => m.EmpresasPage), title: 'SIMAP - Empresas' },
      { path: 'admin/usuarios', data: { roles: ['ADMINISTRADOR'] }, loadComponent: () => import('./pages/admin/usuarios').then((m) => m.UsuariosPage), title: 'SIMAP - Usuarios' },
      { path: 'admin/auditoria', data: { roles: ['ADMINISTRADOR', 'SSOMA'] }, loadComponent: () => import('./pages/admin/auditoria').then((m) => m.AuditoriaPage), title: 'SIMAP - Auditoría' },
      { path: 'cuenta', loadComponent: () => import('./pages/cuenta').then((m) => m.CuentaPage), title: 'SIMAP - Mi cuenta' },
    ],
  },
  { path: '**', redirectTo: '' },
];
