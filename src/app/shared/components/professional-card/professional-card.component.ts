import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ProfesionalResumen } from '../../models/professional.model';
import { AvatarComponent } from '../avatar/avatar.component';

@Component({
  selector: 'app-professional-card',
  standalone: true,
  imports: [RouterLink, AvatarComponent],
  templateUrl: './professional-card.component.html',
})
export class ProfessionalCardComponent {
  professional = input.required<ProfesionalResumen>();

  readonly precioDesde = computed(() => {
    const servicios = this.professional().servicios;
    if (servicios.length === 0) return null;
    return Math.min(...servicios.map((s) => s.precio));
  });
}
