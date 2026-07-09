import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';

// ==========================================
// Modal de vista previa de CV (PDF) con opción de descarga.
// Recibe el CV como data URL y muestra el visor PDF del navegador.
// Se usa tanto en el perfil del estudiante como cuando la empresa lo consulta.
// ==========================================
@Component({
  selector: 'app-cv-preview',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './cv-preview.component.html',
  styleUrls: ['./cv-preview.component.css']
})
export class CvPreviewComponent implements OnInit, OnDestroy {
  @Input() cv = '';
  @Input() nombre = 'cv.pdf';
  @Output() cerrar = new EventEmitter<void>();

  urlSegura?: SafeResourceUrl;
  private blobUrl = '';

  constructor(private sanitizer: DomSanitizer) {}

  ngOnInit() {
    const blob = this.dataUrlABlob(this.cv);
    if (blob) {
      // Se usa un blob: URL (más fiable que data: dentro de un iframe)
      this.blobUrl = URL.createObjectURL(blob);
      this.urlSegura = this.sanitizer.bypassSecurityTrustResourceUrl(this.blobUrl);
    }
  }

  ngOnDestroy() {
    if (this.blobUrl) URL.revokeObjectURL(this.blobUrl);
  }

  descargar() {
    if (!this.blobUrl) return;
    const a = document.createElement('a');
    a.href = this.blobUrl;
    a.download = this.nombre || 'cv.pdf';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  cerrarModal() {
    this.cerrar.emit();
  }

  private dataUrlABlob(dataUrl: string): Blob | null {
    if (!dataUrl || !dataUrl.includes(',')) return null;
    const [cabecera, base64] = dataUrl.split(',');
    const mime = (cabecera.match(/:(.*?);/) || [])[1] || 'application/pdf';
    const binario = atob(base64);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) {
      bytes[i] = binario.charCodeAt(i);
    }
    return new Blob([bytes], { type: mime });
  }
}
