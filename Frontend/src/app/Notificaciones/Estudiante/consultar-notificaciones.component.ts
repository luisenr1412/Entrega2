import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { PostulacionesComponent } from '../../Postulaciones/postulaciones';
import { PerfilComponent } from '../../Perfil/Estudiante/perfil';
import { PerfilFotoService } from '../../shared/perfil-foto.service';

@Component({
  selector: 'app-consultar-notificaciones',
  standalone: true,
  imports: [CommonModule, PostulacionesComponent, PerfilComponent],
  templateUrl: './consultar-notificaciones.component.html',
  styleUrls: ['./consultar-notificaciones.component.css']
})
export class ConsultarNotificacionesComponent implements OnInit {
  activeTab = 'explorar';
  pasantias: any[] = [];
  showAvisosModal: boolean = false;
  notificaciones: any[] = [];
  estudianteId = '';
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
      this.estudianteId = usuario.id || '';
      const inicialNombre = (usuario.nombre || '').charAt(0);
      const inicialApellido = (usuario.apellido || '').charAt(0);
      this.iniciales = (inicialNombre + inicialApellido).toUpperCase() || 'UC';
      this.fotoPerfil = usuario.foto || '';
      this.perfilFoto.setFoto(this.fotoPerfil);
    }
    // Mantener el avatar del header sincronizado al cambiar o eliminar la foto
    this.perfilFoto.foto$.subscribe(foto => {
      this.fotoPerfil = foto;
      this.cdr.detectChanges();
    });
  }

  ngOnInit() {
    this.cargarPasantias();
  }

  cerrarSesion() {
    sessionStorage.removeItem('usuario');
    sessionStorage.removeItem('tipo');
    this.router.navigate(['/']);
  }

  async cargarPasantias() {
    try {
      const respuesta = await fetch('http://localhost:3000/api/pasantias');
      if (respuesta.ok) {
        const pasantias = await respuesta.json();
        // El estado "aplicado" se calcula por estudiante: una pasantía aparece
        // como aplicada solo si ESTE estudiante tiene una postulación para ella.
        // Así cada estudiante ve sus propias postulaciones y no las de otros.
        const misAplicadas = await this.obtenerMisPasantiasAplicadas();
        this.pasantias = pasantias.map((p: any) => ({
          ...p,
          aplicado: misAplicadas.has(p.id)
        }));
        this.cdr.detectChanges();
      }
    } catch (error) {
      console.error("Error al cargar las pasantías:", error);
    }
  }

  // Devuelve el conjunto de IDs de pasantías a las que este estudiante ya se postuló.
  async obtenerMisPasantiasAplicadas(): Promise<Set<string>> {
    const aplicadas = new Set<string>();
    if (!this.estudianteId) return aplicadas;
    try {
      const res = await fetch('http://localhost:3000/api/postulaciones');
      if (res.ok) {
        const todas = await res.json();
        todas
          .filter((p: any) => p.estudianteId === this.estudianteId)
          .forEach((p: any) => aplicadas.add(p.pasantiaId));
      }
    } catch (e) {
      console.error("Error al cargar mis postulaciones:", e);
    }
    return aplicadas;
  }

  setTab(tab: string) {
    this.activeTab = tab;
    this.cdr.detectChanges();
  }

  toggleAvisos() {
    this.showAvisosModal = !this.showAvisosModal;
    if (this.showAvisosModal) {
      this.cargarNotificaciones();
    }
    this.cdr.detectChanges();
  }

  async cargarNotificaciones() {
    try {
      // Endpoint del Sprint 2: solo trae las notificaciones que el estudiante
      // no ha eliminado de su bandeja. Si no hay id, usa el endpoint global.
      const url = this.estudianteId
        ? `http://localhost:3000/api/notificaciones/estudiante/${this.estudianteId}`
        : 'http://localhost:3000/api/notificaciones';
      const respuesta = await fetch(url);
      if (respuesta.ok) {
        this.notificaciones = await respuesta.json();
        this.cdr.detectChanges();
      }
    } catch (error) {
      console.error("Error al cargar notificaciones:", error);
    }
  }

  // SPRINT 2 - Historia: Eliminar notificaciones (Estudiante)
  async eliminarNotificacion(id: string) {
    if (!this.estudianteId) return;
    if (!confirm('¿Eliminar esta notificación de tu bandeja?')) return;
    try {
      const respuesta = await fetch(
        `http://localhost:3000/api/notificaciones/estudiante/${this.estudianteId}/${id}`,
        { method: 'DELETE' }
      );
      if (respuesta.ok) {
        await this.cargarNotificaciones();
      }
    } catch (error) {
      console.error("Error al eliminar la notificación:", error);
    }
  }

  async aplicar(job: any) {
    const hoy = new Date();
    const fechaFormateada = `${hoy.getDate()}/${hoy.getMonth() + 1}/${hoy.getFullYear()}`;

    const nuevaPostulacion = {
      id: 'post_' + Math.floor(Math.random() * 1000),
      pasantiaId: job.id,
      pasantia: job.titulo,
      empresa: job.empresa,
      fecha: fechaFormateada,
      estado: 'En revisión',
      // Campos del Sprint 2: vinculan la postulación con el estudiante y la empresa
      estudianteId: this.estudianteId,
      empresaId: job.empresaId
    };

    try {
      const respuesta = await fetch('http://localhost:3000/api/postulaciones', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nuevaPostulacion)
      });

      if (respuesta.ok) {
        job.aplicado = true;
        alert(`¡Te has postulado con éxito a: ${job.titulo}!`);
        await this.cargarPasantias();
        this.cdr.detectChanges();
      } else {
        alert('Hubo un error al procesar tu postulación en el servidor.');
      }
    } catch (error) {
      console.error("Error enviando la postulación:", error);
      alert('No se pudo conectar con el servidor.');
    }
  }
}