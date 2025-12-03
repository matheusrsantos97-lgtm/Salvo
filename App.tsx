import React, { useState, useEffect } from 'react';
import { 
  Moon, 
  Sun, 
  BookOpen, 
  ChevronRight,
  Clock,
  LogOut,
  User as UserIcon,
  Stethoscope,
  Calendar,
  ScrollText,
  Calculator,
  Bed
} from 'lucide-react';
import { NightlyReport } from './components/NightlyReport';
import { HoursLog } from './components/HoursLog';
import { Schedule } from './components/Schedule'; 
import { Hospitalization } from './components/Hospitalization'; 
import { Consultation } from './components/Consultation'; // Import Consultation
import { AuthScreen } from './components/AuthScreen';
import { UserProfile } from './components/UserProfile';
import { authService } from './services/authService';
import { User } from './types';
import { Logo } from './components/Logo';

// Added 'consultation' to AppView type
type AppView = 'dashboard' | 'nightly-report' | 'hours-log' | 'profile' | 'schedule' | 'hospitalization' | 'consultation';

const DEFAULT_USER: User = {
  id: 'default_vet',
  name: 'Veterinário Plantonista',
  email: 'vet@sistema.com',
  password: '',
  crmv: '',
  phone: ''
};

const App: React.FC = () => {
  // Initialize with DEFAULT_USER to bypass login screen
  const [currentUser, setCurrentUser] = useState<User | null>(DEFAULT_USER);
  const [currentView, setCurrentView] = useState<AppView>('dashboard');

  useEffect(() => {
    // Try to load saved user profile if exists, otherwise keep default
    const user = authService.getCurrentUser();
    if (user) setCurrentUser(user);
  }, []);

  const handleUpdateUser = (updatedUser: User) => {
    setCurrentUser(updatedUser);
  };

  // Login screen is bypassed, so we render the main app directly
  if (!currentUser) {
     // Fallback just in case, though state init prevents this
     setCurrentUser(DEFAULT_USER); 
     return null; 
  }

  return (
    <div className="min-h-screen bg-vet-bg text-vet-text flex flex-col md:flex-row">
      
      {/* Sidebar (Desktop) / Header (Mobile) */}
      <aside className="bg-vet-card border-b md:border-b-0 md:border-r border-vet-border sticky top-0 z-30 md:h-screen md:w-64 md:fixed flex flex-col shrink-0">
         
         {/* Logo Area */}
         <div className="p-4 md:p-6 border-b border-vet-border/50 flex items-center justify-between md:justify-center">
            <button 
              onClick={() => setCurrentView('dashboard')}
              className="flex items-center gap-3 group"
            >
              <div className="bg-vet-brand/10 p-2 rounded-lg border border-vet-brand/20 group-hover:border-vet-brand transition-colors">
                <Logo className="w-8 h-8 text-vet-brand" />
              </div>
              <h1 className="text-xl font-bold leading-tight text-vet-title tracking-tight hidden md:block">VetFlow</h1>
            </button>
            
            {/* Mobile Menu Toggle */}
            <div className="md:hidden flex items-center gap-3">
               <button onClick={() => setCurrentView('profile')} className="bg-vet-input p-2 rounded-full">
                 <UserIcon className="w-5 h-5 text-vet-muted" />
               </button>
            </div>
         </div>

         {/* Navigation (Desktop) */}
         <nav className="hidden md:flex flex-col flex-1 p-4 gap-2 overflow-y-auto">
            <div className="text-xs font-bold text-vet-muted uppercase tracking-wider mb-2 mt-2 px-2">Menu</div>
            
            <button 
              onClick={() => setCurrentView('dashboard')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentView === 'dashboard' ? 'bg-vet-brand/10 text-vet-brand border border-vet-brand/20' : 'text-vet-text hover:bg-vet-input hover:text-white'}`}
            >
              <div className="w-5"><Logo className="w-5 h-5" /></div>
              Dashboard
            </button>

            {/* Added Consultation to Sidebar */}
            <button 
              onClick={() => setCurrentView('consultation')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentView === 'consultation' ? 'bg-vet-brand/10 text-vet-brand border border-vet-brand/20' : 'text-vet-text hover:bg-vet-input hover:text-white'}`}
            >
              <Stethoscope className="w-5 h-5" />
              Nova Consulta
            </button>
            
            <button 
              onClick={() => setCurrentView('nightly-report')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentView === 'nightly-report' ? 'bg-vet-brand/10 text-vet-brand border border-vet-brand/20' : 'text-vet-text hover:bg-vet-input hover:text-white'}`}
            >
              <Moon className="w-5 h-5" />
              Relatório Noturno
            </button>

            <button 
              onClick={() => setCurrentView('hospitalization')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentView === 'hospitalization' ? 'bg-vet-brand/10 text-vet-brand border border-vet-brand/20' : 'text-vet-text hover:bg-vet-input hover:text-white'}`}
            >
              <Bed className="w-5 h-5" />
              Internamento
            </button>

            <button 
              onClick={() => setCurrentView('hours-log')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentView === 'hours-log' ? 'bg-vet-brand/10 text-vet-brand border border-vet-brand/20' : 'text-vet-text hover:bg-vet-input hover:text-white'}`}
            >
              <Clock className="w-5 h-5" />
              Minhas Horas
            </button>

            <button 
              onClick={() => setCurrentView('schedule')}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all ${currentView === 'schedule' ? 'bg-vet-brand/10 text-vet-brand border border-vet-brand/20' : 'text-vet-text hover:bg-vet-input hover:text-white'}`}
            >
              <Calendar className="w-5 h-5" />
              Escala
            </button>
         </nav>

         {/* User Footer (Desktop) */}
         <div className="hidden md:block p-4 border-t border-vet-border bg-vet-bg/20">
            <div className="flex items-center gap-3 mb-3 px-2">
               <div className="w-10 h-10 rounded-full bg-vet-input flex items-center justify-center border border-vet-border">
                 <UserIcon className="w-5 h-5 text-vet-muted" />
               </div>
               <div className="flex-1 overflow-hidden">
                 <p className="text-sm font-bold text-vet-title truncate">{currentUser.name}</p>
                 <button onClick={() => setCurrentView('profile')} className="text-xs text-vet-muted hover:text-vet-brand transition-colors">Editar Perfil</button>
               </div>
            </div>
         </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:ml-64 p-4 md:p-8 overflow-y-auto min-h-screen">
        
        {currentView === 'dashboard' && (
          <div className="animate-in fade-in slide-in-from-bottom-5 duration-500 space-y-8 max-w-6xl mx-auto">
            
            <div className="mb-8 mt-2 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-3xl font-bold text-vet-title mb-1">Olá, {currentUser.name.split(' ')[0]}</h2>
                <p className="text-vet-muted">Bem-vindo ao seu painel clínico.</p>
              </div>
            </div>

            {/* SEÇÃO: ATENDIMENTO */}
            <div>
              <h3 className="text-xs font-bold text-vet-muted uppercase tracking-wider mb-4 border-b border-vet-border pb-2 flex items-center gap-2">
                <Stethoscope className="w-4 h-4" /> Acesso Rápido
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 
                 {/* Card Consulta - ENABLED */}
                <button
                  onClick={() => setCurrentView('consultation')}
                  className="bg-vet-card border border-vet-border p-6 rounded-2xl hover:border-vet-brand hover:shadow-lg hover:shadow-vet-brand/10 transition-all text-left group"
                >
                  <div className="bg-vet-input p-3 rounded-xl w-fit mb-4 group-hover:bg-vet-brand/20 transition-colors">
                    <Stethoscope className="w-6 h-6 text-vet-brand" />
                  </div>
                  <h3 className="text-lg font-bold text-vet-title mb-1">Nova Consulta</h3>
                  <p className="text-sm text-vet-muted group-hover:text-vet-text transition-colors">Anamnese, físico e IA.</p>
                </button>

                {/* Card Internamento */}
                <button 
                  onClick={() => setCurrentView('hospitalization')}
                  className="bg-vet-card border border-vet-border p-6 rounded-2xl hover:border-vet-brand hover:shadow-lg hover:shadow-vet-brand/10 transition-all text-left group"
                >
                  <div className="bg-vet-input p-3 rounded-xl w-fit mb-4 group-hover:bg-vet-brand/20 transition-colors">
                    <Bed className="w-6 h-6 text-vet-brand" />
                  </div>
                  <h3 className="text-lg font-bold text-vet-title mb-1">Internamento</h3>
                  <p className="text-sm text-vet-muted group-hover:text-vet-text transition-colors">Gerenciar fichas e medicamentos.</p>
                </button>

                {/* Card Relatório */}
                <button 
                  onClick={() => setCurrentView('nightly-report')}
                  className="bg-vet-card border border-vet-border p-6 rounded-2xl hover:border-vet-brand hover:shadow-lg hover:shadow-vet-brand/10 transition-all text-left group"
                >
                  <div className="bg-vet-input p-3 rounded-xl w-fit mb-4 group-hover:bg-vet-brand/20 transition-colors">
                    <Moon className="w-6 h-6 text-vet-brand" />
                  </div>
                  <h3 className="text-lg font-bold text-vet-title mb-1">Relatório Noturno</h3>
                  <p className="text-sm text-vet-muted group-hover:text-vet-text transition-colors">Criar boletim para tutores.</p>
                </button>

              </div>
            </div>

            {/* SEÇÃO: PESSOAL */}
            <div>
              <h3 className="text-xs font-bold text-vet-muted uppercase tracking-wider mb-4 border-b border-vet-border pb-2 flex items-center gap-2">
                <UserIcon className="w-4 h-4" /> Pessoal
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 
                 {/* Card Horas */}
                <button 
                  onClick={() => setCurrentView('hours-log')}
                  className="bg-vet-card border border-vet-border p-6 rounded-2xl hover:border-vet-brand hover:shadow-lg hover:shadow-vet-brand/10 transition-all text-left group"
                >
                  <div className="bg-vet-input p-3 rounded-xl w-fit mb-4 group-hover:bg-vet-brand/20 transition-colors">
                    <Clock className="w-6 h-6 text-vet-brand" />
                  </div>
                  <h3 className="text-lg font-bold text-vet-title mb-1">Minhas Horas</h3>
                  <p className="text-sm text-vet-muted group-hover:text-vet-text transition-colors">Gerenciar banco de horas.</p>
                </button>

                 {/* Card Escala */}
                 <button 
                  onClick={() => setCurrentView('schedule')}
                  className="bg-vet-card border border-vet-border p-6 rounded-2xl hover:border-vet-brand hover:shadow-lg hover:shadow-vet-brand/10 transition-all text-left group"
                >
                  <div className="bg-vet-input p-3 rounded-xl w-fit mb-4 group-hover:bg-vet-brand/20 transition-colors">
                    <Calendar className="w-6 h-6 text-vet-brand" />
                  </div>
                  <h3 className="text-lg font-bold text-vet-title mb-1">Escala</h3>
                  <p className="text-sm text-vet-muted group-hover:text-vet-text transition-colors">Verificar plantões.</p>
                </button>

              </div>
            </div>
          </div>
        )}

        {currentView === 'nightly-report' && <NightlyReport onBack={() => setCurrentView('dashboard')} currentUser={currentUser} />}
        {currentView === 'hospitalization' && <Hospitalization onBack={() => setCurrentView('dashboard')} />}
        {currentView === 'consultation' && <Consultation onBack={() => setCurrentView('dashboard')} />} {/* Render Consultation */}
        {currentView === 'hours-log' && <HoursLog onBack={() => setCurrentView('dashboard')} currentUser={currentUser} />}
        {currentView === 'schedule' && <Schedule onBack={() => setCurrentView('dashboard')} />}
        {currentView === 'profile' && <UserProfile currentUser={currentUser} onUpdateUser={handleUpdateUser} onBack={() => setCurrentView('dashboard')} />}

      </main>
    </div>
  );
};

export default App;