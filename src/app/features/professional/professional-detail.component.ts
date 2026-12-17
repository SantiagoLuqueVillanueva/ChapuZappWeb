import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProfessionalService } from '../../core/services/professional.service';
import { AvatarComponent } from '../../shared/components/avatar/avatar.component';
import { ProfesionalDetalle } from '../../shared/models/professional.model';
import { Resena } from '../../shared/models/resena.model';
import { Servicio } from '../../shared/models/servicio.model';

const DIAS_SEMANA = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

@Component({
  selector: 'app-professional-detail',
  standalone: true,
  imports: [DatePipe, RouterLink, AvatarComponent],
  templateUrl: './professional-detail.component.html',
})
export class ProfessionalDetailComponent implements OnInit {
  id = input<string>('');

  private readonly professionalService = inject(ProfessionalService);

  readonly activeTab = signal<'servicios' | 'resenas' | 'horario' | 'sobre-mi'>('servicios');
  readonly selectedService = signal<Servicio | null>(null);
  readonly isLoading = signal(true);
  readonly hasError = signal(false);
  readonly selectedDay = signal(15);
  readonly selectedTime = signal('17:00');

  readonly professional = signal<ProfesionalDetalle | null>(null);
  readonly resenas = signal<Resena[]>([]);
  readonly totalResenas = signal(0);

  ngOnInit(): void {
    this.cargarProfesional();
  }

  cargarProfesional(): void {
    const idProfesional = Number(this.id());
    if (isNaN(idProfesional) || idProfesional < 1) {
      this.professional.set(null);
      this.isLoading.set(false);
      return;
    }

    this.isLoading.set(true);
    this.hasError.set(false);
    this.professionalService.obtenerPorId(idProfesional).subscribe({
      next: (data) => {
        this.professional.set(data);
        if (data.servicios.length > 0 && !this.selectedService()) {
          this.selectedService.set(data.servicios[0]);
        }
        this.isLoading.set(false);
        this.cargarResenas(idProfesional);
      },
      error: (err: Error) => {
        if (err.message === 'Profesional no encontrado') {
          this.professional.set(null);
        } else {
          this.hasError.set(true);
        }
        this.isLoading.set(false);
      },
    });
  }

  private cargarResenas(idProfesional: number): void {
    this.professionalService.listarResenas(idProfesional).subscribe({
      next: (resp) => {
        this.resenas.set(resp.data);
        this.totalResenas.set(resp.pagination.total);
      },
    });
  }

  selectService(service: Servicio): void {
    this.selectedService.set(service);
  }

  nombreDia(diaSemana: number): string {
    return DIAS_SEMANA[diaSemana] ?? `Día ${diaSemana}`;
  }
}
