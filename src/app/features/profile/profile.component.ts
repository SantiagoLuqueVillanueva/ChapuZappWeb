import { Component, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { FormFieldComponent } from '../../shared/components/form-field/form-field.component';
import { ButtonComponent } from '../../shared/components/button/button.component';
import { mensajeDeError } from '../../core/utils/api-error';

const PATRON_TELEFONO = /^(\+34)?\s?[6-9](\s?\d){8}$/;

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule, AvatarComponent, FormFieldComponent, ButtonComponent],
  templateUrl: './profile.component.html',
})
export class ProfileComponent {
  private fb = inject(FormBuilder);
  private router = inject(Router);
  private auth = inject(AuthService);

  usuario = computed(() => this.auth.usuario()!);
  guardado = signal(false);
  errorGuardar = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    nombre: [this.usuario().nombre, [Validators.required, Validators.minLength(2)]],
    email: [{ value: this.usuario().email, disabled: true }],
    telefono: [
      this.usuario().telefono ?? '',
      [Validators.required, Validators.pattern(PATRON_TELEFONO)],
    ],
    ciudad: [this.usuario().ciudad ?? '', Validators.required],
  });

  subiendoFoto = signal(false);
  errorFoto = signal<string | null>(null);

  constructor() {
    this.auth.cargarPerfil().subscribe({
      next: () => {
        if (this.form.pristine) this.cancelar();
      },
      error: () => undefined, // si falla, se queda lo guardado en el navegador
    });
  }

  error(campo: 'nombre' | 'email' | 'telefono' | 'ciudad'): string | null {
    const control = this.form.controls[campo];
    if (!control.touched || control.valid) return null;
    if (control.hasError('required')) return 'Este campo es obligatorio';
    if (control.hasError('minlength')) return 'Escribe al menos 2 letras';
    if (control.hasError('email')) return 'Introduce un correo válido';
    if (control.hasError('pattern')) return 'Introduce un teléfono español, p. ej. +34 600 123 456';
    return null;
  }

  guardar(): void {
    if (this.form.invalid || this.form.pristine) return;
    const { nombre, telefono, ciudad } = this.form.getRawValue();
    this.errorGuardar.set(null);
    this.auth.actualizarPerfil({ nombre, telefono, ciudad }).subscribe({
      next: () => {
        this.form.markAsPristine();
        this.guardado.set(true);
        setTimeout(() => this.guardado.set(false), 3000);
      },
      error: (err: unknown) => this.errorGuardar.set(mensajeDeError(err)),
    });
  }

  cambiarFoto(evento: Event): void {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    if (!archivo) return;
    this.errorFoto.set(null);
    this.subiendoFoto.set(true);
    this.auth.cambiarFoto(archivo).subscribe({
      next: () => this.subiendoFoto.set(false),
      error: (err: unknown) => {
        this.subiendoFoto.set(false);
        this.errorFoto.set(mensajeDeError(err));
      },
    });
    entrada.value = '';
  }

  cancelar(): void {
    const u = this.usuario();
    this.form.reset({
      nombre: u.nombre,
      email: u.email,
      telefono: u.telefono ?? '',
      ciudad: u.ciudad ?? '',
    });
  }

  cerrarSesion(): void {
    this.auth.logout();
    this.router.navigate(['/']);
  }
}
