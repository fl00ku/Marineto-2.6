export interface Employee {
  id: string;
  emoji: string;
  name: string;
  birthdayMonth: number; // 1-12
  birthdayDay: number; // 1-31
  department: "vendas" | "embalagem" | "pegada";
  birthdayYear?: number;
  password?: string;
  warningsCount?: number;
  isSuspended?: boolean;
  bankSessionStartTime?: string;
  bankSessionMinutes?: number;
  bankSessionActive?: boolean;
  avatarUrl?: string;
  role?: "estagiario" | "funcionario";
  nickname?: string;
}

export interface Punch {
  id: string;
  employeeId: string;
  type: "in" | "out" | "lunch_start" | "lunch_end" | "break_start" | "break_end";
  ts: string;
}

export interface EmployeeOverride {
  standardMinutes: number;
  startTime: string;
}

export interface Settings {
  defaultStandardMinutes: number;
  defaultStartTime: string;
  overrides: Record<string, EmployeeOverride>;
  isChatMuted?: boolean;
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  createdAt: string;
}

export interface TaskItem {
  id: string;
  text: string;
  category: string;
  completed: boolean;
  createdAt: string;
}

export interface ChatMessage {
  id: string;
  employeeId: string;
  name: string;
  emoji: string;
  text: string;
  fileUrl?: string;
  fileName?: string;
  isSystem?: boolean;
  createdAt: string;
  channelId?: string;
}

export interface DepartmentRank {
  id: string;
  name: string; // Vendas, Embalagem, Pegada
  score: number;
  description: string;
}

export interface FAQItem {
  q: string;
  a: string;
}

export interface BrainFact {
  id: string;
  content: string;
  createdAt: string;
}

export interface CompanyRankEntry {
  id: string;
  name: string;
  score: string;
}

export interface CompanyRankings {
  vendasNormais: CompanyRankEntry[];
  vendasFlex: CompanyRankEntry[];
  embalagem: CompanyRankEntry[];
  pegada: CompanyRankEntry[];
  caixinhas: CompanyRankEntry[];
}

export interface Provocation {
  id: string;
  senderName: string;
  senderEmoji: string;
  targetName: string;
  rankingType: string;
  message: string;
  emoji: string;
  createdAt: string;
}

export interface DBState {
  employees: Employee[];
  punches: Punch[];
  settings: Settings;
  announcements: Announcement[];
  tasks: TaskItem[];
  chatMessages: ChatMessage[];
  departmentRanks: DepartmentRank[];
  brainFacts: BrainFact[];
  companyRankings?: CompanyRankings;
  provocations?: Provocation[];
  rankNotifications?: any[];
}

export const ADMIN_CREDENTIALS = {
  Robert: "marinetes0000",
  Patricia: "marinetes0000",
  Patrícia: "marinetes0000",
  Kauan: "marinetes0000",
  Kaue: "marinetes0000",
} as const;

export type AdminUsername = keyof typeof ADMIN_CREDENTIALS;

