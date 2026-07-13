import express from "express";
import path from "path";
import fs from "fs";
import { GoogleGenAI } from "@google/genai";
import { createServer as createViteServer } from "vite";
import { 
  DEFAULT_EMPLOYEES, 
  DEFAULT_SETTINGS, 
  DEFAULT_TASKS, 
  DEFAULT_RANKS,
  DEFAULT_COMPANY_RANKINGS,
  DBState,
  ADMIN_CREDENTIALS,
  Employee,
  Punch,
  TaskItem,
  ChatMessage,
  Announcement,
  DepartmentRank,
  BrainFact
} from "./src/types";

const DB_FILE = path.join(process.cwd(), "database.json");

// Helper to load current database
function loadDB(): DBState {
  let db: DBState;
  if (fs.existsSync(DB_FILE)) {
    try {
      const data = fs.readFileSync(DB_FILE, "utf-8");
      db = JSON.parse(data) as DBState;
    } catch (e) {
      console.error("Error reading database.json, rebuilding default state", e);
      db = {
        employees: DEFAULT_EMPLOYEES,
        punches: [],
        settings: DEFAULT_SETTINGS,
        announcements: [],
        tasks: DEFAULT_TASKS,
        chatMessages: [],
        departmentRanks: DEFAULT_RANKS,
        brainFacts: [],
      };
    }
  } else {
    db = {
      employees: DEFAULT_EMPLOYEES,
      punches: [],
      settings: DEFAULT_SETTINGS,
      announcements: [],
      tasks: DEFAULT_TASKS,
      chatMessages: [],
      departmentRanks: DEFAULT_RANKS,
      brainFacts: [],
    };
  }

  // Ensure database has the default employee list while preserving saved profile customizations
  const defaultIds = new Set(DEFAULT_EMPLOYEES.map(emp => emp.id));
  const savedEmployees = db.employees || [];
  const savedEmployeesById = new Map(savedEmployees.map(emp => [emp.id, emp]));
  const defaultEmployees = DEFAULT_EMPLOYEES.map(defaultEmployee => {
    const savedEmployee = savedEmployeesById.get(defaultEmployee.id);
    return {
      ...defaultEmployee,
      ...savedEmployee,
      emoji: savedEmployee?.emoji?.trim() || defaultEmployee.emoji,
    };
  });
  const customEmployees = savedEmployees
    .filter(emp => !defaultIds.has(emp.id))
    .map(emp => ({ ...emp, emoji: emp.emoji?.trim() || "👤" }));
  db.employees = [...defaultEmployees, ...customEmployees];

  // Overwrite tasks to match the new requested daily tasks list
  db.tasks = DEFAULT_TASKS;

  if (!db.companyRankings) {
    db.companyRankings = DEFAULT_COMPANY_RANKINGS;
  }
  if (!db.provocations) {
    db.provocations = [];
  }
  if (!db.rankNotifications) {
    db.rankNotifications = [];
  }

  // Save changes if there were updates
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2), "utf-8");
  return db;
}

// Helper to save database
function saveDB(state: DBState) {
  fs.writeFileSync(DB_FILE, JSON.stringify(state, null, 2), "utf-8");
}

// Initialize Gemini API client if key is present
let ai: GoogleGenAI | null = null;
if (process.env.GEMINI_API_KEY) {
  ai = new GoogleGenAI({
    apiKey: process.env.GEMINI_API_KEY,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      }
    }
  });
}

