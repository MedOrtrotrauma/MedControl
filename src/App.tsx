import { useState } from 'react';
import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  Settings2,
  Scissors,
  Stethoscope,
  UserRound,
  UsersRound,
  X,
  ShieldCheck,
  Wallet,
} from 'lucide-react';
import { RepasseComponent } from './components/Repasse';
import { RepasseParticularComponent } from './components/RepasseParticular';
import { RepasseParticularPagamentosComponent } from './components/RepasseParticularPagamentos';
import { ImagemComponent } from './components/Imagem';
import { RelatoriosComponent } from './components/Relatorios';
import { CirurgiasExtracaoReport } from './components/Reports/CirurgiasExtracaoReport';
import { DashboardComponent } from './components/Dashboard';
import { MedicosCadastro } from './components/Cadastros/MedicosCadastro';
import { ConveniosCadastro } from './components/Cadastros/ConveniosCadastro';
import { HospitaisCadastro } from './components/Cadastros/HospitaisCadastro';
import { UnidadesCadastro } from './components/Cadastros/UnidadesCadastro';
import { ProcedimentosCadastro } from './components/Cadastros/ProcedimentosCadastro';
import { CirurgiasCadastro } from './components/Cadastros/CirurgiasCadastro';
import { UsuariosCadastro } from './components/Cadastros/UsuariosCadastro';
import { AuthProvider, useAuth } from './components/Auth/AuthContext';
import { LoginForm } from './components/Auth/LoginForm';
import { FinanceiroComponent } from './components/Financeiro';
import type { TipoUsuario } from './components/Auth/AuthContext';

type Page = 'dashboard' | 'repasse_socios' | 'particulares' | 'repasse_particular_pagamento' | 'imagem' | 'relatorios' | 'relatorio_cirurgias' | 'medicos' | 'convenios' | 'hospitais' | 'unidades' | 'procedimentos' | 'cirurgias' | 'usuarios';

interface MenuItem { id: Page; label: string; icon: typeof BarChart3; roles: TipoUsuario[]; }
interface MenuGroup { label: string; icon: typeof BarChart3; items: MenuItem[]; roles: TipoUsuario[]; }

// Itens de primeiro nível (sem grupo)
const topItems: MenuItem[] = [
  { id: 'repasse_socios', label: 'Repasses cirurgias', icon: CircleDollarSign, roles: ['administrativo', 'medico'] },
  { id: 'particulares', label: 'Particulares', icon: CircleDollarSign, roles: ['administrativo', 'recepcao', 'medico'] },
  { id: 'repasse_particular_pagamento', label: 'Repasse Particular', icon: Wallet, roles: ['administrativo', 'medico'] },
  { id: 'imagem', label: 'Imagem', icon: FileText, roles: ['administrativo', 'medico'] },
];

const menuGroups: MenuGroup[] = [
  {
    label: 'Relatórios', icon: FileText, roles: ['administrativo'],
    items: [
      { id: 'relatorios', label: 'Relatório de particulares', icon: FileText, roles: ['administrativo'] },
      { id: 'relatorio_cirurgias', label: 'Relatório de cirurgias', icon: Scissors, roles: ['administrativo'] },
    ],
  },
  {
    label: 'Cadastros', icon: Settings2, roles: ['administrativo'],
    items: [
      { id: 'medicos', label: 'Médicos', icon: UserRound },
      { id: 'convenios', label: 'Convênios', icon: Building2 },
      { id: 'hospitais', label: 'Hospitais e clínicas', icon: Building2 },
      { id: 'unidades', label: 'Unidades', icon: Building2 },
      { id: 'procedimentos', label: 'Procedimentos', icon: Stethoscope },
      { id: 'cirurgias', label: 'Cirurgias', icon: Scissors },
      { id: 'usuarios', label: 'Usuários', icon: ShieldCheck },
    ],
  },
];

const pageTitles: Record<Page, string> = {
  dashboard: 'Dashboard',
  repasse_socios: 'Repasses cirurgias',
  particulares: 'Particulares',
  repasse_particular_pagamento: 'Repasse Particular',
  relatorios: 'Relatório de particulares',
  relatorio_cirurgias: 'Relatório de cirurgias',
  medicos: 'Médicos',
  convenios: 'Convênios',
  hospitais: 'Hospitais e clínicas',
  unidades: 'Unidades',
  procedimentos: 'Procedimentos',
  cirurgias: 'Cirurgias',
  usuarios: 'Cadastro de usuários',
  imagem: 'Imagem',
};

