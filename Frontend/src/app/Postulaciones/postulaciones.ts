import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-postulaciones-estudiante',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './postulaciones.html', // Corregido el nombre aquí
  styleUrls: ['./postulaciones.css']    // Corregido el nombre aquí
})
export class PostulacionesComponent implements OnInit {
  postulaciones: any[] = [];
  estudianteId = '';

  constructor(private cdr: ChangeDetectorRef) {
    const usuarioGuardado = sessionStorage.getItem('usuario');
    if (usuarioGuardado) {
      const usuario = JSON.parse(usuarioGuardado);
      this.estudianteId = usuario.id || '';
    }
  }

  ngOnInit() {
    this.cargarPostulaciones();
  }

  async cargarPostulaciones() {
    try {
      const respuesta = await fetch('http://localhost:3000/api/postulaciones');
      if (respuesta.ok) {
        const todas = await respuesta.json();
        // Mostrar únicamente las postulaciones del estudiante logueado.
        // Cada estudiante ve solo sus propias postulaciones (no las de otros
        // ni las postulaciones sin dueño).
        this.postulaciones = todas.filter(
          (p: any) => p.estudianteId === this.estudianteId
        );
        this.cdr.detectChanges();
      }
    } catch (error) {
      console.error("Error al cargar las postulaciones:", error);
    }
  }

  // SPRINT 2 - Historia: Retirar postulación
  async retirarPostulacion(post: any) {
    if (!confirm(`¿Retirar tu postulación a "${post.pasantia}"?`)) return;
    try {
      const respuesta = await fetch(`http://localhost:3000/api/postulaciones/${post.id}`, {
        method: 'DELETE'
      });
      if (respuesta.ok) {
        await this.cargarPostulaciones();
      } else {
        alert('No se pudo retirar la postulación.');
      }
    } catch (error) {
      alert('No se pudo conectar con el servidor.');
    }
  }
}