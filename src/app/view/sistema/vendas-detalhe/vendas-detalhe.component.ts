import { Component, inject, OnInit } from '@angular/core';
import { MenuBarComponent } from '../shared/menu-bar/menu-bar.component';
import { VendasService } from '../../../service/vendas.service';
import { ActivatedRoute, Router } from '@angular/router';
import { AsyncPipe, DatePipe, CurrencyPipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';

@Component({
  selector: 'app-vendas-detalhe',
  imports: [MenuBarComponent, ButtonModule, AsyncPipe, DatePipe, CurrencyPipe],
  templateUrl: './vendas-detalhe.component.html',
  styleUrl: './vendas-detalhe.component.scss'
})
export class VendasDetalheComponent implements OnInit {
  private service = inject(VendasService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  venda: any = null;
  id = 0;

  ngOnInit(): void {
    this.id = Number(this.route.snapshot.paramMap.get('id'));
    this.service.buscarPorId(this.id).subscribe(v => this.venda = v);
  }

  voltar() { this.router.navigate(['/sistema/vendas']); }
}