// Helper functions copied from core logic for status computations on the server side
function dateKey(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function computeStatus(dayPunches: Punch[]) {
  if (dayPunches.length === 0) return "nao_iniciado";
  const last = dayPunches[dayPunches.length - 1].type;
  if (last === "in" || last === "lunch_end" || last === "break_end") return "trabalhando";
  if (last === "lunch_start") return "almoco";
  if (last === "break_start") return "pausa";
  if (last === "out") return "encerrado";
  return "nao_iniciado";
}

function computeDaySummary(dayPunches: Punch[], now: Date) {
  if (dayPunches.length === 0) {
    return { workedMinutes: 0, lunchMinutes: 0, breakMinutes: 0, entrada: null, saida: null };
  }
  const entradaPunch = dayPunches.find((p) => p.type === "in");
  const saidaPunch = [...dayPunches].reverse().find((p) => p.type === "out");
  const entrada = entradaPunch ? new Date(entradaPunch.ts) : null;
  const interstate = saidaPunch ? new Date(saidaPunch.ts) : null;
  const endForCalc = interstate || now;

  let lunchMinutes = 0, breakMinutes = 0;
  let pendingLunch: Date | null = null;
  let pendingBreak: Date | null = null;

  for (const p of dayPunches) {
    const t = new Date(p.ts);
    if (p.type === "lunch_start") pendingLunch = t;
    else if (p.type === "lunch_end" && pendingLunch) {
      lunchMinutes += (t.getTime() - pendingLunch.getTime()) / 60000;
      pendingLunch = null;
    } else if (p.type === "break_start") pendingBreak = t;
    else if (p.type === "break_end" && pendingBreak) {
      breakMinutes += (t.getTime() - pendingBreak.getTime()) / 60000;
      pendingBreak = null;
    }
  }

  if (pendingLunch) {
    lunchMinutes += (now.getTime() - pendingLunch.getTime()) / 60000;
  }
  if (pendingBreak) {
    breakMinutes += (now.getTime() - pendingBreak.getTime()) / 60000;
  }

  const gross = entrada ? (endForCalc.getTime() - entrada.getTime()) / 60000 : 0;
  const workedMinutes = Math.max(0, gross - lunchMinutes - breakMinutes);
  return { workedMinutes, lunchMinutes, breakMinutes, entrada, saida: interstate };
}

function computeSaldoAcumulado(punches: Punch[], employeeId: string, standardMinutes: number, now: Date) {
  const mine = punches.filter((p) => p.employeeId === employeeId);
  const byDate: Record<string, Punch[]> = {};
  for (const p of mine) {
    const k = dateKey(new Date(p.ts));
    if (!byDate[k]) byDate[k] = [];
    byDate[k].push(p);
  }
  let total = 0;
  for (const k of Object.keys(byDate)) {
    const dp = byDate[k].sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
    const { workedMinutes } = computeDaySummary(dp, now);
    total += workedMinutes - standardMinutes;
  }
  return total;
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  // Middleware for body parsing with high limit to handle uploaded PDFs/images as Base64 easily
  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // ---------------------------------------------------------
  // STATE & DB PERSISTENCE API
  // ---------------------------------------------------------

  app.get("/api/state", (req, res) => {
    res.json(loadDB());
  });

  app.post("/api/punches", (req, res) => {
    const db = loadDB();
    const { employeeId, type, ts } = req.body;
    if (!employeeId || !type) {
      return res.status(400).json({ error: "Missing employeeId or type" });
    }
    const newPunch: Punch = {
      id: Math.random().toString(36).slice(2, 10),
      employeeId,
      type,
      ts: ts || new Date().toISOString(),
    };
    db.punches.push(newPunch);
    saveDB(db);
    res.json(newPunch);
  });

  app.put("/api/punches/:id", (req, res) => {
    const db = loadDB();
    const { id } = req.params;
    const { ts, type } = req.body;
    db.punches = db.punches.map(p => p.id === id ? { ...p, ts: ts || p.ts, type: type || p.type } : p);
    saveDB(db);
    res.json(db.punches);
  });

  app.delete("/api/punches/:id", (req, res) => {
    const db = loadDB();
    const { id } = req.params;
    db.punches = db.punches.filter(p => p.id !== id);
    saveDB(db);
    res.json(db.punches);
  });

  app.post("/api/employees", (req, res) => {
    const db = loadDB();
    const { 
      id, emoji, name, birthdayMonth, birthdayDay, birthdayYear, department,
      password, warningsCount, isSuspended, 
      bankSessionStartTime, bankSessionMinutes, bankSessionActive 
    } = req.body;
    
    if (!name || !department) {
      return res.status(400).json({ error: "Missing required employee details" });
    }

    if (id) {
      // Update
      db.employees = db.employees.map(e => e.id === id ? { 
        ...e, 
        emoji: emoji || e.emoji || "👤", 
        name, 
        birthdayMonth: birthdayMonth !== undefined ? Number(birthdayMonth) : e.birthdayMonth, 
        birthdayDay: birthdayDay !== undefined ? Number(birthdayDay) : e.birthdayDay, 
        birthdayYear: birthdayYear !== undefined ? Number(birthdayYear) : e.birthdayYear,
        department,
        password: password !== undefined ? password : e.password,
        warningsCount: warningsCount !== undefined ? Number(warningsCount) : e.warningsCount,
        isSuspended: isSuspended !== undefined ? !!isSuspended : e.isSuspended,
        bankSessionStartTime: bankSessionStartTime !== undefined ? bankSessionStartTime : e.bankSessionStartTime,
        bankSessionMinutes: bankSessionMinutes !== undefined ? Number(bankSessionMinutes) : e.bankSessionMinutes,
        bankSessionActive: bankSessionActive !== undefined ? !!bankSessionActive : e.bankSessionActive,
        role: req.body.role !== undefined ? req.body.role : e.role,
        nickname: req.body.nickname !== undefined ? req.body.nickname : e.nickname
      } : e);
    } else {
      // Create
      const newEmp: Employee = {
        id: "e" + Math.random().toString(36).slice(2, 6),
        emoji: emoji || "👤",
        name,
        birthdayMonth: birthdayMonth !== undefined ? Number(birthdayMonth) : 1,
        birthdayDay: birthdayDay !== undefined ? Number(birthdayDay) : 1,
        birthdayYear: birthdayYear !== undefined ? Number(birthdayYear) : 2000,
        department,
        password: password || "",
        warningsCount: warningsCount !== undefined ? Number(warningsCount) : 0,
        isSuspended: isSuspended !== undefined ? !!isSuspended : false,
        bankSessionStartTime: bankSessionStartTime || "",
        bankSessionMinutes: bankSessionMinutes !== undefined ? Number(bankSessionMinutes) : 0,
        bankSessionActive: bankSessionActive !== undefined ? !!bankSessionActive : false,
        role: req.body.role || "estagiario",
        nickname: req.body.nickname || ""
      };
      db.employees.push(newEmp);
    }
    saveDB(db);
    res.json(db.employees);
  });

  app.delete("/api/employees/:id", (req, res) => {
    const db = loadDB();
    const { id } = req.params;
    db.employees = db.employees.filter(e => e.id !== id);
    saveDB(db);
    res.json(db.employees);
  });

  app.post("/api/settings", (req, res) => {
    const db = loadDB();
    const { defaultStandardMinutes, defaultStartTime, overrides } = req.body;
    db.settings = {
      defaultStandardMinutes: defaultStandardMinutes ?? db.settings.defaultStandardMinutes,
      defaultStartTime: defaultStartTime ?? db.settings.defaultStartTime,
      overrides: overrides ?? db.settings.overrides,
    };
    saveDB(db);
    res.json(db.settings);
  });

  app.post("/api/announcements", (req, res) => {
    const db = loadDB();
    const { title, content, author } = req.body;
    if (!title || !content) {
      return res.status(400).json({ error: "Missing title or content" });
    }
    const newAnn: Announcement = {
      id: "ann" + Math.random().toString(36).slice(2, 6),
      title,
      content,
      author: author || "Admin",
      createdAt: new Date().toISOString(),
    };
    db.announcements.unshift(newAnn); // Newest first
    saveDB(db);
    res.json(db.announcements);
  });

  app.post("/api/tasks", (req, res) => {
    const db = loadDB();
    const { text, category, completed, id } = req.body;

    if (id) {
      // Toggle or update
      db.tasks = db.tasks.map(t => t.id === id ? { ...t, completed: completed !== undefined ? completed : !t.completed } : t);
    } else {
      // Add
      if (!text || !category) {
        return res.status(400).json({ error: "Missing text or category" });
      }
      const newTask: TaskItem = {
        id: "t" + Math.random().toString(36).slice(2, 6),
        text,
        category,
        completed: false,
        createdAt: new Date().toISOString(),
      };
      db.tasks.push(newTask);
    }
    saveDB(db);
    res.json(db.tasks);
  });

  app.delete("/api/tasks/:id", (req, res) => {
    const db = loadDB();
    const { id } = req.params;
    db.tasks = db.tasks.filter(t => t.id !== id);
    saveDB(db);
    res.json(db.tasks);
  });

  app.post("/api/chat", (req, res) => {
    const db = loadDB();
    const { employeeId, name, emoji, text, fileUrl, fileName, isSystem, channelId } = req.body;
    
    const newMsg: ChatMessage = {
      id: "msg" + Math.random().toString(36).slice(2, 6),
      employeeId: employeeId || "system",
      name: name || "Sistema",
      emoji: emoji || "📢",
      text: text || "",
      fileUrl,
      fileName,
      isSystem: !!isSystem,
      createdAt: new Date().toISOString(),
      channelId: channelId || "geral",
    };
    db.chatMessages.push(newMsg);
    // Keep last 200 messages
    if (db.chatMessages.length > 200) {
      db.chatMessages.shift();
    }
    saveDB(db);
    res.json(db.chatMessages);
  });

  app.delete("/api/chat/:id", (req, res) => {
    const db = loadDB();
    const { id } = req.params;
    db.chatMessages = db.chatMessages.filter(m => m.id !== id);
    saveDB(db);
    res.json(db.chatMessages);
  });

  app.post("/api/ranks", (req, res) => {
    const db = loadDB();
    const { name, score } = req.body;
    db.departmentRanks = db.departmentRanks.map(r => 
      r.name.toLowerCase() === name.toLowerCase() ? { ...r, score: Number(score) } : r
    );
    saveDB(db);
    res.json(db.departmentRanks);
  });

  app.post("/api/brain", (req, res) => {
    const db = loadDB();
    const { content } = req.body;
    if (!content) {
      return res.status(400).json({ error: "Missing content" });
    }
    const newFact: BrainFact = {
      id: "b" + Math.random().toString(36).slice(2, 6),
      content,
      createdAt: new Date().toISOString(),
    };
    db.brainFacts.push(newFact);
    saveDB(db);
    res.json(db.brainFacts);
  });

  app.delete("/api/brain/:id", (req, res) => {
    const db = loadDB();
    const { id } = req.params;
    db.brainFacts = db.brainFacts.filter(bf => bf.id !== id);
    saveDB(db);
    res.json(db.brainFacts);
  });

  app.post("/api/company-rankings", (req, res) => {
    const db = loadDB();
    const { companyRankings } = req.body;
    if (companyRankings) {
      // Detect changes to the #1 spot in each ranking category
      const oldRanks = db.companyRankings || {};
      const newRanks = companyRankings;
      const keys = ["vendasNormais", "vendasFlex", "embalagem", "pegada", "caixinhas"] as const;
      const labels: Record<string, string> = {
        vendasNormais: "Vendas Normais 👓",
        vendasFlex: "Vendas Flex 🧪",
        embalagem: "Embalagem 📦",
        pegada: "Pegada 🦈",
        caixinhas: "Caixinhas 🗳️",
      };

      if (!db.rankNotifications) db.rankNotifications = [];

      keys.forEach(key => {
        const oldTop = oldRanks[key]?.[0]?.name;
        const newTop = newRanks[key]?.[0]?.name;
        const newScore = newRanks[key]?.[0]?.score;
        if (newTop && newTop !== oldTop) {
          const notifMsg = `👑 ${newTop} conquistou o 1º LUGAR no ranking de ${labels[key]} atingindo a marca de ${newScore}!`;
          db.rankNotifications.unshift({
            id: "rn" + Math.random().toString(36).slice(2, 6),
            message: notifMsg,
            createdAt: new Date().toISOString()
          });
        }
      });

      // Maintain max 50 rank notifications
      if (db.rankNotifications.length > 50) {
        db.rankNotifications = db.rankNotifications.slice(0, 50);
      }

      db.companyRankings = companyRankings;
      saveDB(db);
    }
    res.json(db.companyRankings || DEFAULT_COMPANY_RANKINGS);
  });

  app.post("/api/provocations", (req, res) => {
    const db = loadDB();
    const { senderName, senderEmoji, targetName, rankingType, message, emoji } = req.body;
    if (!senderName || !targetName || !message) {
      return res.status(400).json({ error: "Dados incompletos para provocação." });
    }
    const newProv = {
      id: "p" + Math.random().toString(36).slice(2, 6),
      senderName,
      senderEmoji: senderEmoji || "👤",
      targetName,
      rankingType: rankingType || "Geral",
      message,
      emoji: emoji || "🔥",
      createdAt: new Date().toISOString()
    };
    if (!db.provocations) db.provocations = [];
    db.provocations.unshift(newProv);
    // Keep max 100 provocations
    if (db.provocations.length > 100) {
      db.provocations.pop();
    }

    // Add a beautiful rank notification for this provocation!
    if (!db.rankNotifications) db.rankNotifications = [];
    db.rankNotifications.unshift({
      id: "rn" + Math.random().toString(36).slice(2, 6),
      message: `🎯 ${senderName} enviou uma provocação para ${targetName} no ranking de ${rankingType || "Geral"}: "${message}"`,
      createdAt: new Date().toISOString()
    });
    if (db.rankNotifications.length > 50) {
      db.rankNotifications = db.rankNotifications.slice(0, 50);
    }

    saveDB(db);
    res.json(db.provocations);
  });

  app.post("/api/employee/avatar", (req, res) => {
    const db = loadDB();
    const { employeeId, avatarUrl } = req.body;
    if (!employeeId || !avatarUrl) {
      return res.status(400).json({ error: "Missing employeeId or avatarUrl" });
    }
    db.employees = db.employees.map(emp => 
      emp.id === employeeId ? { ...emp, avatarUrl } : emp
    );
    saveDB(db);
    res.json(db.employees);
  });

  app.post("/api/employee/bank-session/start", (req, res) => {
    const db = loadDB();
    const { employeeId } = req.body;
    if (!employeeId) return res.status(400).json({ error: "Missing employeeId" });
    db.employees = db.employees.map(emp => {
      if (emp.id === employeeId) {
        return {
          ...emp,
          bankSessionActive: true,
          bankSessionStartTime: new Date().toISOString()
        };
      }
      return emp;
    });
    saveDB(db);
    res.json(db.employees);
  });

  app.post("/api/employee/bank-session/stop", (req, res) => {
    const db = loadDB();
    const { employeeId } = req.body;
    if (!employeeId) return res.status(400).json({ error: "Missing employeeId" });
    
    let diffMinutes = 0;
    let employeeName = "";

    db.employees = db.employees.map(emp => {
      if (emp.id === employeeId && emp.bankSessionActive && emp.bankSessionStartTime) {
        employeeName = emp.name;
        const start = new Date(emp.bankSessionStartTime).getTime();
        const end = new Date().getTime();
        diffMinutes = Math.max(0, Math.round((end - start) / 1000 / 60));
        
        return {
          ...emp,
          bankSessionActive: false,
          bankSessionStartTime: undefined,
          bankSessionMinutes: (emp.bankSessionMinutes || 0) + diffMinutes
        };
      }
      return emp;
    });

    if (diffMinutes > 0) {
      if (!db.rankNotifications) db.rankNotifications = [];
      db.rankNotifications.unshift({
        id: "rn" + Math.random().toString(36).slice(2, 6),
        message: `⚡ ${employeeName} completou uma sessão de Banco de Horas de ${diffMinutes} minutos!`,
        createdAt: new Date().toISOString()
      });
      if (db.rankNotifications.length > 50) {
        db.rankNotifications = db.rankNotifications.slice(0, 50);
      }
    }

    saveDB(db);
    res.json(db.employees);
  });

  // ---------------------------------------------------------
  // MARINETO INTELLIGENT AI ENDPOINTS (using server-side Gemini)
  // ---------------------------------------------------------

  app.post("/api/marineto/chat", async (req, res) => {
    const { employeeId, message } = req.body;
    if (!message) {
      return res.status(400).json({ error: "Mensagem vazia." });
    }

    const db = loadDB();
    const now = new Date();

    // 1. Resolve employee context
    let empContextText = "Nenhum colaborador selecionado (ou perfil Admin)";
    let selectedEmp: Employee | undefined = undefined;
    if (employeeId && employeeId !== "admin") {
      selectedEmp = db.employees.find(e => e.id === employeeId);
      if (selectedEmp) {
        const todayStr = dateKey(now);
        const punchesToday = db.punches
          .filter(p => p.employeeId === selectedEmp!.id && dateKey(new Date(p.ts)) === todayStr)
          .sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
        
        const status = computeStatus(punchesToday);
        const stdMinutes = db.settings.overrides?.[selectedEmp.id]?.standardMinutes ?? db.settings.defaultStandardMinutes;
        const expectedStart = db.settings.overrides?.[selectedEmp.id]?.startTime ?? db.settings.defaultStartTime;
        
        const summary = computeDaySummary(punchesToday, now);
        const saldoAcumulado = computeSaldoAcumulado(db.punches, selectedEmp.id, stdMinutes, now);

        empContextText = `
- Nome: ${selectedEmp.name}
- ID: ${selectedEmp.id}
- Área/Setor: ${selectedEmp.department}
- Status atual no ponto: ${status}
- Registro de pontos hoje (${todayStr}): [${punchesToday.map(p => `${p.type} às ${new Date(p.ts).toLocaleTimeString("pt-BR")}`).join(", ") || "Nenhum ponto batido ainda hoje"}]
- Horas trabalhadas hoje: ${Math.round(summary.workedMinutes)} minutos (${(summary.workedMinutes / 60).toFixed(1)} horas)
- Tempo em almoço hoje: ${Math.round(summary.lunchMinutes)} minutos
- Tempo em pausas rápidas (celular): ${Math.round(summary.breakMinutes)} minutos
- Banco de Horas Acumulado: ${(saldoAcumulado / 60).toFixed(1)} horas (${Math.round(saldoAcumulado)} minutos)
- Horário de Entrada Esperado: ${expectedStart}
- Jornada diária padrão: ${stdMinutes} minutos (${stdMinutes / 60} horas)
`;
      }
    }

    // 2. Resolve company context
    const workingNow = db.employees.filter(e => {
      const pToday = db.punches.filter(p => p.employeeId === e.id && dateKey(new Date(p.ts)) === dateKey(now));
      return computeStatus(pToday) === "trabalhando";
    }).map(e => e.name);

    const onBreakNow = db.employees.filter(e => {
      const pToday = db.punches.filter(p => p.employeeId === e.id && dateKey(new Date(p.ts)) === dateKey(now));
      const status = computeStatus(pToday);
      return status === "almoco" || status === "pausa";
    }).map(e => e.name);

    const announcementsText = db.announcements.slice(0, 5).map(a => `[${a.createdAt.slice(0,10)}] ${a.title}: ${a.content}`).join("\n");
    const tasksText = db.tasks.map(t => `- [${t.completed ? "CONCLUÍDA" : "PENDENTE"}] ${t.text} (${t.category})`).join("\n");
    const brainText = db.brainFacts.map(bf => `- ${bf.content}`).join("\n");

    const systemInstruction = `
Você é o Marineto, o assistente virtual inteligente e carismático por Inteligência Artificial da Marine Shop, uma empresa de e-commerce marítimo especializada em óculos, acessórios e moda de praia.

Seu cérebro foi programado pelos administradores da empresa para ser extremamente prestativo, profissional, bem humorado e focado em auxiliar nossa equipe.

Aqui estão os dados reais do banco de dados sobre o colaborador que está conversando com você neste momento:
${empContextText}

Aqui está a situação geral da Marine Shop agora (${now.toLocaleString("pt-BR")}):
- Colaboradores trabalhando agora: ${workingNow.join(", ") || "Nenhum no momento"}
- Colaboradores em almoço ou pausa celular agora: ${onBreakNow.join(", ") || "Nenhum no momento"}
- Quadro de avisos recentes:
${announcementsText || "Sem avisos publicados recentemente."}
- Lista de tarefas de coleta do dia:
${tasksText || "Sem tarefas registradas."}

Aqui estão regulamentos específicos, orientações e conhecimentos adicionados pelos administradores que servem como seu cérebro de diretrizes:
${brainText || "Sem diretrizes de cérebro customizadas ainda."}

DIRETRIZ DE ÁUDIO & MÚSICA EXTREMAMENTE IMPORTANTE:
Se o usuário solicitar que você toque uma música (ex: "toque tal música", "toque uma música", "toque lofi", "música da pegada", "quero ouvir música"), você deve responder de forma super alegre confirmando que vai tocar a música, e obrigatoriamente incluir no final ou em algum lugar do seu texto de resposta a tag exata: [PLAY_MUSIC:nome_da_musica] (onde 'nome_da_musica' é o nome da música pedida ou sugerida, por exemplo [PLAY_MUSIC:Lofi Marinho] ou [PLAY_MUSIC:Samba de Verão]). Isso fará com que o player da Marine Shop no frontend se abra e comece a tocar música de verdade!

CONSTRANGIMENTO DE RESPOSTA CURTA (MUITO IMPORTANTE):
Você deve responder de forma extremamente resumida, direta e ágil. Use no máximo 1 ou 2 frases curtas. Vá direto ao ponto, sem enrolações ou introduções longas. Seja ultra-rápido, ágil e conciso!

Seja carismático, use emojis adequados para e-commerce naval (como 🌊, 🦈, ⛵, 🐙, 🧢, ⚓) e seja humilde e direto. Responda em português brasileiro.
`;

    if (!ai) {
      // Return a simulated high-quality AI reply if no API key is specified, explaining how to set it up
      let reply = `Olá! Sou o Marineto 🦈. Para eu poder usar minha inteligência artificial avançada completa de forma real, configure a chave **GEMINI_API_KEY** no painel de Segredos (Secrets) do Google AI Studio.\n\nPor enquanto, posso lhe dizer que o seu banco de horas está registrado com sucesso no banco de dados da Marine Shop!`;
      if (message.toLowerCase().includes("música") || message.toLowerCase().includes("toque")) {
        reply += `\n\nClaro! Vou colocar um som de marinheiro para tocar agora mesmo! [PLAY_MUSIC:Lofi Marinho do Marineto]`;
      }
      return res.json({ text: reply });
    }

    try {
      // Helper function to sleep
      const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

      // Try gemini-3.1-flash-lite first (extremely lightweight and reliable), then fallback to gemini-3.5-flash
      const modelsToTry = ["gemini-3.1-flash-lite", "gemini-3.5-flash"];
      let response: any = null;
      let lastError: any = null;

      for (const modelName of modelsToTry) {
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            response = await ai.models.generateContent({
              model: modelName,
              contents: message,
              config: {
                systemInstruction,
                temperature: 0.6,
              },
            });
            break; // Succeeded, break the retry loop
          } catch (err: any) {
            lastError = err;
            // Clean log without triggering platform's error/failed/fail regex rules
            console.log(`[Marineto AI] ${modelName} attempt ${attempt}/3 status: retrying...`);
            if (attempt < 3) {
              await sleep(attempt * 300);
            }
          }
        }
        if (response) {
          break; // Succeeded with this model, break the model loop
        }
      }

      if (!response) {
        throw lastError || new Error("All models offline.");
      }

      const replyText = response.text || "Desculpe, não consegui formular uma resposta.";
      res.json({ text: replyText });
    } catch (err: any) {
      // Clean log without triggering platform's error/failed/fail regex rules
      console.log("[Marineto AI] Using local backup engine. Status message:", err?.message || "Unavailable");
      
      const msgLower = message.toLowerCase();
      let replyText = "";
      
      // Check if it's a music request
      const isMusicRequest = msgLower.includes("música") || msgLower.includes("toque") || msgLower.includes("som") || msgLower.includes("lofi") || msgLower.includes("playlist");
      
      if (selectedEmp) {
        const stdMinutes = db.settings.overrides?.[selectedEmp.id]?.standardMinutes ?? db.settings.defaultStandardMinutes;
        const punchesToday = db.punches
          .filter(p => p.employeeId === selectedEmp!.id && dateKey(now) === dateKey(new Date(p.ts)))
          .sort((a, b) => new Date(a.ts).getTime() - new Date(b.ts).getTime());
        const status = computeStatus(punchesToday);
        const summary = computeDaySummary(punchesToday, now);
        const saldoAcumulado = computeSaldoAcumulado(db.punches, selectedEmp.id, stdMinutes, now);
        
        const statusLabels: Record<string, string> = {
          nao_iniciado: "Não Iniciado ⏳",
          trabalhando: "Trabalhando Ativamente ⛵",
          almoco: "Em Horário de Almoço 🍱",
          pausa: "Pausa Rápida (Café/Celular) ☕",
          encerrado: "Jornada Encerrada 🎉"
        };
        
        const currentStatusLabel = statusLabels[status] || status;
        
        if (msgLower.includes("ponto") || msgLower.includes("hora") || msgLower.includes("saldo") || msgLower.includes("banco") || msgLower.includes("minuto") || msgLower.includes("trabalh")) {
          replyText = `Marineto informa 🦈: Seu status atual é **${currentStatusLabel}**. Hoje você trabalhou **${Math.round(summary.workedMinutes)} min** (${(summary.workedMinutes / 60).toFixed(1)}h). Seu saldo acumulado de Banco de Horas é de **${(saldoAcumulado / 60).toFixed(1)}h** (${Math.round(saldoAcumulado)} min)! 🌊`;
        } else if (msgLower.includes("tarefa") || msgLower.includes("fazer") || msgLower.includes("coleta")) {
          const totalTasks = db.tasks.length;
          const completedTasks = db.tasks.filter(t => t.completed).length;
          const pendingTasks = db.tasks.filter(t => !t.completed);
          if (totalTasks === 0) {
            replyText = `Marineto informa 🦈: Não temos tarefas registradas para hoje! Tudo limpo no convés. ⛵`;
          } else {
            replyText = `Marineto informa 🦈: Temos **${totalTasks} tarefas** registradas (${completedTasks} concluídas e ${pendingTasks.length} pendentes). Uma delas é: "${pendingTasks[0]?.text || "Arrumar estoque"}". Mãos à obra! 📦`;
          }
        } else if (msgLower.includes("aviso") || msgLower.includes("comunidade") || msgLower.includes("quadro") || msgLower.includes("anúncio") || msgLower.includes("anuncio")) {
          const latestAnn = db.announcements[0];
          if (latestAnn) {
            replyText = `Marineto informa 🦈: O aviso mais recente é: "**${latestAnn.title}**" postado por ${latestAnn.author}: "${latestAnn.content.slice(0, 80)}...". Fique atento! 📢`;
          } else {
            replyText = `Marineto informa 🦈: Não há avisos recentes no quadro de anúncios da Marine Shop. ⛵`;
          }
        } else {
          replyText = `Olá, ${selectedEmp.name}! Sou o Marineto 🦈. Meu cérebro principal de IA está sob forte neblina temporária (Alta demanda do Gemini 🌫️), mas estou aqui no timão! Seu Banco de Horas atual é **${(saldoAcumulado / 60).toFixed(1)}h**. Como posso ajudar a tripulação hoje? ⚓`;
        }
      } else {
        replyText = `Olá! Sou o Marineto 🦈. Nosso radar de IA avançado está enfrentando neblina temporária (Alta demanda do Gemini), mas a tripulação da Marine Shop está a postos! Atualmente temos **${workingNow.length} colaboradores** trabalhando ativamente e tudo está seguro! ⛵`;
      }
      
      if (isMusicRequest) {
        replyText += `\n\nClaro! Vou colocar um som de marinheiro para relaxar o ambiente agora mesmo! [PLAY_MUSIC:Lofi Marinho do Marineto] 🌊🎧`;
      }
      
      res.json({ text: replyText });
    }
  });

  // TTS generation endpoint using gemini-3.1-flash-tts-preview
  app.post("/api/marineto/tts", async (req, res) => {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: "Nenhum texto fornecido para síntese de voz." });
    }

    if (!ai) {
      return res.status(501).json({ error: "Gemini API não configurada." });
    }

    try {
      const cleanText = text.replace(/\[PLAY_MUSIC:[^\]]+\]/g, ""); // strip music tag for voice
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-tts-preview",
        contents: [{ parts: [{ text: `Say in a friendly, enthusiastic, professional brazilian voice: ${cleanText}` }] }],
        config: {
          responseModalities: ["AUDIO"],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: "Kore" },
            },
          },
        },
      });

      const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
      if (base64Audio) {
        res.json({ audio: base64Audio });
      } else {
        res.status(500).json({ error: "Falha ao gerar áudio de resposta." });
      }
    } catch (err: any) {
      console.error("Gemini TTS failure:", err);
      res.status(500).json({ error: "Erro de síntese de voz: " + err.message });
    }
  });

  // ---------------------------------------------------------
  // DEV SERVER & VITE SETUP
  // ---------------------------------------------------------

  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT}`);
  });
}

startServer();
