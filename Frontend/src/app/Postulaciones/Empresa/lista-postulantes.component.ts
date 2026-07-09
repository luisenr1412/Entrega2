import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CvPreviewComponent } from '../../shared/cv-preview/cv-preview.component';

// ==========================================
// SPRINT 2 - ÉPICA: GESTIONAR POSTULACIONES (Empresa)
// Historias: Ver lista de postulantes + Ver perfil de postulantes
// ==========================================
@Component({
  selector: 'app-lista-postulantes',
  standalone: true,
  imports: [CommonModule, CvPreviewComponent],
  templateUrl: './lista-postulantes.component.html',
  styleUrls: ['./lista-postulantes.component.css']
})
export class ListaPostulantesComponent implements OnInit {
  empresaId = '';
  postulantes: any[] = [];

  // Perfil seleccionado para el modal "Ver perfil de postulantes"
  perfilSeleccionado: any = null;

  // Estado de la vista previa del CV
  mostrarCvPreview = false;
  cvData = '';
  cvNombre = '';
  cargandoCv = false;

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

  // Descarga el CV del postulante bajo demanda y abre la vista previa
  async verCv(postulante: any) {
    const id = postulante?.estudianteId;
    if (!id) return;
    this.cargandoCv = true;
    this.cdr.detectChanges();
    try {
      const res = await fetch(`http://localhost:3000/api/perfil/estudiante/${id}/cv`);
      if (res.ok) {
        const data = await res.json();
        if (data.cv) {
          this.cvData = data.cv;
          this.cvNombre = data.cvNombre || 'cv.pdf';
          this.mostrarCvPreview = true;
        } else {
          alert('Este postulante no tiene un CV cargado.');
        }
      } else {
        alert('No se pudo obtener el CV.');
      }
    } catch (e) {
      alert('No se pudo conectar con el servidor.');
    } finally {
      this.cargandoCv = false;
      this.cdr.detectChanges();
    }
  }

  cerrarCvPreview() {
    this.mostrarCvPreview = false;
    this.cvData = '';
    this.cdr.detectChanges();
  }
}
