import { Component, inject, OnInit } from '@angular/core';
import { MenuBarComponent } from '../shared/menu-bar/menu-bar.component';
import { VendasService } from '../../../service/vendas.service';
import { AsyncPipe, DatePipe, CurrencyPipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { Router } from '@angular/router';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-vendas',
  imports: [MenuBarComponent, ButtonModule, AsyncPipe, DatePipe, CurrencyPipe, ToastModule],
  templateUrl: './vendas.component.html',
  styleUrl: './vendas.component.scss',
  providers: [MessageService]
})
export class VendasComponent implements OnInit {
  private service = inject(VendasService);
  private router = inject(Router);
  private messageService = inject(MessageService);

  listaVendas$ = this.service.listarVendas();

  ngOnInit(): void {}

  adicionarVenda() {
    this.router.navigate(['/sistema/vendas/adicionar']);
  }

  verDetalhe(id: number) {
    this.router.navigate(['/sistema/vendas', id]);
  }
}
