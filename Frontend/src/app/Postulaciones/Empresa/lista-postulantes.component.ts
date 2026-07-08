import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';

// ==========================================
// SPRINT 2 - ÉPICA: GESTIONAR POSTULACIONES (Empresa)
// Historias: Ver lista de postulantes + Ver perfil de postulantes
// ==========================================
@Component({
  selector: 'app-lista-postulantes',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './lista-postulantes.component.html',
  styleUrls: ['./lista-postulantes.component.css']
})
export class ListaPostulantesComponent implements OnInit {
  empresaId = '';
  postulantes: any[] = [];

  // Perfil seleccionado para el modal "Ver perfil de postulantes"
  perfilSeleccionado: any = null;

  constructor(private cdr: ChangeDetectorRef) {
    const usuarioGuardado = sessionStorage.getItem('usuario');
    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);
      this.empresaId = usuario.id || '';
    }
  }

  ngOnInit() {
    this.cargarPostulantes();
  }

  async cargarPostulantes() {
    if (!this.empresaId) return;
    try {
      const res = await fetch(`http://localhost:3000/api/postulaciones/empresa/${this.empresaId}`);
      if (res.ok) {
        this.postulantes = await res.json();
        this.cdr.detectChanges();
      }
    } catch (e) {
      console.error('Error al cargar los postulantes:', e);
    }
  }

  verPerfil(postulante: any) {
    this.perfilSeleccionado = postulante;
    this.cdr.detectChanges();
  }

  cerrarPerfil() {
    this.perfilSeleccionado = null;
    this.cdr.detectChanges();
  }
}
