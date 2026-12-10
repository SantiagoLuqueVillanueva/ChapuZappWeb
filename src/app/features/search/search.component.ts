import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { ProfessionalService } from '../../core/services/professional.service';
import { OrdenProfesionales, ProfesionalesPaginados } from '../../shared/models/professional.model';
import { Sector } from '../../shared/models/sector.model';
import { ProfessionalCardComponent } from '../../shared/components/professional-card/professional-card.component';

@Component({
  selector: 'app-search',
  standalone: true,
  imports: [FormsModule, ProfessionalCardComponent],
  templateUrl: './search.component.html',
})
export class SearchComponent implements OnInit {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly professionalService = inject(ProfessionalService);

  readonly q = signal('');
  readonly selectedSector = signal('todos');
  readonly precioMax = signal(0);
  readonly valoracionMin = signal(0);
  readonly orden = signal<OrdenProfesionales>('valoracion');
  readonly page = signal(1);
  readonly limit = 6;

  readonly isLoading = signal(false);
  readonly hasError = signal(false);
  readonly sectors = signal<Sector[]>([]);

  readonly result = signal<ProfesionalesPaginados>({
    data: [],
    pagination: {
      page: 1,
      limit: 6,
      total: 0,
      totalPages: 1,
    },
  });

  readonly popularTags = [
    'Cambiar grifo',
    'Desatasco',
    'Montar muebles',
    'Cambiar enchufe',
    'Pintar piso',
    'Arreglar persiana',
    'Cerrajero',
  ];

  ngOnInit(): void {
    this.professionalService.listarSectores().subscribe({
      next: (lista) => this.sectors.set(lista),
    });

    this.route.queryParams.subscribe((params) => {
      this.q.set(params['q'] ?? '');
      this.selectedSector.set(params['sector'] || 'todos');

      const p = Number(params['precioMax']);
      this.precioMax.set(isNaN(p) || p <= 0 ? 0 : p);

      const v = Number(params['valoracionMin']);
      this.valoracionMin.set(isNaN(v) || v <= 0 ? 0 : v);

      if (params['orden'] && ['valoracion', 'nombre', 'recientes'].includes(params['orden'])) {
        this.orden.set(params['orden'] as OrdenProfesionales);
      } else {
        this.orden.set('valoracion');
      }

      const pageNum = parseInt(params['page'], 10);
      this.page.set(isNaN(pageNum) || pageNum < 1 ? 1 : pageNum);

      this.fetchResults();
    });
  }

  private fetchResults(): void {
    this.isLoading.set(true);
    this.hasError.set(false);
    this.professionalService
      .buscar({
        q: this.q(),
        sector: this.selectedSector() !== 'todos' ? this.selectedSector() : undefined,
        precioMax: this.precioMax() > 0 ? this.precioMax() : undefined,
        valoracionMin: this.valoracionMin() > 0 ? this.valoracionMin() : undefined,
        orden: this.orden(),
        page: this.page(),
        limit: this.limit,
      })
      .subscribe({
        next: (data) => {
          this.result.set(data);
          this.isLoading.set(false);
        },
        error: () => {
          this.hasError.set(true);
          this.isLoading.set(false);
        },
      });
  }

  onSearchInput(value: string): void {
    this.q.set(value);
    this.page.set(1);
    this.syncUrlParams();
  }

  onSearchSubmit(): void {
    this.page.set(1);
    this.syncUrlParams();
  }

  clearSearch(): void {
    this.q.set('');
    this.page.set(1);
    this.syncUrlParams();
  }

  setSector(sector: string): void {
    this.selectedSector.set(sector);
    this.page.set(1);
    this.syncUrlParams();
  }

  setMaxPrice(price: number): void {
    this.precioMax.set(price);
    this.page.set(1);
    this.syncUrlParams();
  }

  setMinRating(rating: number): void {
    this.valoracionMin.set(rating);
    this.page.set(1);
    this.syncUrlParams();
  }

  setSortBy(orden: OrdenProfesionales): void {
    this.orden.set(orden);
    this.page.set(1);
    this.syncUrlParams();
  }

  goToPage(page: number): void {
    if (page >= 1 && page <= this.result().pagination.totalPages) {
      this.page.set(page);
      this.syncUrlParams();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  applyPopularTag(tag: string): void {
    this.q.set(tag);
    this.page.set(1);
    this.syncUrlParams();
  }

  resetFilters(): void {
    this.q.set('');
    this.selectedSector.set('todos');
    this.precioMax.set(0);
    this.valoracionMin.set(0);
    this.orden.set('valoracion');
    this.page.set(1);
    this.hasError.set(false);
    this.syncUrlParams();
  }

  retry(): void {
    this.fetchResults();
  }

  private syncUrlParams(): void {
    const queryParams: Record<string, string | number | null> = {
      q: this.q().trim() || null,
      sector: this.selectedSector() !== 'todos' ? this.selectedSector() : null,
      precioMax: this.precioMax() > 0 ? this.precioMax() : null,
      valoracionMin: this.valoracionMin() > 0 ? this.valoracionMin() : null,
      orden: this.orden() !== 'valoracion' ? this.orden() : null,
      page: this.page() > 1 ? this.page() : null,
    };

    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams,
      queryParamsHandling: '',
    });
  }
}
