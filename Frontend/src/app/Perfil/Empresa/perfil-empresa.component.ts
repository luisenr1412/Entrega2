import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

// ==========================================
// SPRINT 2 - ÉPICA: GESTIONAR PERFIL (Empresa)
// Historia: Eliminar perfil (Empresa)
// ==========================================
@Component({
  selector: 'app-perfil-empresa',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './perfil-empresa.component.html',
  styleUrls: ['./perfil-empresa.component.css']
})
export class PerfilEmpresaComponent implements OnInit {
  empresaId = '';
  miPerfil: any = {};
  iniciales = '';

  constructor(private cdr: ChangeDetectorRef, private router: Router) {
    const usuarioGuardado = sessionStorage.getItem('usuario');
    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);
      this.empresaId = usuario.id || '';
    }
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
