import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest } from '../../shared/models/auth.model';
import { UpdateMeRequest, Usuario } from '../../shared/models/usuario.model';

const CLAVE_TOKEN = 'chapuzapp_token';
const CLAVE_USUARIO = 'chapuzapp_usuario';
const AUTH = `${environment.apiUrl}/auth`;
const YO = `${environment.apiUrl}/users/me`;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  private usuarioActual = signal<Usuario | null>(this.leerUsuarioGuardado());

  usuario = this.usuarioActual.asReadonly();
  estaLogueado = computed(() => this.usuarioActual() !== null);

  login(datos: LoginRequest): Observable<LoginResponse> {
    return this.http
      .post<LoginResponse>(`${AUTH}/login`, datos)
      .pipe(tap((respuesta) => this.guardarSesion(respuesta)));
  }

  registro(datos: RegisterRequest): Observable<Usuario> {
    return this.http.post<Usuario>(`${AUTH}/register`, datos);
  }

  actualizarPerfil(cambios: UpdateMeRequest): Observable<Usuario> {
    return this.http
      .patch<Usuario>(YO, cambios)
      .pipe(tap((usuario) => this.guardarUsuario(usuario)));
  }

  cargarPerfil(): Observable<Usuario> {
    return this.http.get<Usuario>(YO).pipe(tap((usuario) => this.guardarUsuario(usuario)));
  }

  cambiarFoto(archivo: File): Observable<Usuario> {
    const datos = new FormData();
    datos.append('foto', archivo);
    return this.http
      .put<Usuario>(`${YO}/foto`, datos)
      .pipe(tap((usuario) => this.guardarUsuario(usuario)));
  }

  logout(): void {
    localStorage.removeItem(CLAVE_TOKEN);
    localStorage.removeItem(CLAVE_USUARIO);
    this.usuarioActual.set(null);
  }

  getToken(): string | null {
    return localStorage.getItem(CLAVE_TOKEN);
  }

  private guardarSesion(respuesta: LoginResponse): void {
    localStorage.setItem(CLAVE_TOKEN, respuesta.token);
    this.guardarUsuario(respuesta.usuario);
  }

  private guardarUsuario(usuario: Usuario): void {
    localStorage.setItem(CLAVE_USUARIO, JSON.stringify(usuario));
    this.usuarioActual.set(usuario);
  }

  private leerUsuarioGuardado(): Usuario | null {
    const token = localStorage.getItem(CLAVE_TOKEN);
    const guardado = localStorage.getItem(CLAVE_USUARIO);
    if (!token || !guardado || tokenCaducado(token)) {
      localStorage.removeItem(CLAVE_TOKEN);
      localStorage.removeItem(CLAVE_USUARIO);
      return null;
    }
    return JSON.parse(guardado) as Usuario;
  }
}

// El JWT es cabecera.payload.firma; el payload es JSON en base64url con exp en segundos
function tokenCaducado(token: string): boolean {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const { exp } = JSON.parse(atob(payload)) as { exp?: number };
    return exp !== undefined && exp * 1000 < Date.now();
  } catch {
    return true;
  }
}