function AppContent() {
  const { user, perfil, loading, signOut } = useAuth();
  const [page, setPage] = useState<Page>('dashboard');
  const [environment, setEnvironment] = useState<'operacional' | 'financeiro'>('operacional');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<string>>(new Set(['Relatórios']));

  if (loading) return <div className="loading-screen"><img src="/logo_vertebrare-removebg copy 3.png" alt="Vertebrare" className="loading-logo" /><span>Carregando seu espaço...</span></div>;
  if (!user) return <LoginForm />;
  if (!perfil) return (
    <div className="loading-screen">
      <img src="/logo_vertebrare-removebg copy 3.png" alt="Vertebrare" className="loading-logo" />
      <span>Configurando seu acesso...</span>
      <button className="button button-light" style={{ marginTop: 12 }} onClick={() => void signOut()}>Voltar ao login</button>
    </div>
  );

  const tipo = perfil.tipo;
  if (environment === 'financeiro' && tipo === 'administrativo') {
    return <FinanceiroComponent onBack={() => setEnvironment('operacional')} />;
  }
  const visibleGroups = menuGroups.filter((g) => g.roles.includes(tipo));
  const showDashboard = tipo !== 'recepcao';
  const defaultPage: Page = showDashboard ? 'dashboard' : 'particulares';

  const toggleGroup = (label: string) => {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label); else next.add(label);
      return next;
    });
  };

  const navigate = (nextPage: Page) => { setPage(nextPage); setSidebarOpen(false); };

  const renderPage = () => {
    switch (page) {
      case 'dashboard': return <DashboardComponent />;
      case 'repasse_socios': return <RepasseComponent tipo="socio" />;
      case 'particulares': return <RepasseParticularComponent />;
      case 'repasse_particular_pagamento': return <RepasseParticularPagamentosComponent />;
      case 'imagem': return <ImagemComponent />;
      case 'relatorios': return <RelatoriosComponent />;
      case 'relatorio_cirurgias': return <CirurgiasExtracaoReport />;
      case 'medicos': return <MedicosCadastro />;
      case 'convenios': return <ConveniosCadastro />;
      case 'hospitais': return <HospitaisCadastro />;
      case 'unidades': return <UnidadesCadastro />;
      case 'procedimentos': return <ProcedimentosCadastro />;
      case 'cirurgias': return <CirurgiasCadastro />;
      case 'usuarios': return <UsuariosCadastro />;
      default: return showDashboard ? <DashboardComponent /> : <RepasseParticularComponent />;
    }
  };

  return (
    <div className="app-shell">
      {sidebarOpen && <button className="sidebar-backdrop" aria-label="Fechar menu" onClick={() => setSidebarOpen(false)} />}
      <aside className={`sidebar ${collapsed ? 'collapsed' : ''} ${sidebarOpen ? 'mobile-open' : ''}`}>
        <div className="brand">
          <img src="/logo_vertebrare-removebg copy 3.png" alt="Vertebrare" className="brand-logo" />
          {!collapsed && <div className="brand-text"><strong>Vertebrare</strong><span>Controle de Repasse</span></div>}
          <button className="mobile-close" onClick={() => setSidebarOpen(false)}><X size={18} /></button>
          <button className="sidebar-toggle" onClick={() => setCollapsed((v) => !v)} title={collapsed ? 'Expandir menu' : 'Recolher menu'} aria-label={collapsed ? 'Expandir menu' : 'Recolher menu'}>
            {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
          </button>
        </div>
        <div className="sidebar-caption">{!collapsed && 'MENU PRINCIPAL'}</div>
        <nav>
          {/* Dashboard as home page button — not inside a menu group, hidden from recepção */}
          {showDashboard && (
            <button
              className={`menu-item ${page === 'dashboard' ? 'active' : ''}`}
              onClick={() => navigate('dashboard')}
              title={collapsed ? 'Dashboard' : undefined}
            >
              <LayoutDashboard size={16} />{!collapsed && <span>Dashboard</span>}
            </button>
          )}
          {topItems.filter((item) => item.roles.includes(tipo)).map((item) => (
            <button
              key={item.id}
              className={`menu-item ${page === item.id ? 'active' : ''}`}
              onClick={() => navigate(item.id)}
              title={collapsed ? item.label : undefined}
            >
              <item.icon size={16} />{!collapsed && <span>{item.label}</span>}
            </button>
          ))}
          {visibleGroups.map((group) => {
            const isOpen = openGroups.has(group.label) || collapsed;
            const hasActive = group.items.some((i) => i.id === page);
            return (
              <div className="menu-group" key={group.label}>
                {!collapsed && (
                  <button className={`menu-group-header ${hasActive ? 'active-group' : ''}`} onClick={() => toggleGroup(group.label)}>
                    <group.icon size={18} />
                    <span>{group.label}</span>
                    <ChevronDown size={15} className={isOpen ? 'chevron-open' : ''} />
                  </button>
                )}
                {(isOpen || collapsed) && group.items.map((item) => (
                  <button key={item.id} className={`menu-item ${page === item.id ? 'active' : ''} ${collapsed ? 'indented' : ''}`} onClick={() => navigate(item.id)} title={collapsed ? item.label : undefined}>
                    <item.icon size={16} />{!collapsed && <span>{item.label}</span>}
                  </button>
                ))}
              </div>
            );
          })}
        </nav>
        <div className="sidebar-bottom">
          {tipo === 'administrativo' && (
            <button
              className={`menu-item menu-item-financeiro ${environment === 'financeiro' ? 'active' : ''} ${collapsed ? 'indented' : ''}`}
              onClick={() => { setEnvironment('financeiro'); setSidebarOpen(false); }}
              title={collapsed ? 'Financeiro' : undefined}
            >
              <Wallet size={18} />{!collapsed && <span>Financeiro</span>}
            </button>
          )}
          {!collapsed && <div className="account-card"><div className="avatar"><UsersRound size={16} /></div><div><strong>{perfil.nome}</strong><span>{perfil.email}</span></div></div>}
          <button className="menu-item" onClick={() => void signOut()}><LogOut size={18} />{!collapsed && <span>Sair</span>}</button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <button className="mobile-menu" onClick={() => setSidebarOpen(true)}><Menu size={21} /></button>
          <div><span className="breadcrumb">Vertebrare / {pageTitles[page]}</span><h2>{pageTitles[page]}</h2></div>
          <div className="topbar-actions"><span className="secure-badge"><Settings2 size={15} /> {tipo === 'administrativo' ? 'Administrador' : tipo === 'recepcao' ? 'Recepção' : 'Médico'}</span><div className="top-avatar"><UserRound size={16} /></div></div>
          <div className="topbar-avatar-mobile"><UserRound size={16} /></div>
        </header>
        <div className="content-area">{renderPage()}</div>
      </main>
    </div>
  );
}

export default function App() {
  return <AuthProvider><AppContent /></AuthProvider>;
}
