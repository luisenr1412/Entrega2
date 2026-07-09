import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { VacanteComponent } from '../../Vacantes/vacante';
// Componentes del Sprint 2
import { ListaPostulantesComponent } from '../../Postulaciones/Empresa/lista-postulantes.component';
import { PerfilEmpresaComponent } from '../../Perfil/Empresa/perfil-empresa.component';
import { PerfilFotoService } from '../../shared/perfil-foto.service';

@Component({
  selector: 'app-generar-notificacion',
  standalone: true,
  imports: [CommonModule, VacanteComponent, ListaPostulantesComponent, PerfilEmpresaComponent],
  templateUrl: './generar-notificacion.component.html',
  styleUrls: ['./generar-notificacion.component.css']
})
export class GenerarNotificacionComponent {
  activeTab = 'ofertas';
  ofertasActivas = 0;
  totalAplicaciones = 0;
  ofertasCerradas = 0;
  showCrearNotificacionModal = false;
  notificacionesPublicadas = 0;
  notificaciones: any[] = [];
  empresaId = '';
  empresaNombre = '';
  iniciales = '';
  fotoPerfil = '';

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private perfilFoto: PerfilFotoService
  ) {
    const usuarioGuardado = sessionStorage.getItem('usuario');
    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);
      this.empresaId = usuario.id || '';
      this.empresaNombre = usuario.nombre || '';
      this.iniciales = (this.empresaNombre || 'UC').substring(0, 2).toUpperCase();
      this.fotoPerfil = usuario.foto || '';
      this.perfilFoto.setFoto(this.fotoPerfil);
    }
    // Mantener el avatar del header sincronizado al cambiar o eliminar la foto
    this.perfilFoto.foto$.subscribe(foto => {
      this.fotoPerfil = foto;
      this.cdr.detectChanges();
    });
    this.cargarDatosEmpresa();
  }

  cerrarSesion() {
    sessionStorage.removeItem('usuario');
    sessionStorage.removeItem('tipo');
    this.router.navigate(['/']);
  }

  setTab(tab: string) {
    this.activeTab = tab;
    if (tab === 'notificaciones') this.cargarNotificaciones();
    else if (tab === 'ofertas') this.cargarDatosEmpresa();
    this.cdr.detectChanges();
  }

  async cargarDatosEmpresa() {
    if (!this.empresaId) return;
    try {
      const res = await fetch(`http://localhost:3000/api/vacantes/${this.empresaId}`);
      if (res.ok) {
        const vacantes = await res.json();
        this.ofertasActivas = vacantes.filter((v: any) => v.estado === 'Activa' || !v.estado).length;
        this.ofertasCerradas = vacantes.filter((v: any) => v.estado === 'Cerrada').length;
        this.totalAplicaciones = vacantes.reduce((sum: number, c: any) => sum + (c.aplicantes || 0), 0);
        this.cdr.detectChanges();
      }
    } catch (e) { console.error(e); }
  }

  abrirModalNotificacion() { this.showCrearNotificacionModal = true; this.cdr.detectChanges(); }
  cerrarModalNotificacion() { this.showCrearNotificacionModal = false; this.cdr.detectChanges(); }

  async cargarNotificaciones() {
    try {
      const res = await fetch('http://localhost:3000/api/notificaciones');
      if (res.ok) {
        const todas = await res.json();
        // Cada empresa solo gestiona (ve y elimina) sus propias notificaciones
        this.notificaciones = todas.filter((n: any) => n.empresaId === this.empresaId);
        this.notificacionesPublicadas = this.notificaciones.length;
        this.cdr.detectChanges();
      }
    } catch (e) { console.error(e); }
  }

  async publicarNotificacion(titulo: string, mensaje: string) {
    if (!titulo || !mensaje) { alert("Completa el título y el mensaje."); return; }
    try {
      const res = await fetch('http://localhost:3000/api/notificaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ titulo, mensaje, empresaId: this.empresaId })
      });
      if (res.ok) { this.cerrarModalNotificacion(); await this.cargarNotificaciones(); }
    } catch (e) { console.error(e); }
  }

  eliminarNotificacion(id: string) {
    setTimeout(async () => {
      if (confirm("¿Eliminar esta notificación?")) {
        try {
          const res = await fetch(`http://localhost:3000/api/notificaciones/${id}?empresaId=${this.empresaId}`, { method: 'DELETE' });
          if (res.ok) await this.cargarNotificaciones();
          else { const err = await res.json().catch(() => ({})); alert(err.error || 'No se pudo eliminar la notificación.'); }
        } catch (e) { console.error(e); }
      }
    }, 0);
  }
}