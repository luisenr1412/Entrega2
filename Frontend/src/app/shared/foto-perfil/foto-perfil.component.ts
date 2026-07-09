import { Component, Input, Output, EventEmitter, ChangeDetectorRef, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

// ==========================================
// Modal de foto de perfil (estilo LinkedIn)
// Vista con la foto + acciones: Editar / Actualizar / Eliminar.
// El editor permite hacer zoom y reposicionar (arrastrar) antes de guardar.
// Emite la nueva foto (dataURL) o la eliminación al componente padre,
// que es quien la persiste en el backend.
// ==========================================
@Component({
  selector: 'app-foto-perfil',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './foto-perfil.component.html',
  styleUrls: ['./foto-perfil.component.css']
})
export class FotoPerfilComponent {
  @Input() foto = '';
  @Input() iniciales = '';

  @Output() guardar = new EventEmitter<string>();
  @Output() eliminar = new EventEmitter<void>();
  @Output() cerrar = new EventEmitter<void>();

  @ViewChild('canvas') canvasRef?: ElementRef<HTMLCanvasElement>;
  @ViewChild('fileInput') fileInputRef?: ElementRef<HTMLInputElement>;

  modo: 'vista' | 'editar' = 'vista';
  readonly V = 280;           // tamaño del área de edición (px)
  readonly SALIDA = 256;      // tamaño final de la imagen guardada (px)
  zoom = 1;

  private img = new Image();
  private imgW = 0;
  private imgH = 0;
  private baseScale = 1;
  private centerX = 0;        // posición del centro de la imagen (coords del viewport)
  private centerY = 0;
  private arrastrando = false;
  private lastX = 0;
  private lastY = 0;

  constructor(private cdr: ChangeDetectorRef) {}

  cerrarModal() {
    this.cerrar.emit();
  }

  // ---- Acciones de la vista ----
  seleccionarArchivo() {
    this.fileInputRef?.nativeElement.click();
  }

  convirtiendo = false;

  async onArchivo(event: Event) {
    const input = event.target as HTMLInputElement;
    let archivo = input.files && input.files[0];
    if (!archivo) return;
    input.value = '';

    const nombre = archivo.name.toLowerCase();
    const esHeic = archivo.type === 'image/heic' || archivo.type === 'image/heif'
      || nombre.endsWith('.heic') || nombre.endsWith('.heif');

    if (esHeic) {
      // Las fotos HEIC (iPhone) no las decodifica el navegador:
      // se envían al backend, que las convierte a JPEG con libheif nativo.
      try {
        this.convirtiendo = true;
        this.cdr.detectChanges();
        const dataUrlHeic = await this.leerComoDataURL(archivo);
        const res = await fetch('http://localhost:3000/api/perfil/convertir-heic', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ data: dataUrlHeic })
        });
        if (!res.ok) throw new Error('respuesta ' + res.status);
        const json = await res.json();
        this.iniciarEditor(json.foto);
      } catch (e) {
        alert('No se pudo convertir la imagen HEIC. Verifica que el servidor esté corriendo, ' +
              'o convierte la foto a JPG o PNG y súbela.');
      } finally {
        this.convirtiendo = false;
        this.cdr.detectChanges();
      }
      return;
    }

    if (!archivo.type.startsWith('image/')) {
      alert('El archivo debe ser una imagen (JPG, PNG, WEBP o HEIC).');
      return;
    }

    const dataUrl = await this.leerComoDataURL(archivo);
    this.iniciarEditor(dataUrl);
  }

  private leerComoDataURL(archivo: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject('No se pudo leer el archivo.');
      reader.readAsDataURL(archivo);
    });
  }

  editarActual() {
    if (!this.foto) return;
    this.iniciarEditor(this.foto);
  }

  eliminarFoto() {
    if (!this.foto) return;
    if (!confirm('¿Eliminar tu foto de perfil?')) return;
    this.eliminar.emit();
  }

  // ---- Editor ----
  private iniciarEditor(src: string) {
    this.modo = 'editar';
    this.zoom = 1;
    this.cdr.detectChanges(); // monta el canvas en el DOM

    this.img = new Image();
    this.img.onload = () => {
      this.imgW = this.img.width;
      this.imgH = this.img.height;
      this.baseScale = this.V / Math.min(this.imgW, this.imgH);
      this.centerX = this.V / 2;
      this.centerY = this.V / 2;
      this.recalcular();
      this.render();
    };
    this.img.onerror = () => alert('No se pudo cargar la imagen.');
    this.img.src = src;
  }

  onZoom() {
    this.recalcular();
    this.render();
  }

  cancelarEdicion() {
    this.modo = 'vista';
    this.cdr.detectChanges();
  }

  guardarFoto() {
    const scale = this.baseScale * this.zoom;
    const drawW = this.imgW * scale;
    const drawH = this.imgH * scale;
    const offsetX = this.centerX - drawW / 2;
    const offsetY = this.centerY - drawH / 2;

    const out = document.createElement('canvas');
    out.width = this.SALIDA;
    out.height = this.SALIDA;
    const octx = out.getContext('2d');
    if (!octx) return;

    const k = this.SALIDA / this.V;
    octx.drawImage(this.img, offsetX * k, offsetY * k, drawW * k, drawH * k);
    const dataUrl = out.toDataURL('image/jpeg', 0.9);
    this.guardar.emit(dataUrl);
  }

  // ---- Arrastre para reposicionar ----
  iniciarArrastre(event: PointerEvent) {
    this.arrastrando = true;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    (event.target as HTMLElement).setPointerCapture(event.pointerId);
  }

  moverArrastre(event: PointerEvent) {
    if (!this.arrastrando) return;
    this.centerX += event.clientX - this.lastX;
    this.centerY += event.clientY - this.lastY;
    this.lastX = event.clientX;
    this.lastY = event.clientY;
    this.recalcular();
    this.render();
  }

  finArrastre(event: PointerEvent) {
    this.arrastrando = false;
  }

  // Ajusta el centro para que la imagen siempre cubra el viewport circular
  private recalcular() {
    const scale = this.baseScale * this.zoom;
    const halfW = (this.imgW * scale) / 2;
    const halfH = (this.imgH * scale) / 2;
    this.centerX = Math.min(halfW, Math.max(this.V - halfW, this.centerX));
    this.centerY = Math.min(halfH, Math.max(this.V - halfH, this.centerY));
  }

  private render() {
    const canvas = this.canvasRef?.nativeElement;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const scale = this.baseScale * this.zoom;
    const drawW = this.imgW * scale;
    const drawH = this.imgH * scale;
    const offsetX = this.centerX - drawW / 2;
    const offsetY = this.centerY - drawH / 2;

    ctx.clearRect(0, 0, this.V, this.V);
    ctx.drawImage(this.img, offsetX, offsetY, drawW, drawH);
  }
}
