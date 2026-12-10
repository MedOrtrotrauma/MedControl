import { useState, useEffect, useMemo } from 'react';
import {
  Wallet, Filter, Search, X, CheckCircle, FileDown, FileText, CircleDollarSign,
  AlertCircle, TrendingUp, CalendarDays, Receipt,
} from 'lucide-react';
import { dbHelpers } from '../lib/supabase';
import { useAuth } from './Auth/AuthContext';
import type { Medico, Unidade, Procedimento } from '../types';

const money = (v: number) => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(Number(v) || 0);
const formatDate = (d: string) => (d ? d.split('T')[0].split('-').reverse().join('/') : '-');

const generateMonthOptions = () => {
  const months: { value: string; label: string }[] = [];
  const today = new Date();
  for (let i = -6; i <= 3; i++) {
    const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
    const value = d.toISOString().slice(0, 7);
    const label = d.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    months.push({ value, label: label.charAt(0).toUpperCase() + label.slice(1) });
  }
  return months;
};

const monthLabel = (m: string) => {
  const [y, mo] = m.split('-');
  const names = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return `${names[Number(mo) - 1] || mo}/${(y || '').slice(2)}`;
};

interface FiltrosRepasse {
  medico: string;
  dataInicio: string;
  dataFim: string;
  procedimento: string;
  unidade: string;
  status: 'todos' | 'pendente' | 'pago';
}

const initialFilters: FiltrosRepasse = {
  medico: '',
  dataInicio: '',
  dataFim: '',
  procedimento: 'todos',
  unidade: 'todas',
  status: 'pendente',
};

