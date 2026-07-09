import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Servicio compartido para sincronizar la foto de perfil entre el header
// (avatar de iniciales) y la vista de perfil, sin recargar la página.
@Injectable({ providedIn: 'root' })
export class PerfilFotoService {
  private fotoSubject = new BehaviorSubject<string>('');
  foto$ = this.fotoSubject.asObservable();

  setFoto(foto: string) {
    this.fotoSubject.next(foto || '');
  }
}
