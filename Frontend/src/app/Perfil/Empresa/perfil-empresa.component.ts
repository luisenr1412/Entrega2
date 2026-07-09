import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PerfilFotoService } from '../../shared/perfil-foto.service';
import { FotoPerfilComponent } from '../../shared/foto-perfil/foto-perfil.component';

// ==========================================
// SPRINT 2 - ÉPICA: GESTIONAR PERFIL (Empresa)
// Historia: Eliminar perfil (Empresa)
// ==========================================
@Component({
  selector: 'app-perfil-empresa',
  standalone: true,
  imports: [CommonModule, FotoPerfilComponent],
  templateUrl: './perfil-empresa.component.html',
  styleUrls: ['./perfil-empresa.component.css']
})
export class PerfilEmpresaComponent implements OnInit {
  empresaId = '';
  miPerfil: any = {};
  iniciales = '';
  mostrarFotoModal = false;

  constructor(
    private cdr: ChangeDetectorRef,
    private router: Router,
    private perfilFoto: PerfilFotoService
  ) {
    const usuarioGuardado = sessionStorage.getItem('usuario');
    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);
      this.empresaId = usuario.id || '';
    }
  }

  // ==========================================
  // Foto de perfil de la empresa
  // ==========================================
  abrirFotoModal() {
    this.mostrarFotoModal = true;
    this.cdr.detectChanges();
  }

  cerrarFotoModal() {
    this.mostrarFotoModal = false;
    this.cdr.detectChanges();
  }

  onGuardarFoto(foto: string) {
    this.persistirFoto(foto);
  }

  onEliminarFoto() {
    this.persistirFoto('');
  }

  private async persistirFoto(foto: string) {
    if (!this.empresaId) return;
    try {
      const res = await fetch(`http://localhost:3000/api/perfil/empresa/${this.empresaId}/foto`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ foto })
      });
      if (res.ok) {
        this.miPerfil.foto = foto;
        const usuarioGuardado = sessionStorage.getItem('usuario');
        if (usuarioGuardado) {
          const usuario = JSON.parse(usuarioGuardado);
          sessionStorage.setItem('usuario', JSON.stringify({ ...usuario, foto }));
        }
        this.perfilFoto.setFoto(foto);
        this.mostrarFotoModal = false;
      } else {
        alert('No se pudo guardar la foto.');
      }
    } catch (e) {
      alert('No se pudo conectar con el servidor.');
    }
    this.cdr.detectChanges();
  }

  ngOnInit() {
    this.cargarPerfil();
  }

  async cargarPerfil() {
    if (!this.empresaId) return;
    try {
      const res = await fetch(`http://localhost:3000/api/perfil/empresa/${this.empresaId}`);
      if (res.ok) {
        this.miPerfil = await res.json();
        this.iniciales = (this.miPerfil?.nombre || 'UC').substring(0, 2).toUpperCase();
        this.cdr.detectChanges();
      }
    } catch (e) {
      console.error('Error al cargar el perfil de la empresa:', e);
    }
  }

  async eliminarPerfil() {
    const confirmar = confirm(
      '¿Seguro que deseas eliminar el perfil de tu empresa? ' +
      'Se eliminarán también todas tus vacantes y postulaciones asociadas. Esta acción no se puede deshacer.'
    );
    if (!confirmar) return;

    try {
      const res = await fetch(`http://localhost:3000/api/perfil/empresa/${this.empresaId}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        alert('Perfil de empresa eliminado con éxito.');
        sessionStorage.removeItem('usuario');
        sessionStorage.removeItem('tipo');
        this.router.navigate(['/']);
      } else {
        alert('No se pudo eliminar el perfil.');
      }
    } catch (e) {
      alert('No se pudo conectar con el servidor.');
    }
  }
}