export const DEFAULT_EMPLOYEES: Employee[] = [
  { id: "e1", emoji: "🧢", name: "Khauan Araújo dos Santos", birthdayMonth: 1, birthdayDay: 5, birthdayYear: 2004, department: "vendas" },
  { id: "e2", emoji: "🦒", name: "Giulia Marine Capaldi", birthdayMonth: 2, birthdayDay: 25, birthdayYear: 2004, department: "vendas" },
  { id: "e3", emoji: "🏃‍♂️", name: "Samuel Hermano Souza", birthdayMonth: 3, birthdayDay: 5, birthdayYear: 2008, department: "embalagem" },
  { id: "e4", emoji: "🪐", name: "Maria Eduarda", birthdayMonth: 3, birthdayDay: 21, birthdayYear: 2010, department: "embalagem" },
  { id: "e5", emoji: "😎", name: "Denner Alves Cale", birthdayMonth: 4, birthdayDay: 1, birthdayYear: 2009, department: "vendas" },
  { id: "e6", emoji: "📷", name: "Isabelly Rocha", birthdayMonth: 4, birthdayDay: 4, birthdayYear: 2008, department: "vendas" },
  { id: "e7", emoji: "🌐", name: "Alexandre Luiz dos Santos Filho", birthdayMonth: 4, birthdayDay: 16, birthdayYear: 2006, department: "pegada" },
  { id: "e8", emoji: "👔", name: "Matheus Lima", birthdayMonth: 4, birthdayDay: 24, birthdayYear: 2008, department: "vendas" },
  { id: "e9", emoji: "🛎️", name: "Gabriel Pereira dos Santos Américo", birthdayMonth: 4, birthdayDay: 25, birthdayYear: 2008, department: "vendas" },
  { id: "e10", emoji: "🐼", name: "Giovanna Emilly Costa", birthdayMonth: 5, birthdayDay: 5, birthdayYear: 2009, department: "embalagem" },
  { id: "e11", emoji: "🦈", name: "Luiz Henrique Alves Dos Anjos", birthdayMonth: 5, birthdayDay: 25, birthdayYear: 2005, department: "pegada" },
  { id: "e12", emoji: "🦚", name: "Guilherme Santos Silva", birthdayMonth: 5, birthdayDay: 26, birthdayYear: 2004, department: "pegada" },
  { id: "e13", emoji: "🪻", name: "Lara Chrissie de Paula Cardoso", birthdayMonth: 6, birthdayDay: 12, birthdayYear: 2007, department: "embalagem" },
  { id: "e14", emoji: "🐣", name: "Stephany Silva Godinho", birthdayMonth: 6, birthdayDay: 14, birthdayYear: 2004, department: "embalagem" },
  { id: "e15", emoji: "⚡", name: "Arthur Scherer Lima", birthdayMonth: 7, birthdayDay: 8, birthdayYear: 2005, department: "embalagem" },
  { id: "e16", emoji: "🥊", name: "Vinicius de Azevedo Pereira", birthdayMonth: 7, birthdayDay: 30, birthdayYear: 2005, department: "pegada" },
  { id: "e17", emoji: "✌🏻", name: "Patricia C. Marine Araújo", birthdayMonth: 9, birthdayDay: 3, birthdayYear: 1984, department: "vendas" },
  { id: "e18", emoji: "🌺", name: "Karen de Moura Alves", birthdayMonth: 9, birthdayDay: 5, birthdayYear: 2005, department: "vendas" },
  { id: "e19", emoji: "🧞‍♂️", name: "Deyvid Ítalo Guilherme da Silva", birthdayMonth: 9, birthdayDay: 15, birthdayYear: 2008, department: "embalagem" },
  { id: "e20", emoji: "🐅", name: "Kaue Castro de Farias", birthdayMonth: 9, birthdayDay: 30, birthdayYear: 2005, department: "vendas" },
  { id: "e21", emoji: "🦧", name: "Vinícius Hermano Souza", birthdayMonth: 10, birthdayDay: 3, birthdayYear: 2006, department: "pegada" },
  { id: "e22", emoji: "🐙", name: "Julia Adrielly Alves Tassi", birthdayMonth: 11, birthdayDay: 22, birthdayYear: 2009, department: "vendas" },
  { id: "e23", emoji: "🐶", name: "Giovana Iris Lessa da Silva Santos", birthdayMonth: 11, birthdayDay: 27, birthdayYear: 2009, department: "embalagem" },
  { id: "e24", emoji: "🪼", name: "Isabelly Vitória de Santana Silva", birthdayMonth: 12, birthdayDay: 4, birthdayYear: 2007, department: "embalagem" },
  { id: "e25", emoji: "🦐", name: "Matheus Santos Albuquerque", birthdayMonth: 12, birthdayDay: 6, birthdayYear: 2007, department: "vendas" },
  { id: "e26", emoji: "🕷️", name: "Murilo da Silva Aguiar", birthdayMonth: 12, birthdayDay: 9, birthdayYear: 2005, department: "pegada" },
  { id: "e27", emoji: "🎲", name: "Jefferson Aparecido da Silva Junior", birthdayMonth: 12, birthdayDay: 27, birthdayYear: 2007, department: "pegada" },
];

export const DEFAULT_SETTINGS: Settings = {
  defaultStandardMinutes: 360, // 6h/dia (padrão de estágio)
  defaultStartTime: "08:00",
  overrides: {},
};

export const DEFAULT_TASKS: TaskItem[] = [
  { id: "t1", text: "Vendas do Dia", category: "vendas", completed: false, createdAt: new Date().toISOString() },
  { id: "t2", text: "Pegadas do Dia", category: "pegadas", completed: false, createdAt: new Date().toISOString() },
  { id: "t3", text: "Flex", category: "flex", completed: false, createdAt: new Date().toISOString() },
  { id: "t4", text: "Entrega Direta", category: "entrega", completed: false, createdAt: new Date().toISOString() },
  { id: "t5", text: "Shopee", category: "shopee", completed: false, createdAt: new Date().toISOString() },
  { id: "t6", text: "Normal", category: "normal", completed: false, createdAt: new Date().toISOString() },
  { id: "t7", text: "Brlentes", category: "brlentes", completed: false, createdAt: new Date().toISOString() },
];

export const DEFAULT_RANKS: DepartmentRank[] = [
  { id: "r1", name: "Vendas", score: 1200, description: "Pontuação em vendas, atendimento e metas de caixa." },
  { id: "r2", name: "Embalagem", score: 950, description: "Desempenho em empacotamento, rapidez e zero reclamações." },
  { id: "r3", name: "Pegada", score: 1100, description: "Pontos de coleta, movimentação de mercadorias e estocagem rápida." },
];

