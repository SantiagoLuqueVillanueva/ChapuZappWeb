import { Component, computed, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { AuthService } from '../../core/services/auth.service';

interface EnlaceMenu {
  texto: string;
  ruta: string;
}

const ENLACES_INVITADO: EnlaceMenu[] = [
  { texto: 'Inicio', ruta: '/' },
  { texto: 'Buscar', ruta: '/buscar' },
];

const ENLACES_CLIENTE: EnlaceMenu[] = [
  { texto: 'Buscar', ruta: '/buscar' },
  { texto: 'Mis citas', ruta: '/mis-citas' },
  { texto: 'Mensajes', ruta: '/mensajes' },
  { texto: 'Mi perfil', ruta: '/perfil' },
];

const ENLACES_PROFESIONAL: EnlaceMenu[] = [
  { texto: 'Agenda', ruta: '/agenda' },
  { texto: 'Mensajes', ruta: '/mensajes' },
  { texto: 'Mi perfil', ruta: '/perfil' },
];

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, ButtonComponent, AvatarComponent],
  templateUrl: './header.component.html',
})
export class HeaderComponent {
  private router = inject(Router);
  auth = inject(AuthService);

  menuAbierto = signal(false);

  enlaces = computed(() => {
    const rol = this.auth.usuario()?.rol;
    if (rol === 'PROFESIONAL') {
      return ENLACES_PROFESIONAL;
    }
    if (rol === 'CLIENTE') {
      return ENLACES_CLIENTE;
    }
    return ENLACES_INVITADO;
  });

  alternarMenu(): void {
    this.menuAbierto.update((abierto) => !abierto);
  }

  cerrarMenu(): void {
    this.menuAbierto.set(false);
  }

  cerrarSesion(): void {
    this.cerrarMenu();
    this.auth.logout();
    this.router.navigate(['/'], { replaceUrl: true });
  }
}