export function RepasseParticularPagamentosComponent() {
  const { perfil } = useAuth();
  const isAdmin = perfil?.tipo === 'administrativo';

  const [month, setMonth] = useState(() => new Date().toISOString().slice(0, 7));
  const [showModal, setShowModal] = useState(false);
  const [items, setItems] = useState<any[]>([]);
  const [medicos, setMedicos] = useState<Medico[]>([]);
  const [unidades, setUnidades] = useState<Unidade[]>([]);
  const [procedimentos, setProcedimentos] = useState<Procedimento[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [filtros, setFiltros] = useState<FiltrosRepasse>(initialFilters);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [paying, setPaying] = useState(false);
  const [paySuccess, setPaySuccess] = useState(false);

  const loadPagos = async () => {
    setLoading(true);
    setError('');
    const res = await dbHelpers.getRepassesParticularesPagosNoMes(month);
    if (res.error) setError('Não foi possível carregar os repasses pagos.');
    else setItems((res.data as any[]) || []);
    setLoading(false);
  };

  useEffect(() => { void loadPagos(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [month]);

  const loadModal = async () => {
    const [repRes, medRes, uniRes, procRes] = await Promise.all([
      dbHelpers.getRepassesParticularesPagamento({
        medico: filtros.medico,
        dataInicio: filtros.dataInicio,
        dataFim: filtros.dataFim,
        procedimento: filtros.procedimento === 'todos' ? '' : filtros.procedimento,
        unidade: filtros.unidade === 'todas' ? '' : filtros.unidade,
        status: filtros.status,
      }),
      dbHelpers.getMedicos(),
      dbHelpers.getUnidades(),
      dbHelpers.getProcedimentos(),
    ]);
    if (repRes.error) setError('Não foi possível carregar os lançamentos.');
    else setItems((repRes.data as any[]) || []);
    setMedicos((medRes.data as Medico[]) || []);
    setUnidades((uniRes.data as Unidade[]) || []);
    setProcedimentos((procRes.data as Procedimento[]) || []);
    setSelected(new Set());
  };

  const openModal = () => {
    setFiltros(initialFilters);
    setError('');
    setShowModal(true);
    void loadModal();
  };

  const totals = useMemo(() => {
    const bruto = items.reduce((s, i) => s + Number(i.valor_bruto || 0), 0);
    const medicacao = items.reduce((s, i) => s + Number(i.medication_cost || 0), 0);
    const insumos = items.reduce((s, i) => s + Number(i.supplies_cost || 0), 0);
    const outros = items.reduce((s, i) => s + Number(i.other_costs || 0), 0);
    const imposto = items.reduce((s, i) => s + Number(i.invoice_tax_amount || 0), 0);
    const taxa = items.reduce((s, i) => s + Number(i.payment_tax_amount || 0), 0);
    const clinica = items.reduce((s, i) => s + Number(i.valor_clinica || 0), 0);
    const deducoes = items.reduce((s, i) => s + Number(i.total_deductions || 0), 0);
    const liquido = items.reduce((s, i) => s + Number(i.valor_liquido || 0), 0);
    return { bruto, medicacao, insumos, outros, imposto, taxa, clinica, deducoes, liquido };
  }, [items]);

  const selectedPendentes = items.filter((i) => selected.has(i.id) && i.status_pagamento !== 'pago');
  const selectedPagos = items.filter((i) => selected.has(i.id) && i.status_pagamento === 'pago');

  const toggle = (id: number) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const pagarSelecionados = async () => {
    if (selectedPendentes.length === 0) return;
    if (!window.confirm(`Confirmar pagamento de ${selectedPendentes.length} repasse(s)?`)) return;
    setPaying(true);
    const hoje = new Date().toISOString().slice(0, 10);
    let falhas = 0;
    for (const item of selectedPendentes) {
      const res = await dbHelpers.updateRepasseParticular(item.id, {
        status_pagamento: 'pago',
        data_pagamento: hoje,
      });
      if (res.error) falhas++;
    }
    setPaying(false);
    if (falhas > 0) setError(`Não foi possível confirmar ${falhas} repasse(s). Tente novamente.`);
    else setPaySuccess(true);
    await loadModal();
  };

  const emitirComprovante = () => {
    const alvo = selectedPagos.length > 0 ? selectedPagos : items.filter((i) => i.status_pagamento === 'pago');
    if (alvo.length === 0) {
      alert('Marque repasses já pagos para emitir o comprovante.');
      return;
    }
    const medicoNome = filtros.medico ? (medicos.find((m) => String(m.id) === filtros.medico)?.nome || 'Todos') : 'Todos';
    const bruto = alvo.reduce((s, i) => s + Number(i.valor_bruto || 0), 0);
    const deducoes = alvo.reduce((s, i) => s + Number(i.total_deductions || 0), 0);
    const liquido = alvo.reduce((s, i) => s + Number(i.valor_liquido || 0), 0);

    const rows = alvo.map((i) => `<tr>
      <td>${formatDate(i.data_procedimento)}</td>
      <td>${i.nome_paciente}</td>
      <td>${i.procedimento_descricao || i.procedimento?.nome || '-'}</td>
      <td>${i.unidade?.nome || '-'}</td>
      <td style="text-align:right">${money(Number(i.valor_bruto))}</td>
      <td style="text-align:right">${money(Number(i.total_deductions))}</td>
      <td style="text-align:right;font-weight:600">${money(Number(i.valor_liquido))}</td>
    </tr>`).join('');

    const win = window.open('', '_blank');
    if (!win) return;
    win.document.write(`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><title>Comprovante de Repasse — Vertebrare</title>
    <style>
      body { font-family: Inter, Arial, sans-serif; color: #2a1a3e; padding: 40px; }
      .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #6b4f8c; padding-bottom: 16px; margin-bottom: 24px; }
      .header h1 { font-size: 22px; margin: 0; color: #4a2d6e; }
      .header span { display: block; font-size: 12px; color: #8a7a9e; }
      .badge { background: #e8f5e9; color: #2e7d4f; border: 1px solid #a5d6a7; border-radius: 20px; padding: 6px 14px; font-size: 12px; font-weight: 600; }
      .meta { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-bottom: 24px; }
      .meta div { background: #f7f3fb; border: 1px solid #e5dcf0; border-radius: 8px; padding: 10px 14px; font-size: 13px; }
      .meta span { display: block; font-size: 10px; color: #8a7a9e; text-transform: uppercase; letter-spacing: .05em; }
      .meta strong { color: #4a2d6e; }
      table { width: 100%; border-collapse: collapse; font-size: 11px; }
      th { background: #4a2d6e; color: #fff; padding: 8px 10px; text-align: left; text-transform: uppercase; letter-spacing: .04em; font-size: 9px; }
      td { padding: 8px 10px; border-bottom: 1px solid #ece4f2; color: #3d2a52; }
      tr:nth-child(even) td { background: #faf7fd; }
      .totais { margin-top: 20px; display: flex; justify-content: flex-end; }
      .totais table { width: 320px; font-size: 13px; }
      .totais td { border: none; padding: 5px 10px; }
      .totais .final td { border-top: 2px solid #4a2d6e; font-weight: 700; font-size: 15px; color: #2e7d4f; }
      .assinatura { margin-top: 60px; display: flex; justify-content: space-around; font-size: 12px; color: #6b6378; }
      .assinatura div { border-top: 1px solid #6b6378; padding-top: 6px; width: 220px; text-align: center; }
      .footer { margin-top: 32px; font-size: 10px; color: #8a7a9e; text-align: right; }
    </style></head><body>
    <div class="header">
      <div><h1>Vertebrare</h1><span>Comprovante de pagamento de repasse particular</span></div>
      <div class="badge">PAGO</div>
    </div>
    <div class="meta">
      <div><span>Médico</span><strong>${medicoNome}</strong></div>
      <div><span>Período</span><strong>${filtros.dataInicio ? formatDate(filtros.dataInicio) : 'Início'} a ${filtros.dataFim ? formatDate(filtros.dataFim) : 'Fim'}</strong></div>
      <div><span>Data de pagamento</span><strong>${new Date().toLocaleDateString('pt-BR')}</strong></div>
    </div>
    <table><thead><tr>
      <th>Data</th><th>Paciente</th><th>Procedimento</th><th>Unidade</th><th>Bruto</th><th>Deduções</th><th>Repasse pago</th>
    </tr></thead><tbody>${rows}</tbody></table>
    <div class="totais"><table>
      <tr><td>Valor bruto</td><td style="text-align:right">${money(bruto)}</td></tr>
      <tr><td>Total de deduções</td><td style="text-align:right">-${money(deducoes)}</td></tr>
      <tr class="final"><td>Total pago ao médico</td><td style="text-align:right">${money(liquido)}</td></tr>
    </table></div>
    <div class="assinatura"><div>Clínica Vertebrare</div><div>Médico</div></div>
    <div class="footer">Comprovante gerado por Vertebrare · ${new Date().toLocaleString('pt-BR')}</div>
    <script>window.onload = () => window.print();</script>
    </body></html>`);
    win.document.close();
  };

  const setFiltro = (field: keyof FiltrosRepasse, value: string) => setFiltros((p) => ({ ...p, [field]: value }));

  return (
    <div className="space-y-6">
      <style>{`
        .rpp-section { background: #fff; border-radius: 14px; border: 1px solid #ede8f3; box-shadow: 0 1px 4px rgba(74,45,110,.06); }
        .rpp-check { width: 18px; height: 18px; accent-color: #4a2d6e; cursor: pointer; }
      `}</style>

      <section className="hero-panel">
        <div>
          <div className="eyebrow"><Wallet size={15} /> Financeiro</div>
          <h1>Repasse Particular</h1>
          <p>Repasses pagos no mês. Use "Realizar repasse" para filtrar, marcar e pagar novos repasses.</p>
        </div>
        <div className="hero-actions">
          <label className="month-picker">
            <CalendarDays size={16} />
            <select value={month} onChange={(e) => setMonth(e.target.value)}>
              {generateMonthOptions().map((m) => <option key={m.value} value={m.value}>{m.label}</option>)}
            </select>
          </label>
          <button className="button button-light" onClick={openModal}>
            <Wallet size={18} /> Realizar repasse
          </button>
        </div>
      </section>

      <section className="summary-grid">
        <div className="summary-card summary-green">
          <span>Total pago em {monthLabel(month)}</span><strong>{money(totals.liquido)}</strong>
          <small>{items.length} repasses pagos</small><CheckCircle />
        </div>
        <div className="summary-card summary-amber">
          <span>Valor bruto pago</span><strong>{money(totals.bruto)}</strong>
          <small>Soma dos valores brutos</small><CircleDollarSign />
        </div>
        <div className="summary-card summary-blue">
          <span>Total descontado</span><strong>{money(totals.deducoes)}</strong>
          <small>Custos, impostos, taxas e clínica</small><AlertCircle />
        </div>
      </section>

      {error && <div className="alert-error">{error}</div>}

      {/* Lista de repasses pagos no mês */}
      <div className="rpp-section">
        <div className="overflow-x-auto">
          <table className="w-full" style={{ fontSize: 13 }}>
            <thead style={{ background: '#f8f6fc', borderBottom: '1px solid #ede8f3' }}>
              <tr>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Pago em</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Médico</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Paciente</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Procedimento</th>
                <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Unidade</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#6b6378' }}>Bruto</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#6b6378' }}>Descontos</th>
                <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#6b6378' }}>Repasse</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={8} style={{ padding: 32, textAlign: 'center', color: '#9a93a6' }}>Carregando...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={8} style={{ padding: 32, textAlign: 'center', color: '#9a93a6' }}>
                  <Receipt size={32} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                  <div>Nenhum repasse pago em {monthLabel(month)}.</div>
                </td></tr>
              ) : items.map((item) => (
                <tr key={item.id} style={{ borderBottom: '1px solid #f0edf4', transition: 'background .12s' }}
                  onMouseEnter={(e) => (e.currentTarget.style.background = '#faf9fc')}
                  onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                  <td style={{ padding: '10px 16px', fontWeight: 500 }}>{formatDate(item.data_pagamento)}</td>
                  <td style={{ padding: '10px 16px', fontWeight: 500 }}>{item.medico?.nome || '-'}</td>
                  <td style={{ padding: '10px 16px' }}>{item.nome_paciente}</td>
                  <td style={{ padding: '10px 16px' }}>{item.procedimento_descricao || '-'}</td>
                  <td style={{ padding: '10px 16px' }}>{item.unidade?.nome || '-'}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600 }}>{money(Number(item.valor_bruto))}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'right', color: '#b04545' }}>-{money(Number(item.total_deductions))}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600, color: '#2e7d4f' }}>{money(Number(item.valor_liquido))}</td>
                </tr>
              ))}
            </tbody>
            {items.length > 0 && (
              <tfoot style={{ background: '#f8f6fc', borderTop: '2px solid #ede8f3' }}>
                <tr>
                  <td colSpan={5} style={{ padding: '10px 16px', fontWeight: 600, textAlign: 'right' }}>Total pago no mês:</td>
                  <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 700 }}>{money(totals.bruto)}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 700, color: '#b04545' }}>-{money(totals.deducoes)}</td>
                  <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 700, color: '#2e7d4f' }}>{money(totals.liquido)}</td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>

      {/* Modal de realização do repasse */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" style={{ maxWidth: 1100, maxHeight: '92vh', overflowY: 'auto' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <span className="eyebrow">Repasse particular</span>
                <h2>Realizar repasse</h2>
              </div>
              <button className="icon-button" onClick={() => setShowModal(false)}><X size={18} /></button>
            </div>

            {/* Filtros */}
            <div className="filter-panel" style={{ margin: '0 0 16px' }}>
              <div className="filter-heading">
                <Filter size={17} /><strong>Filtros</strong>
                <button className="button button-muted" style={{ marginLeft: 'auto', minHeight: 30, padding: '0 12px' }} onClick={() => setFiltros(initialFilters)}>Limpar</button>
              </div>
              <div className="filter-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
                <select value={filtros.medico} onChange={(e) => setFiltro('medico', e.target.value)}>
                  <option value="">Todos os médicos</option>
                  {medicos.map((m) => <option key={m.id} value={m.id}>{m.nome}</option>)}
                </select>
                <label className="search-field"><Search size={16} />
                  <input type="date" value={filtros.dataInicio} onChange={(e) => setFiltro('dataInicio', e.target.value)} />
                </label>
                <label className="search-field"><Search size={16} />
                  <input type="date" value={filtros.dataFim} onChange={(e) => setFiltro('dataFim', e.target.value)} />
                </label>
                <select value={filtros.procedimento} onChange={(e) => setFiltro('procedimento', e.target.value)}>
                  <option value="todos">Todos os procedimentos</option>
                  {procedimentos.map((p) => <option key={p.id} value={p.nome}>{p.nome}</option>)}
                </select>
                <select value={filtros.unidade} onChange={(e) => setFiltro('unidade', e.target.value)}>
                  <option value="todas">Todas as unidades</option>
                  {unidades.map((u) => <option key={u.id} value={u.id}>{u.nome}</option>)}
                </select>
                <select value={filtros.status} onChange={(e) => setFiltro('status', e.target.value)}>
                  <option value="pendente">Apenas pendentes</option>
                  <option value="pago">Apenas pagos</option>
                  <option value="todos">Pagos e pendentes</option>
                </select>
              </div>
            </div>

            {error && <div className="alert-error">{error}</div>}

            {/* Totais dos lançamentos filtrados */}
            <div className="summary-grid" style={{ marginBottom: 16 }}>
              <div className="summary-card summary-amber">
                <span>Valor bruto</span><strong>{money(totals.bruto)}</strong>
                <small>{items.length} lançamentos</small><CircleDollarSign />
              </div>
              <div className="summary-card summary-blue">
                <span>Total descontado</span><strong>{money(totals.deducoes)}</strong>
                <small>Medicação {money(totals.medicacao)} · Insumos {money(totals.insumos)} · Outros {money(totals.outros)}</small><AlertCircle />
              </div>
              <div className="summary-card summary-blue">
                <span>Impostos e taxas</span><strong>{money(totals.imposto + totals.taxa)}</strong>
                <small>Imposto {money(totals.imposto)} · Operadora {money(totals.taxa)}</small><AlertCircle />
              </div>
              <div className="summary-card summary-green">
                <span>Repasse (líquido)</span><strong>{money(totals.liquido)}</strong>
                <small>Valor da clínica retido: {money(totals.clinica)}</small><TrendingUp />
              </div>
            </div>

            {/* Tabela de lançamentos */}
            <div className="rpp-section">
              <div className="overflow-x-auto">
                <table className="w-full" style={{ fontSize: 13 }}>
                  <thead style={{ background: '#f8f6fc', borderBottom: '1px solid #ede8f3' }}>
                    <tr>
                      <th style={{ padding: '12px 16px', width: 40 }}></th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Data</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Médico</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Paciente</th>
                      <th style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 600, color: '#6b6378' }}>Procedimento</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#6b6378' }}>Bruto</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#6b6378' }}>Descontos</th>
                      <th style={{ padding: '12px 16px', textAlign: 'right', fontWeight: 600, color: '#6b6378' }}>Repasse</th>
                      <th style={{ padding: '12px 16px', textAlign: 'center', fontWeight: 600, color: '#6b6378' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {items.length === 0 ? (
                      <tr><td colSpan={9} style={{ padding: 32, textAlign: 'center', color: '#9a93a6' }}>
                        <FileText size={32} style={{ margin: '0 auto 8px', opacity: 0.4 }} />
                        <div>Nenhum lançamento encontrado com esses filtros.</div>
                      </td></tr>
                    ) : items.map((item) => {
                      const pago = item.status_pagamento === 'pago';
                      return (
                        <tr key={item.id} style={{ borderBottom: '1px solid #f0edf4', background: pago ? '#f6faf6' : undefined }}>
                          <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                            <input type="checkbox" className="rpp-check" checked={selected.has(item.id)} onChange={() => toggle(item.id)} disabled={!isAdmin} />
                          </td>
                          <td style={{ padding: '10px 16px' }}>{formatDate(item.data_procedimento)}</td>
                          <td style={{ padding: '10px 16px', fontWeight: 500 }}>{item.medico?.nome || '-'}</td>
                          <td style={{ padding: '10px 16px' }}>{item.nome_paciente}</td>
                          <td style={{ padding: '10px 16px' }}>{item.procedimento_descricao || '-'}</td>
                          <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600 }}>{money(Number(item.valor_bruto))}</td>
                          <td style={{ padding: '10px 16px', textAlign: 'right', color: '#b04545' }} title={`Medicação ${money(Number(item.medication_cost))} · Insumos ${money(Number(item.supplies_cost))} · Outros ${money(Number(item.other_costs))} · Imposto ${money(Number(item.invoice_tax_amount))} · Taxa ${money(Number(item.payment_tax_amount))} · Clínica ${money(Number(item.valor_clinica))}`}>
                            -{money(Number(item.total_deductions))}
                          </td>
                          <td style={{ padding: '10px 16px', textAlign: 'right', fontWeight: 600, color: '#2e7d4f' }}>{money(Number(item.valor_liquido))}</td>
                          <td style={{ padding: '10px 16px', textAlign: 'center' }}>
                            <span className={`status-pill status-${item.status_pagamento || 'pendente'}`}>
                              {pago ? `Pago${item.data_pagamento ? ' · ' + formatDate(item.data_pagamento) : ''}` : 'Pendente'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Ações */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 12, marginTop: 16, flexWrap: 'wrap' }}>
              <button className="button button-muted" onClick={() => setShowModal(false)}>Fechar</button>
              {isAdmin && (
                <button className="button button-primary" disabled={paying || selectedPendentes.length === 0} onClick={pagarSelecionados}>
                  <CheckCircle size={18} /> {paying ? 'Confirmando...' : `Pagar selecionados (${selectedPendentes.length})`}
                </button>
              )}
              <button className="button button-light" onClick={emitirComprovante} disabled={items.every((i) => i.status_pagamento !== 'pago')}>
                <FileDown size={18} /> Emitir relatório de repasse
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmação de pagamento */}
      {paySuccess && (
        <div className="modal-overlay" onClick={() => setPaySuccess(false)}>
          <div className="modal-content" style={{ maxWidth: 400 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', padding: '8px 0' }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#e8f5e9', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                <CheckCircle size={28} style={{ color: '#2e7d4f' }} />
              </div>
              <h3 style={{ fontSize: 20, fontWeight: 700, color: '#2b2236', marginBottom: 4 }}>Pagamento confirmado!</h3>
              <p style={{ fontSize: 14, color: '#6b6378', marginBottom: 16 }}>Os repasses marcados foram registrados como pagos e agora aparecem na lista do mês.</p>
              <button className="button button-primary" style={{ width: '100%' }} onClick={() => setPaySuccess(false)}>Continuar</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