export const FAQ_DATA: FAQItem[] = [
  {
    q: "Como funciona a jornada diária padrão?",
    a: "Nossa jornada de estágio padrão é de 6 horas por dia (360 minutos), com tolerância de atraso de 15 minutos em relação à entrada esperada.",
  },
  {
    q: "Como funcionam as pausas para celular?",
    a: "Cada estagiário/funcionário possui uma pausa rápida regulamentada (ex: pausa celular). A Marineto possui um cronômetro automático de 3 minutos para auxiliar o controle saudável desse tempo.",
  },
  {
    q: "Quais são as punições por atrasos frequentes?",
    a: "Os atrasos acumulam negativamente no banco de horas. Recomenda-se avisar previamente Patrícia ou Robert em caso de imprevistos.",
  },
  {
    q: "Como ganho medalhas no aplicativo?",
    a: "As medalhas são conquistas automáticas e manuais dadas aos colaboradores mais pontuais, que cumprem tarefas de coleta com excelência, e mantêm engajamento positivo no Mural e Chat.",
  },
  {
    q: "O que é a Marine Shop?",
    a: "A Marine Shop é a nossa empresa focada em e-commerce de produtos marítimos, vestuário, óculos e acessórios (vendas, embalagem, pegada).",
  },
];

export interface Achievement {
  id: string;
  title: string;
  description: string;
  emoji: string;
  badgeClass: string;
}

export const ACHIEVEMENTS_LIST: Achievement[] = [
  { id: "ach1", title: "Pontualidade Suprema", description: "Entrou no horário exato ou antecipado por 5 dias seguidos", emoji: "🥇", badgeClass: "bg-amber-900/40 text-amber-300 border-amber-600/40" },
  { id: "ach2", title: "Herói das Coletas", description: "Concluiu mais de 10 tarefas de coleta com excelência", emoji: "📦", badgeClass: "bg-blue-900/40 text-blue-300 border-blue-600/40" },
  { id: "ach3", title: "Foco Total", description: "Fez suas pausas celulares estritamente dentro dos 3 minutos regulamentados", emoji: "🎯", badgeClass: "bg-emerald-900/40 text-emerald-300 border-emerald-600/40" },
  { id: "ach4", title: "Mestre da Pegada", description: "Garante organização máxima no estoque e movimentação ágil", emoji: "🦈", badgeClass: "bg-purple-900/40 text-purple-300 border-purple-600/40" },
];

export const DEFAULT_COMPANY_RANKINGS: CompanyRankings = {
  vendasNormais: [
    { id: "vn1", name: "Khauan", score: "72 Vendas" },
    { id: "vn2", name: "Scherer", score: "72 Vendas" },
    { id: "vn3", name: "Henrique", score: "69 Vendas / 64 Vendas" },
    { id: "vn4", name: "Vinicius", score: "64 Vendas" },
    { id: "vn5", name: "Greg", score: "63 Vendas" },
    { id: "vn6", name: "Kauê", score: "60 Vendas / 40 Vendas" },
    { id: "vn7", name: "Diego", score: "60 Vendas" },
    { id: "vn8", name: "Karen", score: "54 Vendas / 52 Vendas" },
  ],
  vendasFlex: [
    { id: "vf1", name: "Silvia", score: "77 Vendas / 68 Vendas" },
    { id: "vf2", name: "Khauan", score: "70 Vendas" },
    { id: "vf3", name: "Guilherme", score: "64 Vendas" },
    { id: "vf4", name: "Henrique", score: "45 Vendas" },
  ],
  embalagem: [
    { id: "em1", name: "Karen", score: "28,5s / 21,84s" },
    { id: "em2", name: "Lara", score: "33s" },
    { id: "em3", name: "Bia", score: "33,76s" },
    { id: "em4", name: "Julia", score: "39s" },
    { id: "em5", name: "Íris", score: "45s" },
    { id: "em6", name: "Denner", score: "61,2s / 72s" },
  ],
  pegada: [
    { id: "pe1", name: "Karen", score: "29,22s" },
    { id: "pe2", name: "Bia", score: "34,5s / 54s" },
    { id: "pe3", name: "Lara", score: "39s / 50s" },
    { id: "pe4", name: "Murilo", score: "42s / 53,33s" },
    { id: "pe5", name: "Gabriel", score: "47,54s / 48s" },
    { id: "pe6", name: "Alexandre", score: "51,6s / 53,47s" },
    { id: "pe7", name: "Julia", score: "54,54s / 60s" },
    { id: "pe8", name: "Íris", score: "61,71s" },
    { id: "pe9", name: "Giovanna", score: "57,27s / 62,72s" },
    { id: "pe10", name: "Isabelly", score: "48,26s / 63,42s" },
    { id: "pe11", name: "Ivy", score: "62,72s / 66,81s" },
    { id: "pe12", name: "Vina", score: "67,2s" },
    { id: "pe13", name: "Deyvid", score: "90s" },
  ],
  caixinhas: [
    { id: "cx1", name: "Giovanna", score: "17 Caixinhas" },
  ],
};
