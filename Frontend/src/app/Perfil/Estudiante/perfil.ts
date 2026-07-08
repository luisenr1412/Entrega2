import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

@Component({
  selector: 'app-perfil-estudiante',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './perfil.html',
  styleUrls: ['./perfil.css']
})
export class PerfilComponent implements OnInit {
  miPerfil: any = {};
  userInitials: string = '';

  // SPRINT 2 - Estado del formulario de edición
  mostrarModalEditar = false;
  formEditar: any = {};
  habilidadesTexto = '';
  nuevaPassword = '';
  confirmarPassword = '';

  // Mismas opciones de semestre que en el registro de estudiante
  semestres = ['1° Semestre','2° Semestre','3° Semestre','4° Semestre',
               '5° Semestre','6° Semestre','7° Semestre','8° Semestre',
               '9° Semestre','10° Semestre'];

  constructor(private cdr: ChangeDetectorRef, private router: Router) {}

  ngOnInit() {
    this.cargarPerfil();
  }

  async cargarPerfil() {
    try {
      // Leemos el usuario guardado al hacer login
      const usuarioGuardado = sessionStorage.getItem('usuario');
      let url = 'http://localhost:3000/api/perfil';

      if (usuarioGuardado) {
        const usuario = JSON.parse(usuarioGuardado);
        if (usuario.id) {
          url = `http://localhost:3000/api/perfil?id=${usuario.id}`;
        }
      }

      const res = await fetch(url);
      if (res.ok) {
        this.miPerfil = await res.json();

        if (this.miPerfil?.nombre && this.miPerfil?.apellido) {
          const primerNombre = this.miPerfil.nombre.split(' ')[0];
          const primerApellido = this.miPerfil.apellido.split(' ')[0];
          this.userInitials = (primerNombre.charAt(0) + primerApellido.charAt(0)).toUpperCase();
        } else {
          this.userInitials = 'UC';
        }

        this.cdr.detectChanges();
      }
    } catch (e) {
      console.error("Error al cargar el perfil:", e);
    }
  }

  // ==========================================
  // SPRINT 2 - Historia: Editar perfil
  // ==========================================
  abrirModalEditar() {
    // Copia de los datos actuales para editarlos sin alterar la vista hasta guardar
    this.formEditar = { ...this.miPerfil };
    this.habilidadesTexto = (this.miPerfil?.habilidades || []).join(', ');
    this.nuevaPassword = '';
    this.confirmarPassword = '';
    this.mostrarModalEditar = true;
    this.cdr.detectChanges();
  }

  cerrarModalEditar() {
    this.mostrarModalEditar = false;
    this.cdr.detectChanges();
  }

  async guardarPerfil() {
    const id = this.miPerfil?.id;
    if (!id) return;

    // Convierte el texto de habilidades ("Java, SQL") en un arreglo limpio
    const habilidades = this.habilidadesTexto
      .split(',')
      .map(h => h.trim())
      .filter(h => h.length > 0);

    // La carrera y la sede no se envían: no son editables.
    const datos: any = {
      nombre: this.formEditar.nombre,
      apellido: this.formEditar.apellido,
      telefono: this.formEditar.telefono,
      semestre: this.formEditar.semestre,
      habilidades
    };

    // Cambio de contraseña (opcional): solo si el estudiante escribió una nueva.
    if (this.nuevaPassword || this.confirmarPassword) {
      if (this.nuevaPassword !== this.confirmarPassword) {
        alert('Las contraseñas no coinciden.');
        return;
      }
      datos.password = this.nuevaPassword;
    }

    try {
      const res = await fetch(`http://localhost:3000/api/perfil/estudiante/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(datos)
      });
      if (res.ok) {
        const data = await res.json();
        // Actualiza el perfil en pantalla y la sesión guardada.
        // La contraseña nunca se guarda en la sesión del navegador.
        const { password, ...datosSinPassword } = datos;
        this.miPerfil = data.perfil || { ...this.miPerfil, ...datosSinPassword };
        const usuarioGuardado = sessionStorage.getItem('usuario');
        if (usuarioGuardado) {
          const usuario = JSON.parse(usuarioGuardado);
          sessionStorage.setItem('usuario', JSON.stringify({ ...usuario, ...datosSinPassword }));
        }
        this.cerrarModalEditar();
        this.cargarPerfil();
      } else {
        const err = await res.json().catch(() => ({}));
        alert(err.error || 'No se pudo actualizar el perfil.');
      }
    } catch (e) {
      alert('No se pudo conectar con el servidor.');
    }
  }

  // ==========================================
  // SPRINT 2 - Historia: Eliminar perfil
  // ==========================================
  async eliminarPerfil() {
    const id = this.miPerfil?.id;
    if (!id) return;
    if (!confirm('¿Seguro que deseas eliminar tu perfil? Esta acción no se puede deshacer.')) return;

    try {
      const res = await fetch(`http://localhost:3000/api/perfil/estudiante/${id}`, {
        method: 'DELETE'
      });
      if (res.ok) {
        alert('Tu perfil ha sido eliminado.');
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