import { Component, inject, OnInit } from '@angular/core';
import { MenuBarComponent } from '../shared/menu-bar/menu-bar.component';
import { VendasService } from '../../../service/vendas.service';
import { ItensService } from '../../../service/itens.service';
import { ClientesService } from '../../../service/clientes.service';
import { LoginService } from '../../../service/login.service';
import { ItensResponseModels } from '../../../models/itensResponse.models';
import { ClienteResponseModel } from '../../../models/clienteResponse.model';
import { VendaRequestModel, ItemVendaRequestModel } from '../../../models/vendaRequest.model';
import { Router } from '@angular/router';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators, FormsModule } from '@angular/forms';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { DropdownModule } from 'primeng/dropdown';
import { InputNumberModule } from 'primeng/inputnumber';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';

@Component({
  selector: 'app-vendas-adicionar',
  imports: [MenuBarComponent, ReactiveFormsModule, FormsModule, CommonModule, ButtonModule, DropdownModule, InputNumberModule, ToastModule],
  templateUrl: './vendas-adicionar.component.html',
  styleUrl: './vendas-adicionar.component.scss',
  providers: [MessageService]
})
export class VendasAdicionarComponent implements OnInit {
  private fb = inject(FormBuilder);
  private vendasService = inject(VendasService);
  private itensService = inject(ItensService);
  private clientesService = inject(ClientesService);
  private loginService = inject(LoginService);
  private router = inject(Router);
  private messageService = inject(MessageService);

  form: FormGroup;
  itens: ItensResponseModels[] = [];
  clientes: ClienteResponseModel[] = [];
  itensSelecionados: ItemVendaRequestModel[] = [];

  itemSelecionado: ItensResponseModels | null = null;
  quantidade = 1;

  formasPagamento = [
    { label: 'Dinheiro', value: 'DINHEIRO' },
    { label: 'PIX', value: 'PIX' },
    { label: 'Cartão Crédito', value: 'CARTAO_CREDITO' },
    { label: 'Cartão Débito', value: 'CARTAO_DEBITO' }
  ];

  constructor() {
    this.form = this.fb.group({
      formaPagamento: ['', Validators.required],
      clienteId: [null],
      valorRecebido: [0, [Validators.required, Validators.min(0)]]
    });
  }

  ngOnInit(): void {
    this.itensService.listarItens().subscribe(i => this.itens = i.filter(x => x.ativo));
    this.clientesService.listarClientes().subscribe(c => this.clientes = c.filter(x => x.ativo));
  }

  adicionarItem() {
    if (!this.itemSelecionado) return;
    const existente = this.itensSelecionados.find(i => i.itemId === this.itemSelecionado!.id);
    if (existente) {
      existente.quantidade += this.quantidade;
    } else {
      this.itensSelecionados.push({ itemId: this.itemSelecionado.id, quantidade: this.quantidade });
    }
    this.itemSelecionado = null;
    this.quantidade = 1;
  }

  removerItem(itemId: number) {
    this.itensSelecionados = this.itensSelecionados.filter(i => i.itemId !== itemId);
  }

  nomeItem(id: number): string {
    return this.itens.find(i => i.id === id)?.nome ?? '';
  }

  precoItem(id: number): number {
    return this.itens.find(i => i.id === id)?.preco ?? 0;
  }

  total(): number {
    return this.itensSelecionados.reduce((acc, i) => acc + this.precoItem(i.itemId) * i.quantidade, 0);
  }

  salvar() {
    if (this.form.invalid || this.itensSelecionados.length === 0) {
      this.messageService.add({ severity: 'warn', summary: 'Atenção', detail: 'Preencha os campos e adicione ao menos um item.' });
      return;
    }
    const usuario = this.loginService.usuarioLogado();
    if (!usuario) {
      this.messageService.add({ severity: 'error', summary: 'Erro', detail: 'Usuário não logado.' });
      return;
    }
    const venda: VendaRequestModel = {
      formaPagamento: this.form.value.formaPagamento,
      usuarioId: usuario.id,
      clienteId: this.form.value.clienteId ?? undefined,
      valorRecebido: this.form.value.valorRecebido,
      itens: this.itensSelecionados
    };
    this.vendasService.criarVenda(venda).subscribe({
      next: () => {
        this.messageService.add({ severity: 'success', summary: 'Sucesso', detail: 'Venda registrada!' });
        setTimeout(() => this.router.navigate(['/sistema/vendas']), 800);
      },
      error: (err) => {
        this.messageService.add({ severity: 'error', summary: 'Erro', detail: err?.error?.mensagem ?? 'Falha ao registrar venda.' });
      }
    });
  }

  cancelar() {
    this.router.navigate(['/sistema/vendas']);
  }
}
