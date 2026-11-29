"use client";

import { type FormEvent, useEffect, useState } from "react";
import Image from "next/image";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  Bot,
  Boxes,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileText,
  Globe2,
  Home,
  Languages,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  MoreHorizontal,
  Package,
  Phone,
  Plus,
  ReceiptText,
  ScanBarcode,
  Search,
  Send,
  Settings,
  ShieldCheck,
  Sparkles,
  Store,
  TrendingUp,
  Users,
  WalletCards,
  WifiOff,
  X,
  Zap,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Toaster, toast } from "sonner";
import { landingCopy } from "../i18n";

type Lang = "en" | "fr" | "ht" | "es";
type View =
  | "home"
  | "customers"
  | "pipeline"
  | "catalog"
  | "orders"
  | "quotes"
  | "invoices"
  | "expenses"
  | "reports"
  | "team"
  | "assistant"
  | "settings";
type Modal =
  | "customer"
  | "item"
  | "order"
  | "quote"
  | "invoice"
  | "expense"
  | "team"
  | null;
type Customer = {
  id: number;
  name: string;
  phone: string;
  email: string;
  balance: number;
  activity: string;
  company?: string;
  address?: string;
  social?: string;
};
type Lead = { id: number; name: string; company: string; value: number; stage: string; score: number; contactId?: number };
type Interaction = { id: number; contactId: number; type: string; note: string; date: string };
type Catalog = {
  id: number;
  name: string;
  type: "Product" | "Service";
  category: string;
  barcode?: string;
  price: number;
  active: boolean;
};
type DocRow = {
  id: number;
  no: string;
  customer: string;
  amount: number;
  status: string;
  date: string;
  currency?: "USD" | "HTG";
  exchangeRate?: number;
};
type Expense = {
  id: number;
  category: string;
  description: string;
  amount: number;
  date: string;
};
type Msg = {
  role: "user" | "assistant";
  text: string;
  pending?: "invoice" | "quote" | "message";
};

const customers0: Customer[] = [
  {
    id: 1,
    name: "Jean Pierre",
    phone: "+509 37 44 9012",
    email: "jean@example.com",
    balance: 450,
    activity: "Invoice #1042 · 2 days ago",
  },
  {
    id: 2,
    name: "Marie Joseph",
    phone: "+509 36 20 1184",
    email: "marie@example.com",
    balance: 0,
    activity: "Order #302 · Ready",
  },
  {
    id: 3,
    name: "Paul Etienne",
    phone: "+1 954 555 0128",
    email: "paul@example.com",
    balance: 275,
    activity: "Quote #208 · Accepted",
  },
  {
    id: 4,
    name: "Carline Louis",
    phone: "+509 38 11 7090",
    email: "carline@example.com",
    balance: 120,
    activity: "Invoice #1040 · Overdue",
  },
];
const catalog0: Catalog[] = [
  {
    id: 1,
    name: "Office chair",
    type: "Product",
    category: "Furniture",
    barcode: "725272730706",
    price: 50,
    active: true,
  },
  {
    id: 2,
    name: "Delivery",
    type: "Service",
    category: "Delivery",
    price: 25,
    active: true,
  },
  {
    id: 3,
    name: "Business consultation",
    type: "Service",
    category: "Professional services",
    price: 100,
    active: true,
  },
  {
    id: 4,
    name: "Premium desk",
    type: "Product",
    category: "Furniture",
    barcode: "194735052099",
    price: 220,
    active: true,
  },
];
const invoices0: DocRow[] = [
  {
    id: 1,
    no: "INV-1042",
    customer: "Jean Pierre",
    amount: 450,
    status: "Sent",
    date: "Sep 9",
  },
  {
    id: 2,
    no: "INV-1041",
    customer: "Marie Joseph",
    amount: 625,
    status: "Paid",
    date: "Sep 8",
  },
  {
    id: 3,
    no: "INV-1040",
    customer: "Carline Louis",
    amount: 120,
    status: "Overdue",
    date: "Sep 2",
  },
  {
    id: 4,
    no: "INV-1039",
    customer: "Paul Etienne",
    amount: 275,
    status: "Partially paid",
    date: "Aug 29",
  },
];
const quotes0: DocRow[] = [
  {
    id: 1,
    no: "QUO-208",
    customer: "Paul Etienne",
    amount: 525,
    status: "Accepted",
    date: "Sep 10",
  },
  {
    id: 2,
    no: "QUO-207",
    customer: "Jean Pierre",
    amount: 340,
    status: "Sent",
    date: "Sep 7",
  },
  {
    id: 3,
    no: "QUO-206",
    customer: "Carline Louis",
    amount: 190,
    status: "Draft",
    date: "Sep 5",
  },
];
const orders0: DocRow[] = [
  {
    id: 1,
    no: "ORD-302",
    customer: "Marie Joseph",
    amount: 625,
    status: "Ready",
    date: "Today",
  },
  {
    id: 2,
    no: "ORD-301",
    customer: "Jean Pierre",
    amount: 450,
    status: "Preparing",
    date: "Today",
  },
  {
    id: 3,
    no: "ORD-300",
    customer: "Paul Etienne",
    amount: 275,
    status: "Confirmed",
    date: "Yesterday",
  },
];
const expenses0: Expense[] = [
  {
    id: 1,
    category: "Supplies",
    description: "Packaging supplies",
    amount: 86,
    date: "Sep 10",
  },
  {
    id: 2,
    category: "Transportation",
    description: "Local delivery fuel",
    amount: 45,
    date: "Sep 9",
  },
  {
    id: 3,
    category: "Utilities",
    description: "Internet service",
    amount: 70,
    date: "Sep 7",
  },
];
const copy = {
  en: {
    home: "Home",
    customers: "Customers",
    catalog: "Products & Services",
    orders: "Orders",
    quotes: "Quotes",
    invoices: "Invoices",
    expenses: "Expenses",
    reports: "Reports",
    team: "Employees",
    settings: "Settings",
    today: "Today’s sales",
    outstanding: "Outstanding invoices",
    open: "Open orders",
    ask: "Ask NovaTek",
    greeting: "Good morning",
    quick: "Quick actions",
    recent: "Recent activity",
    demo: "Try the live demo",
    create: "Create my business",
    newSale: "New order",
    newQuote: "New quote",
    newInvoice: "New invoice",
    addCustomer: "Add customer",
  },
  fr: {
    home: "Accueil",
    customers: "Clients",
    catalog: "Produits et services",
    orders: "Commandes",
    quotes: "Devis",
    invoices: "Factures",
    expenses: "Dépenses",
    reports: "Rapports",
    team: "Employés",
    settings: "Paramètres",
    today: "Ventes du jour",
    outstanding: "Factures impayées",
    open: "Commandes ouvertes",
    ask: "Demandez à NovaTek",
    greeting: "Bonjour",
    quick: "Actions rapides",
    recent: "Activité récente",
    demo: "Essayer la démo",
    create: "Créer mon entreprise",
    newSale: "Nouvelle commande",
    newQuote: "Nouveau devis",
    newInvoice: "Nouvelle facture",
    addCustomer: "Ajouter un client",
  },
  ht: {
    home: "Akèy",
    customers: "Kliyan",
    catalog: "Pwodwi ak sèvis",
    orders: "Kòmand",
    quotes: "Devi",
    invoices: "Fakti",
    expenses: "Depans",
    reports: "Rapò",
    team: "Anplwaye",
    settings: "Paramèt",
    today: "Lavant jodi a",
    outstanding: "Fakti ki poko peye",
    open: "Kòmand ouvè",
    ask: "Mande NovaTek",
    greeting: "Bonjou",
    quick: "Aksyon rapid",
    recent: "Aktivite resan",
    demo: "Eseye demonstrasyon an",
    create: "Kreye biznis mwen",
    newSale: "Nouvo kòmand",
    newQuote: "Nouvo devi",
    newInvoice: "Nouvo fakti",
    addCustomer: "Ajoute kliyan",
  },
  es: {
    home: "Inicio",
    customers: "Clientes",
    catalog: "Productos y servicios",
    orders: "Pedidos",
    quotes: "Cotizaciones",
    invoices: "Facturas",
    expenses: "Gastos",
    reports: "Informes",
    team: "Empleados",
    settings: "Configuración",
    today: "Ventas de hoy",
    outstanding: "Facturas pendientes",
    open: "Pedidos abiertos",
    ask: "Pregunte a NovaTek",
    greeting: "Buenos días",
    quick: "Acciones rápidas",
    recent: "Actividad reciente",
    demo: "Probar la demo",
    create: "Crear mi negocio",
    newSale: "Nuevo pedido",
    newQuote: "Nueva cotización",
    newInvoice: "Nueva factura",
    addCustomer: "Agregar cliente",
  },
};
const businessTypes: Record<Lang, { value: string; label: string }[]> = {
  en: [
    ["Professional service", "Professional service"],
    ["Retail store", "Retail store"],
    ["Restaurant / food service", "Restaurant / food service"],
    ["Salon / barbershop", "Salon / barbershop"],
    ["Contractor / construction", "Contractor / construction"],
    ["Distributor / wholesaler", "Distributor / wholesaler"],
    ["Healthcare", "Healthcare"],
    ["Real estate", "Real estate"],
    ["Nonprofit organization", "Nonprofit organization"],
    ["Other", "Other"],
  ].map(([value, label]) => ({ value, label })),
  fr: [
    ["Professional service", "Services professionnels"],
    ["Retail store", "Commerce de détail"],
    ["Restaurant / food service", "Restaurant / alimentation"],
    ["Salon / barbershop", "Salon / barbier"],
    ["Contractor / construction", "Entrepreneur / construction"],
    ["Distributor / wholesaler", "Distributeur / grossiste"],
    ["Healthcare", "Santé"],
    ["Real estate", "Immobilier"],
    ["Nonprofit organization", "Organisme sans but lucratif"],
    ["Other", "Autre"],
  ].map(([value, label]) => ({ value, label })),
  ht: [
    ["Professional service", "Sèvis pwofesyonèl"],
    ["Retail store", "Magazen"],
    ["Restaurant / food service", "Restoran / manje"],
    ["Salon / barbershop", "Salon / babè"],
    ["Contractor / construction", "Kontraktè / konstriksyon"],
    ["Distributor / wholesaler", "Distribitè / gwo machann"],
    ["Healthcare", "Swen sante"],
    ["Real estate", "Imobilye"],
    ["Nonprofit organization", "Òganizasyon san bi likratif"],
    ["Other", "Lòt"],
  ].map(([value, label]) => ({ value, label })),
  es: [
    ["Professional service", "Servicio profesional"],
    ["Retail store", "Tienda minorista"],
    ["Restaurant / food service", "Restaurante / alimentos"],
    ["Salon / barbershop", "Salón / barbería"],
    ["Contractor / construction", "Contratista / construcción"],
    ["Distributor / wholesaler", "Distribuidor / mayorista"],
    ["Healthcare", "Atención médica"],
    ["Real estate", "Bienes raíces"],
    ["Nonprofit organization", "Organización sin fines de lucro"],
    ["Other", "Otro"],
  ].map(([value, label]) => ({ value, label })),
};
const nav: any[] = [
  { id: "home", icon: Home, key: "home" },
  { id: "customers", icon: Users, key: "customers" },
  { id: "pipeline", icon: TrendingUp, key: "pipeline" },
  { id: "catalog", icon: Boxes, key: "catalog" },
  { id: "orders", icon: ClipboardList, key: "orders" },
  { id: "quotes", icon: FileText, key: "quotes" },
  { id: "invoices", icon: ReceiptText, key: "invoices" },
  { id: "expenses", icon: WalletCards, key: "expenses" },
  { id: "reports", icon: BarChart3, key: "reports" },
  { id: "team", icon: Users, key: "team" },
  { id: "settings", icon: Settings, key: "settings" },
];
const money = (n: number) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(n);
const currencyMoney = (n: number, currency: string = "USD") =>
  new Intl.NumberFormat(currency === "HTG" ? "fr-HT" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: currency === "HTG" ? 0 : 2,
  }).format(n);
const sc = (s: string) =>
  s === "Paid" || s === "Accepted" || s === "Completed"
    ? "status good"
    : s === "Overdue" || s === "Cancelled"
      ? "status bad"
      : s === "Draft"
        ? "status neutral"
        : "status info";

export default function HomePage() {
  const [stage, setStage] = useState<"welcome" | "setup" | "app">("welcome"),
    [view, setView] = useState<View>("home"),
    [lang, setLang] = useState<Lang>("en"),
    [owner, setOwner] = useState(""),
    [business, setBusiness] = useState(""),
    [businessType, setBusinessType] = useState("Professional service"),
    [currency, setCurrency] = useState("USD"),
    [exchangeRate, setExchangeRate] = useState(132),
    [isOnline, setIsOnline] = useState(true),
    [role, setRole] = useState("Owner"),
    [modal, setModal] = useState<Modal>(null),
    [mobileMenu, setMobileMenu] = useState(false),
    [customers, setCustomers] = useState(customers0),
    [leads, setLeads] = useState<Lead[]>([]),
    [interactions, setInteractions] = useState<Interaction[]>([]),
    [catalog, setCatalog] = useState(catalog0),
    [invoices, setInvoices] = useState(invoices0),
    [quotes, setQuotes] = useState(quotes0),
    [orders, setOrders] = useState(orders0),
    [expenses, setExpenses] = useState(expenses0),
    [search, setSearch] = useState(""),
    [form, setForm] = useState<Record<string, string>>({}),
    [messages, setMessages] = useState<Msg[]>([
      {
        role: "assistant",
        text: "Bonjou! I’m ready to help with sales, customers, invoices, quotes, messages, translations, and reports. What would you like to do?",
      },
    ]),
    [prompt, setPrompt] = useState("");
  const t = copy[lang];
  const shellText = {
    en: {
      back: "Back to website",
      saved: "Saved on device",
      offline: "Working offline",
      business: "BUSINESS",
    },
    fr: {
      back: "Retour au site",
      saved: "Enregistré sur l’appareil",
      offline: "Travail hors ligne",
      business: "ENTREPRISE",
    },
    ht: {
      back: "Retounen sou sit la",
      saved: "Konsève sou aparèy la",
      offline: "Ap travay san entènèt",
      business: "BIZNIS",
    },
    es: {
      back: "Volver al sitio",
      saved: "Guardado en el dispositivo",
      offline: "Trabajando sin conexión",
      business: "NEGOCIO",
    },
  }[lang];
  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine);
    updateConnection();
    window.addEventListener("online", updateConnection);
    window.addEventListener("offline", updateConnection);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then((registration) => registration.update())
        .catch(() => {});
    }
    return () => {
      window.removeEventListener("online", updateConnection);
      window.removeEventListener("offline", updateConnection);
    };
  }, []);
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => {
    const raw = localStorage.getItem("novatek-demo");
    if (raw)
      try {
        const d = JSON.parse(raw);
        if (d.lang) setLang(d.lang);
        if (d.owner) setOwner(d.owner);
        if (d.business) setBusiness(d.business);
        if (d.businessType) setBusinessType(d.businessType);
        if (d.currency) setCurrency(d.currency);
        if (d.exchangeRate) setExchangeRate(Number(d.exchangeRate));
        if (d.customers) setCustomers(d.customers);
        if (d.leads) setLeads(d.leads);
        if (d.interactions) setInteractions(d.interactions);
        if (d.catalog) setCatalog(d.catalog);
        if (d.invoices) setInvoices(d.invoices);
        if (d.quotes) setQuotes(d.quotes);
        if (d.orders) setOrders(d.orders);
        if (d.expenses) setExpenses(d.expenses);
      } catch {}
  }, []);
  useEffect(
    () =>
      localStorage.setItem(
        "novatek-demo",
        JSON.stringify({
          lang,
          owner,
          business,
          businessType,
          currency,
          exchangeRate,
          customers,
          leads,
          interactions,
          catalog,
          invoices,
          quotes,
          orders,
          expenses,
        }),
      ),
    [
      lang,
      owner,
      business,
      businessType,
      currency,
      exchangeRate,
      customers,
      leads,
      interactions,
      catalog,
      invoices,
      quotes,
      orders,
      expenses,
    ],
  );
  useEffect(() => {
    const ctx = (document as any).modelContext;
    if (!ctx?.registerTool) return;
    const life = new AbortController(),
      reg = (x: any) =>
        Promise.resolve(ctx.registerTool(x, { signal: life.signal })).catch(
          () => {},
        );
    reg({
      name: "get_business_snapshot",
      title: "Get business snapshot",
      description: "Read current NovaTek demo business totals.",
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      annotations: { readOnlyHint: true },
      execute: () => ({
        salesToday: 1240,
        outstanding: invoices
          .filter((x) => x.status !== "Paid")
          .reduce((a, b) => a + b.amount, 0),
        openOrders: orders.length,
        customers: customers.length,
      }),
    });
    reg({
      name: "add_customer",
      title: "Add customer",
      description: "Add a customer to the current demo business.",
      inputSchema: {
        type: "object",
        properties: {
          name: { type: "string" },
          phone: { type: "string" },
          email: { type: "string" },
        },
        required: ["name"],
        additionalProperties: false,
      },
      annotations: { readOnlyHint: false },
      execute: (x: any) => {
        if (!x?.name?.trim()) throw Error("Customer name is required");
        const item = {
          id: Date.now(),
          name: x.name.trim(),
          phone: x.phone || "",
          email: x.email || "",
          balance: 0,
          activity: "New customer",
        };
        setCustomers((v) => [item, ...v]);
        return { id: item.id, name: item.name };
      },
    });
    return () => life.abort();
  }, [customers.length, invoices, orders.length]);
  const enter = () => {
      setStage("app");
      setView("home");
      toast.success("Your demo workspace is ready");
    },
    open = (m: Modal) => {
      setForm({});
      setModal(m);
    };
  const beginSetup = () => {
    setOwner("");
    setBusiness("");
    setBusinessType("Professional service");
    setCurrency("USD");
    setExchangeRate(132);
    setStage("setup");
  };
  const useSample = () => {
    setOwner("Demo User");
    setBusiness("Caribbean Office & Services");
    setBusinessType("Professional service");
    setCurrency("USD");
    enter();
  };
  const reset = () => {
    localStorage.removeItem("novatek-demo");
    setOwner("");
    setBusiness("");
    setBusinessType("Professional service");
    setCurrency("USD");
    setCustomers(customers0);
    setLeads([]);
    setInteractions([]);
    setCatalog(catalog0);
    setInvoices(invoices0);
    setQuotes(quotes0);
    setOrders(orders0);
    setExpenses(expenses0);
    setStage("welcome");
  };
  if (stage === "welcome")
    return <Welcome lang={lang} setLang={setLang} setup={beginSetup} />;
  if (stage === "setup")
    return (
      <Setup
        lang={lang}
        setLang={setLang}
        owner={owner}
        setOwner={setOwner}
        business={business}
        setBusiness={setBusiness}
        businessType={businessType}
        setBusinessType={setBusinessType}
        currency={currency}
        setCurrency={setCurrency}
        finish={enter}
        sample={useSample}
        back={() => setStage("welcome")}
      />
    );
  const submit = () => {
    if (modal === "customer") {
      if (!form.name) return void toast.error("Customer name is required");
      setCustomers((v) => [
        {
          id: Date.now(),
          name: form.name,
          phone: form.phone || "",
          email: form.email || "",
          company: form.company || "",
          address: form.address || "",
          social: form.social || "",
          balance: 0,
          activity: "Added just now",
        },
        ...v,
      ]);
    } else if (modal === "item") {
      if (!form.name || !form.price)
        return void toast.error("Name and price are required");
      setCatalog((v) => [
        {
          id: Date.now(),
          name: form.name,
          type: (form.type as any) || "Product",
          category: form.category || "Other",
          barcode: form.barcode || undefined,
          price: Number(form.price),
          active: true,
        },
        ...v,
      ]);
    } else if (modal === "expense")
      setExpenses((v) => [
        {
          id: Date.now(),
          category: form.category || "Other",
          description: form.description || "Business expense",
          amount: Number(form.amount || 0),
          date: "Today",
        },
        ...v,
      ]);
    else if (modal !== "team") {
      if (!form.productId)
        return void toast.error("Select a product or service");
      const list =
          modal === "invoice" ? invoices : modal === "quote" ? quotes : orders,
        prefix =
          modal === "invoice" ? "INV" : modal === "quote" ? "QUO" : "ORD",
        row = {
          id: Date.now(),
          no: `${prefix}-${1100 + list.length}`,
          customer: form.customer || customers[0].name,
          amount: Number(form.amount || 0),
          status: modal === "order" ? "New" : "Draft",
          date: "Today",
          currency: (form.documentCurrency || currency) as "USD" | "HTG",
          exchangeRate: Number(form.exchangeRate || exchangeRate),
        };
      if (modal === "invoice") setInvoices((v) => [row, ...v]);
      if (modal === "quote") setQuotes((v) => [row, ...v]);
      if (modal === "order") setOrders((v) => [row, ...v]);
    }
    toast.success(`${modal} saved`);
    setModal(null);
  };
  const ask = (preset?: string) => {
    const q = (preset || prompt).trim();
    if (!q) return;
    setPrompt("");
    const low = q.toLowerCase();
    let text =
      "I can help with that. Try asking about sales, unpaid invoices, expenses, quotes, translations, or an order update.";
    let pending: Msg["pending"];
    if (/sell|sales|vente|lavant/.test(low))
      text =
        "You sold $1,240 today from 8 orders. This week’s sales are $6,840—12% above last week.";
    else if (/owe|unpaid|impay|dwe/.test(low))
      text = `Three customers have open balances totaling ${money(customers.reduce((a, b) => a + b.balance, 0))}: Jean ($450), Paul ($275), and Carline ($120).`;
    else if (/expense|dépense|depans/.test(low))
      text = `Recorded expenses this month are ${money(expenses.reduce((a, b) => a + b.amount, 0))}. Supplies are the largest category.`;
    else if (/invoice|facture|fakti/.test(low)) {
      text =
        "I prepared a draft invoice for Jean: 2 premium desks at $220 plus $25 delivery. Total: $465. Create it?";
      pending = "invoice";
    } else if (/quote|devis|devi/.test(low)) {
      text =
        "I prepared a quote for Jean: 10 office chairs at $50 and delivery at $25. Total: $525. Create it?";
      pending = "quote";
    } else if (/message|customer update/.test(low)) {
      text =
        "Message prepared: “Hello Marie, your order #302 is ready for pickup. Please let us know what time works best.” Send this customer update?";
      pending = "message";
    } else if (/translate|kreyòl/.test(low))
      text =
        "Kreyòl: “Bonjou Marie, kòmand ou a pare. Tanpri fè nou konnen ki lè w ap vini pran li. Mèsi!”";
    setMessages((v) => [
      ...v,
      { role: "user", text: q },
      { role: "assistant", text, pending },
    ]);
    setView("assistant");
  };
  const confirm = (kind: NonNullable<Msg["pending"]>) => {
    if (kind === "invoice")
      setInvoices((v) => [
        {
          id: Date.now(),
          no: `INV-${1100 + v.length}`,
          customer: "Jean Pierre",
          amount: 465,
          status: "Draft",
          date: "Today",
        },
        ...v,
      ]);
    if (kind === "quote")
      setQuotes((v) => [
        {
          id: Date.now(),
          no: `QUO-${220 + v.length}`,
          customer: "Jean Pierre",
          amount: 525,
          status: "Draft",
          date: "Today",
        },
        ...v,
      ]);
    setMessages((v) => [
      ...v,
      {
        role: "assistant",
        text:
          kind === "message"
            ? "Customer update queued in pilot mode."
            : `${kind === "invoice" ? "Invoice" : "Quote"} created successfully as a draft.`,
      },
    ]);
    toast.success(
      kind === "message" ? "Customer update prepared" : "Document created",
    );
  };
  const ownerInitials =
    owner
      .split(" ")
      .filter(Boolean)
      .map((x) => x[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "DU";
  return (
    <div className="app-shell">
      <Toaster position="top-right" richColors />
      <aside className={`sidebar ${mobileMenu ? "open" : ""}`}>
        <div className="brand">
          <Image
            src="/novatek-logo.png"
            alt="NovaTek AI"
            width={150}
            height={65}
          />
          <button className="mobile-close" onClick={() => setMobileMenu(false)}>
            <X />
          </button>
        </div>
        <div className="business-pill">
          <span>
            <Store />
          </span>
          <div>
            <small>{shellText.business}</small>
            <strong>{business}</strong>
          </div>
          <ChevronRight />
        </div>
        <nav>
          {nav.map((n) => (
            <button
              key={n.id}
              className={view === n.id ? "active" : ""}
              onClick={() => {
                setView(n.id);
                setMobileMenu(false);
              }}
            >
              <n.icon />
              <span>{n.id === "pipeline" ? "Sales pipeline" : t[n.key as keyof typeof t]}</span>
            </button>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="avatar">{ownerInitials}</div>
          <div>
            <strong>{owner}</strong>
            <span>{role}</span>
          </div>
          <MoreHorizontal />
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="menu" onClick={() => setMobileMenu(true)}>
            <Menu />
          </button>
          <button
            className="back-website"
            onClick={() => {
              setStage("welcome");
              setMobileMenu(false);
              window.scrollTo({ top: 0 });
            }}
          >
            <ArrowLeft />
            <span>{shellText.back}</span>
          </button>
          <div className="top-title">
            <strong>
              {view === "pipeline" ? "Sales pipeline" : view === "assistant"
                ? "NovaTek AI Assistant"
                : t[
                    (nav.find((n) => n.id === view)?.key ||
                      "home") as keyof typeof t
                  ]}
            </strong>
            <span>{business}</span>
          </div>
          <div className="top-actions">
            <div className={`sync ${isOnline ? "" : "offline"}`}>
              <span /> {isOnline ? shellText.saved : shellText.offline}
            </div>
            <button aria-label="Notifications">
              <Bell />
            </button>
            <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
              <SelectTrigger className="lang-select">
                <Globe2 />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="en">English</SelectItem>
                <SelectItem value="fr">Français</SelectItem>
                <SelectItem value="ht">Kreyòl</SelectItem>
                <SelectItem value="es">Español</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </header>
        <section className="workspace">
          {view === "home" && (
            <Dashboard
              t={t}
              ask={ask}
              open={open}
              invoices={invoices}
              orders={orders}
              customers={customers}
              setView={setView}
              owner={owner}
            />
          )}{" "}
          {view === "customers" && (
            <Customers
              rows={customers}
              search={search}
              setSearch={setSearch}
              add={() => open("customer")}
              interactions={interactions}
              addInteraction={(entry) => setInteractions((items) => [entry, ...items])}
            />
          )}{" "}
          {view === "pipeline" && (
            <Pipeline leads={leads} setLeads={setLeads} customers={customers} />
          )}{" "}
          {view === "catalog" && (
            <CatalogView rows={catalog} add={() => open("item")} />
          )}{" "}
          {view === "orders" && (
            <Docs
              title={t.orders}
              subtitle="Track every order from confirmation to completion."
              rows={orders}
              add={() => open("order")}
              action="New order"
            />
          )}{" "}
          {view === "quotes" && (
            <Docs
              title={t.quotes}
              subtitle="Prepare and follow up on customer estimates."
              rows={quotes}
              add={() => open("quote")}
              action="New quote"
            />
          )}{" "}
          {view === "invoices" && (
            <Docs
              title={t.invoices}
              subtitle="Create invoices and monitor payment status."
              rows={invoices}
              add={() => open("invoice")}
              action="New invoice"
            />
          )}{" "}
          {view === "expenses" && (
            <Expenses rows={expenses} add={() => open("expense")} />
          )}{" "}
          {view === "reports" && (
            <Reports expenses={expenses} invoices={invoices} orders={orders} catalog={catalog} exchangeRate={exchangeRate} setExchangeRate={setExchangeRate} />
          )}{" "}
          {view === "team" && (
            <Team
              owner={owner}
              role={role}
              setRole={setRole}
              add={() => open("team")}
            />
          )}{" "}
          {view === "assistant" && (
            <Assistant
              messages={messages}
              prompt={prompt}
              setPrompt={setPrompt}
              ask={ask}
              confirm={confirm}
              ownerInitials={ownerInitials}
            />
          )}{" "}
          {view === "settings" && (
            <SettingsView
              lang={lang}
              setLang={setLang}
              owner={owner}
              setOwner={setOwner}
              business={business}
              setBusiness={setBusiness}
              businessType={businessType}
              setBusinessType={setBusinessType}
              currency={currency}
              setCurrency={setCurrency}
              reset={reset}
            />
          )}
        </section>
      </main>
      <button className="floating-ai" onClick={() => setView("assistant")}>
        <Sparkles />
      </button>
      <div className="mobile-nav">
        <button
          onClick={() => setView("home")}
          className={view === "home" ? "active" : ""}
        >
          <Home />
          <span>{t.home}</span>
        </button>
        <button
          onClick={() => setView("customers")}
          className={view === "customers" ? "active" : ""}
        >
          <Users />
          <span>{t.customers}</span>
        </button>
        <button onClick={() => setView("assistant")} className="ai-tab">
          <Sparkles />
        </button>
        <button
          onClick={() => setView("orders")}
          className={view === "orders" ? "active" : ""}
        >
          <ClipboardList />
          <span>{t.orders}</span>
        </button>
        <button onClick={() => setMobileMenu(true)}>
          <Menu />
          <span>More</span>
        </button>
      </div>
      <Entry
        modal={modal}
        setModal={setModal}
        form={form}
        setForm={setForm}
        submit={submit}
        customers={customers}
        currency={currency}
        exchangeRate={exchangeRate}
        setExchangeRate={setExchangeRate}
      />
    </div>
  );
}

function Welcome({
  lang,
  setLang,
  setup,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  setup: () => void;
}) {
  const t = copy[lang];
  const l = landingCopy[lang];
  const [contactOpen, setContactOpen] = useState(false);
  const [contact, setContact] = useState({
    name: "",
    business: "",
    phone: "",
    businessType: "Professional service",
    email: "",
  });
  const updateContact = (field: keyof typeof contact, value: string) =>
    setContact((current) => ({ ...current, [field]: value }));
  const sendInquiry = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const subject = `NovaTek inquiry from ${contact.name}`;
    const body = [
      `Name: ${contact.name}`,
      `Business name: ${contact.business}`,
      `Phone number: ${contact.phone}`,
      `Type of business: ${contact.businessType}`,
      `Email: ${contact.email}`,
    ].join("\n");
    const gmailUrl = `https://mail.google.com/mail/?view=cm&fs=1&to=info%40novatekbusinesssolutions.com&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    const emailWindow = window.open(gmailUrl, "_blank", "noopener,noreferrer");
    if (!emailWindow) {
      window.location.href = `mailto:info@novatekbusinesssolutions.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }
    setContactOpen(false);
  };
  const features = [
    {
      icon: Users,
      title: l.feature1,
      text: l.feature1Desc,
    },
    {
      icon: Boxes,
      title: l.feature2,
      text: l.feature2Desc,
    },
    {
      icon: FileText,
      title: l.feature3,
      text: l.feature3Desc,
    },
    {
      icon: Sparkles,
      title: l.feature4,
      text: l.feature4Desc,
    },
    {
      icon: ReceiptText,
      title: l.feature5,
      text: l.feature5Desc,
    },
    {
      icon: MessageCircle,
      title: l.feature6,
      text: l.feature6Desc,
    },
    {
      icon: Users,
      title: l.feature7,
      text: l.feature7Desc,
    },
    {
      icon: BarChart3,
      title: l.feature8,
      text: l.feature8Desc,
    },
  ];
  return (
    <main className="landing">
      <header className="landing-nav">
        <Image
          src="/novatek-logo.png"
          alt="NovaTek AI"
          width={185}
          height={82}
        />
        <nav aria-label="Landing page navigation">
          <a href="#features">{l.featuresNav}</a>
          <a href="#how-it-works">{l.howNav}</a>
          <a href="#contact">{l.contactNav}</a>
        </nav>
        <div className="landing-nav-actions">
          <Select value={lang} onValueChange={(v) => setLang(v as Lang)}>
            <SelectTrigger className="welcome-lang" aria-label="Language">
              <Languages />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="en">English</SelectItem>
              <SelectItem value="fr">Français</SelectItem>
              <SelectItem value="ht">Kreyòl</SelectItem>
              <SelectItem value="es">Español</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={setup} className="nav-demo">
            {l.tryDemo}
          </Button>
        </div>
      </header>

      <section className="landing-hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <Sparkles /> {l.eyebrow}
          </div>
          <h1>
            {l.heroLead}
            <br />
            <span>{l.heroAccent}</span>
          </h1>
          <p>{l.heroDesc}</p>
          <div className="welcome-actions">
            <Button onClick={setup} className="primary-big">
              {l.explore} <ArrowRight />
            </Button>
            <a className="call-button" href="tel:+18665762808">
              <Phone /> {l.call}
            </a>
          </div>
          <div className="hero-notes">
            <span>
              <CheckCircle2 /> {l.noAccount}
            </span>
            <span>
              <CheckCircle2 /> {l.phoneDesktop}
            </span>
          </div>
        </div>
        <div className="product-stage" aria-label="NovaTek AI product preview">
          <div className="stage-top">
            <span className="stage-brand">
              <i>
                <Sparkles />
              </i>
              <b>NovaTek AI</b>
            </span>
            <span className="live-pill">{l.liveWorkspace}</span>
          </div>
          <div className="stage-body">
            <div className="mini-sidebar">
              <span className="active">
                <Home /> {l.overview}
              </span>
              <span>
                <Users /> {l.customers}
              </span>
              <span>
                <Boxes /> {l.catalog}
              </span>
              <span>
                <ClipboardList /> {l.orders}
              </span>
              <span>
                <FileText /> {l.quotes}
              </span>
              <span>
                <ReceiptText /> {l.invoices}
              </span>
              <span>
                <WalletCards /> {l.expenses}
              </span>
              <span>
                <BarChart3 /> {l.reports}
              </span>
              <span>
                <Bot /> {l.aiAssistant}
              </span>
              <span>
                <WalletCards /> {l.accounting}
              </span>
              <span>
                <MessageCircle /> {l.clientFollowUp}
              </span>
              <span>
                <ShieldCheck /> {l.teamRoles}
              </span>
            </div>
            <div className="mini-dashboard">
              <small>{l.goodMorning}</small>
              <h2>{l.atGlance}</h2>
              <div className="mini-stats">
                <article>
                  <span>{l.todaySales}</span>
                  <b>$1,240</b>
                  <em>+12%</em>
                </article>
                <article>
                  <span>{l.openOrders}</span>
                  <b>3</b>
                  <em>{l.ready}</em>
                </article>
              </div>
              <div className="mini-ai">
                <div>
                  <i>
                    <Sparkles />
                  </i>
                  <span>
                    <b>{l.ask}</b>
                    <small>{l.owe}</small>
                  </span>
                </div>
                <ArrowRight />
              </div>
              <div className="mini-activity">
                <span>
                  <i>JP</i>
                  <b>
                    Jean Pierre<small>{l.invoiceSent}</small>
                  </b>
                  <strong>$450</strong>
                </span>
                <span>
                  <i>MJ</i>
                  <b>
                    Marie Joseph<small>{l.orderReady}</small>
                  </b>
                  <strong>$625</strong>
                </span>
              </div>
            </div>
          </div>
          <div className="floating-result">
            <Check /> {l.quoteReady}
          </div>
        </div>
      </section>

      <section className="offline-promise" aria-label="Offline capability">
        <div className="offline-icon">
          <WifiOff />
        </div>
        <div>
          <span>{l.offlineKicker}</span>
          <h2>{l.offlineTitle}</h2>
          <p>{l.offlineBody}</p>
          <small>{l.offlineNote}</small>
        </div>
        <button onClick={setup}>
          {l.tryBusiness} <ArrowRight />
        </button>
      </section>

      <section className="feature-section" id="features">
        <div className="section-heading">
          <span>{l.featureKicker}</span>
          <h2>{l.featureTitle}</h2>
          <p>{l.featureDesc}</p>
        </div>
        <div className="feature-grid">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title}>
              <i>
                <Icon />
              </i>
              <h3>{title}</h3>
              <p>{text}</p>
              <button onClick={setup}>
                {l.seeAction} <ArrowRight />
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="steps-section" id="how-it-works">
        <div className="steps-copy">
          <span>{l.stepsKicker}</span>
          <h2>{l.stepsTitle}</h2>
          <p>{l.stepsDesc}</p>
          <div className="language-row">
            <b>Kreyòl</b>
            <b>Français</b>
            <b>English</b>
            <b>Español</b>
          </div>
        </div>
        <ol>
          <li>
            <span>01</span>
            <div>
              <h3>{l.addBusiness}</h3>
              <p>{l.addBusinessDesc}</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <h3>{l.chooseTask}</h3>
              <p>{l.chooseTaskDesc}</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <h3>{l.letHelp}</h3>
              <p>{l.letHelpDesc}</p>
            </div>
          </li>
        </ol>
      </section>

      <section className="contact-cta" id="contact">
        <div>
          <span>NOVATEK BUSINESS SOLUTIONS</span>
          <h2>{l.contactTitle}</h2>
          <p>{l.contactDesc}</p>
        </div>
        <div className="contact-actions">
          <Button onClick={setup} className="contact-primary">
            {t.create}
            <ArrowRight />
          </Button>
          <button
            className="email-form-button"
            onClick={() => setContactOpen(true)}
          >
            <Mail /> {l.emailUs}
          </button>
        </div>
      </section>

      <footer className="landing-footer">
        <Image
          src="/novatek-logo.png"
          alt="NovaTek AI"
          width={155}
          height={68}
        />
        <p>{l.footerTagline}</p>
        <div>
          <a href="tel:+18665762808">
            <Phone /> 866-576-2808
          </a>
          <button className="footer-email" onClick={() => setContactOpen(true)}>
            <Mail /> info@novatekbusinesssolutions.com
          </button>
          <span>
            <MapPin /> {l.location}
          </span>
        </div>
      </footer>
      <Dialog open={contactOpen} onOpenChange={setContactOpen}>
        <DialogContent className="contact-dialog">
          <DialogHeader>
            <DialogTitle>{l.formTitle}</DialogTitle>
          </DialogHeader>
          <p className="contact-form-intro">{l.formIntro}</p>
          <form className="contact-form" onSubmit={sendInquiry}>
            <label>
              {l.yourName}
              <input
                required
                autoComplete="name"
                value={contact.name}
                onChange={(e) => updateContact("name", e.target.value)}
                placeholder={l.fullName}
              />
            </label>
            <label>
              {l.businessName}
              <input
                required
                autoComplete="organization"
                value={contact.business}
                onChange={(e) => updateContact("business", e.target.value)}
                placeholder={l.businessName}
              />
            </label>
            <label>
              {l.phone}
              <input
                required
                type="tel"
                autoComplete="tel"
                value={contact.phone}
                onChange={(e) => updateContact("phone", e.target.value)}
                placeholder="(954) 555-0123"
              />
            </label>
            <label>
              {l.businessType}
              <select
                value={contact.businessType}
                onChange={(e) => updateContact("businessType", e.target.value)}
              >
                {businessTypes[lang].map((type) => (
                  <option key={type.value} value={type.value}>
                    {type.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {l.email}
              <input
                required
                type="email"
                autoComplete="email"
                value={contact.email}
                onChange={(e) => updateContact("email", e.target.value)}
                placeholder="you@business.com"
              />
            </label>
            <div className="contact-form-actions">
              <Button
                type="button"
                variant="outline"
                onClick={() => setContactOpen(false)}
              >
                {l.cancel}
              </Button>
              <Button type="submit">
                <Send /> {l.send}
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </main>
  );
}
function Setup({
  lang,
  setLang,
  owner,
  setOwner,
  business,
  setBusiness,
  businessType,
  setBusinessType,
  currency,
  setCurrency,
  finish,
  sample,
  back,
}: {
  lang: Lang;
  setLang: (l: Lang) => void;
  owner: string;
  setOwner: (v: string) => void;
  business: string;
  setBusiness: (v: string) => void;
  businessType: string;
  setBusinessType: (v: string) => void;
  currency: string;
  setCurrency: (v: string) => void;
  finish: () => void;
  sample: () => void;
  back: () => void;
}) {
  const l = landingCopy[lang];
  return (
    <main className="setup">
      <div className="setup-card">
        <button className="back-link" onClick={back}>
          <ArrowLeft /> {l.back}
        </button>
        <Image
          src="/novatek-logo.png"
          alt="NovaTek AI"
          width={170}
          height={75}
        />
        <div className="steps">
          <span className="done">1</span>
          <i />
          <span className="done">2</span>
          <i />
          <span>3</span>
        </div>
        <div>
          <small>{l.personalize}</small>
          <h1>{l.setupTitle}</h1>
          <p>{l.setupDesc}</p>
        </div>
        <label>
          {l.yourName}
          <input
            value={owner}
            onChange={(e) => setOwner(e.target.value)}
            placeholder={l.nameExample}
            autoComplete="name"
          />
        </label>
        <label>
          {l.businessName}
          <input
            value={business}
            onChange={(e) => setBusiness(e.target.value)}
            placeholder={l.businessExample}
          />
        </label>
        <label>
          {l.businessType}
          <select
            value={businessType}
            onChange={(e) => setBusinessType(e.target.value)}
          >
            {businessTypes[lang].map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          {l.primaryLanguage}
          <select
            value={lang}
            onChange={(e) => setLang(e.target.value as Lang)}
          >
            <option value="ht">Kreyòl</option>
            <option value="fr">Français</option>
            <option value="en">English</option>
            <option value="es">Español</option>
          </select>
        </label>
        <label>
          {l.currency}
          <select
            value={currency}
            onChange={(e) => setCurrency(e.target.value)}
          >
            <option value="USD">USD — US Dollar</option>
            <option value="HTG">HTG — Haitian Gourde</option>
          </select>
        </label>
        <div className="setup-actions">
          <Button
            className="primary-big"
            onClick={finish}
            disabled={!owner.trim() || !business.trim()}
          >
            {l.openWorkspace} <ArrowRight />
          </Button>
          <button className="sample-demo" onClick={sample}>
            {l.useSample}
          </button>
        </div>
        <p className="privacy-note">
          <ShieldCheck /> {l.privacy}
        </p>
      </div>
    </main>
  );
}
function Dashboard({
  t,
  ask,
  open,
  invoices,
  orders,
  customers,
  setView,
  owner,
}: any) {
  const stats = [
    { label: t.today, value: "$1,240", change: "+12%", icon: TrendingUp },
    {
      label: t.outstanding,
      value: money(
        invoices
          .filter((x: DocRow) => x.status !== "Paid")
          .reduce((a: number, b: DocRow) => a + b.amount, 0),
      ),
      change: "3 due",
      icon: ReceiptText,
    },
    {
      label: t.open,
      value: String(orders.length),
      change: "1 ready",
      icon: ClipboardList,
    },
    {
      label: t.customers,
      value: String(customers.length),
      change: "+1 this week",
      icon: Users,
    },
  ];
  return (
    <>
      <div className="page-heading">
        <div>
          <p>FRIDAY, SEPTEMBER 11</p>
          <h1>
            {t.greeting}, {owner.split(" ")[0]}
          </h1>
          <span>Here’s what’s happening with your business.</span>
        </div>
        <Button onClick={() => setView("assistant")} className="ask-top">
          <Sparkles />
          {t.ask}
        </Button>
      </div>
      <div className="stats">
        {stats.map((s: any) => (
          <article key={s.label}>
            <div>
              <span>{s.label}</span>
              <strong>{s.value}</strong>
              <small>{s.change}</small>
            </div>
            <i>
              <s.icon />
            </i>
          </article>
        ))}
      </div>
      <div className="dashboard-grid">
        <section className="ai-panel">
          <div className="ai-panel-head">
            <div className="ai-orb">
              <Sparkles />
            </div>
            <div>
              <h2>{t.ask}</h2>
              <p>Your business assistant is ready.</p>
            </div>
            <span className="online">Online</span>
          </div>
          <div className="prompt-row">
            <input
              placeholder="Ask about sales, invoices, customers…"
              onKeyDown={(e) => e.key === "Enter" && ask(e.currentTarget.value)}
            />
            <button
              onClick={(e) =>
                ask(
                  (e.currentTarget.previousElementSibling as HTMLInputElement)
                    .value,
                )
              }
            >
              <Send />
            </button>
          </div>
          <div className="chips">
            <button onClick={() => ask("How much did I sell this week?")}>
              How much did I sell?
            </button>
            <button onClick={() => ask("Show me unpaid invoices")}>
              Who owes me money?
            </button>
            <button onClick={() => ask("Create a quote for Jean")}>
              Create a quote
            </button>
          </div>
        </section>
        <section className="quick-card">
          <h2>{t.quick}</h2>
          <div>
            <button onClick={() => open("order")}>
              <i>
                <Package />
              </i>
              <span>{t.newSale}</span>
            </button>
            <button onClick={() => open("quote")}>
              <i>
                <FileText />
              </i>
              <span>{t.newQuote}</span>
            </button>
            <button onClick={() => open("invoice")}>
              <i>
                <ReceiptText />
              </i>
              <span>{t.newInvoice}</span>
            </button>
            <button onClick={() => open("customer")}>
              <i>
                <Users />
              </i>
              <span>{t.addCustomer}</span>
            </button>
          </div>
        </section>
      </div>
      <section className="activity">
        <Head title={t.recent} subtitle="Your latest business activity" />
        <>
          {invoices.slice(0, 4).map((r: DocRow) => (
            <div className="activity-row" key={r.no}>
              <i>
                <ReceiptText />
              </i>
              <div>
                <strong>
                  {r.no} · {r.customer}
                </strong>
                <span>{r.date}</span>
              </div>
              <b>{money(r.amount)}</b>
              <span className={sc(r.status)}>{r.status}</span>
            </div>
          ))}
        </>
      </section>
    </>
  );
}
function Head({
  title,
  subtitle,
  action,
  onClick,
}: {
  title: string;
  subtitle: string;
  action?: string;
  onClick?: () => void;
}) {
  return (
    <div className="section-title main-title">
      <div>
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
      {action && (
        <Button onClick={onClick}>
          <Plus />
          {action}
        </Button>
      )}
    </div>
  );
}
function Customers({
  rows,
  search,
  setSearch,
  add,
  interactions,
  addInteraction,
}: {
  rows: Customer[];
  search: string;
  setSearch: (v: string) => void;
  add: () => void;
  interactions: Interaction[];
  addInteraction: (entry: Interaction) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const [kind, setKind] = useState("Call");
  const contact = rows.find((r) => r.id === selected);
  const filtered = rows.filter(
    (r) =>
      r.name.toLowerCase().includes(search.toLowerCase()) ||
      r.phone.includes(search),
  );
  return (
    <>
      <Head
        title="Customers"
        subtitle={`${rows.length} customers in your business`}
        action="Add customer"
        onClick={add}
      />
      <div className="toolbar">
        <div className="search">
          <Search />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search customers…"
          />
        </div>
        <Tabs defaultValue="all">
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="balance">Has balance</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      <div className="data-card">
        <div className="table-head customer-cols">
          <span>Customer</span>
          <span>Contact</span>
          <span>Outstanding</span>
          <span>Recent activity</span>
          <span />
        </div>
        {filtered.map((r) => (
          <div className="table-row customer-cols" key={r.id}>
            <div className="person">
              <i>
                {r.name
                  .split(" ")
                  .map((x) => x[0])
                  .join("")}
              </i>
              <strong>{r.name}</strong>
            </div>
            <div>
              <strong>{r.phone}</strong>
              <span>{r.email}</span>
            </div>
            <b>{r.balance ? money(r.balance) : "—"}</b>
            <span>{r.activity}</span>
            <button aria-label={`Open ${r.name} history`} onClick={() => setSelected(r.id)}>
              <ChevronRight />
            </button>
          </div>
        ))}
      </div>
      <Dialog open={!!contact} onOpenChange={(open) => { if (!open) setSelected(null); }}>
        <DialogContent className="crm-dialog">
          <DialogHeader><DialogTitle>{contact?.name}</DialogTitle></DialogHeader>
          {contact && <>
            <div className="crm-details">
              <p><strong>Company</strong><span>{contact.company || "—"}</span></p>
              <p><strong>Phone</strong><span>{contact.phone || "—"}</span></p>
              <p><strong>Email</strong><span>{contact.email || "—"}</span></p>
              <p><strong>Address</strong><span>{contact.address || "—"}</span></p>
              <p><strong>Social profile</strong><span>{contact.social || "—"}</span></p>
            </div>
            <div className="crm-actions">
              {contact.email && <a className="crm-link" href={`mailto:${contact.email}?subject=${encodeURIComponent(`Following up with ${contact.name}`)}`}>Compose email</a>}
              {contact.phone && <a className="crm-link" href={`tel:${contact.phone}`}>Call</a>}
            </div>
            <h3>Interaction history</h3>
            <div className="crm-history">
              {interactions.filter((item) => item.contactId === contact.id).map((item) => <article key={item.id}><strong>{item.type} · {item.date}</strong><p>{item.note}</p></article>)}
              {!interactions.some((item) => item.contactId === contact.id) && <p>No interactions recorded yet.</p>}
            </div>
            <form className="crm-note" onSubmit={(event) => {
              event.preventDefault();
              if (!note.trim()) return;
              addInteraction({ id: Date.now(), contactId: contact.id, type: kind, note: note.trim(), date: new Date().toLocaleDateString() });
              setNote(""); toast.success("Interaction recorded");
            }}>
              <label>Record an interaction<select value={kind} onChange={(event) => setKind(event.target.value)}><option>Call</option><option>Email</option><option>Meeting</option><option>Note</option></select></label>
              <textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="What happened? Add the next step if needed." required />
              <Button type="submit">Save interaction</Button>
            </form>
          </>}
        </DialogContent>
      </Dialog>
    </>
  );
}
const leadStages = ["New lead", "Qualified", "Proposal", "Negotiation", "Won", "Lost"];
const leadOdds: Record<string, number> = { "New lead": .1, Qualified: .3, Proposal: .6, Negotiation: .8, Won: 1, Lost: 0 };
function Pipeline({ leads, setLeads, customers }: { leads: Lead[]; setLeads: (value: Lead[] | ((old: Lead[]) => Lead[])) => void; customers: Customer[] }) {
  const [name, setName] = useState("");
  const [company, setCompany] = useState("");
  const [value, setValue] = useState("");
  const [contactId, setContactId] = useState("");
  const [filter, setFilter] = useState("All stages");
  const open = leads.filter((item) => item.stage !== "Lost" && item.stage !== "Won");
  const weighted = leads.reduce((sum, item) => sum + item.value * leadOdds[item.stage], 0);
  return <div className="crm-pipeline">
    <Head title="Sales pipeline" subtitle="Score leads, move deals through your stages, and forecast sales." />
    <div className="crm-metrics"><article><span>Open opportunities</span><strong>{open.length}</strong></article><article><span>Open pipeline value</span><strong>{money(open.reduce((sum, item) => sum + item.value, 0))}</strong></article><article><span>Weighted forecast</span><strong>{money(weighted)}</strong></article></div>
    <form className="crm-lead-form" onSubmit={(event) => {
      event.preventDefault();
      if (!name.trim() || !Number.isFinite(Number(value)) || Number(value) <= 0) return;
      setLeads((old) => [{ id: Date.now(), name: name.trim(), company: company.trim(), value: Number(value), stage: "New lead", score: 25, contactId: contactId ? Number(contactId) : undefined }, ...old]);
      setName(""); setCompany(""); setValue(""); setContactId(""); toast.success("Lead added");
    }}>
      <h3>Add a lead</h3>
      <input required aria-label="Lead name" placeholder="Lead name" value={name} onChange={(event) => setName(event.target.value)} />
      <input aria-label="Company" placeholder="Company" value={company} onChange={(event) => setCompany(event.target.value)} />
      <input required aria-label="Estimated deal value" type="number" min="1" step="0.01" placeholder="Estimated value ($)" value={value} onChange={(event) => setValue(event.target.value)} />
      <select aria-label="Link contact" value={contactId} onChange={(event) => setContactId(event.target.value)}><option value="">No linked contact</option>{customers.map((customer) => <option value={customer.id} key={customer.id}>{customer.name}</option>)}</select>
      <Button type="submit"><Plus /> Add lead</Button>
    </form>
    <div className="crm-filter"><label>Stage <select value={filter} onChange={(event) => setFilter(event.target.value)}><option>All stages</option>{leadStages.map((stage) => <option key={stage}>{stage}</option>)}</select></label></div>
    <div className="crm-leads">{leads.filter((item) => filter === "All stages" || item.stage === filter).map((item) => <article key={item.id}>
      <div><strong>{item.name}</strong><span>{item.company || customers.find((c) => c.id === item.contactId)?.name || "No company"}</span></div>
      <strong>{money(item.value)}</strong>
      <label>Score <select aria-label={`Score for ${item.name}`} value={item.score} onChange={(event) => setLeads((old) => old.map((lead) => lead.id === item.id ? { ...lead, score: Number(event.target.value) } : lead))}>{[0,25,50,75,100].map((score) => <option key={score} value={score}>{score}</option>)}</select></label>
      <label>Stage <select aria-label={`Stage for ${item.name}`} value={item.stage} onChange={(event) => setLeads((old) => old.map((lead) => lead.id === item.id ? { ...lead, stage: event.target.value } : lead))}>{leadStages.map((stage) => <option key={stage}>{stage}</option>)}</select></label>
    </article>)}{!leads.length && <p className="crm-empty">Add your first lead to start tracking the pipeline.</p>}</div>
    <p className="crm-hint">Forecast uses stage probabilities: 10% new, 30% qualified, 60% proposal, 80% negotiation, 100% won.</p>
  </div>;
}
function CatalogView({ rows, add }: { rows: Catalog[]; add: () => void }) {
  return (
    <>
      <Head
        title="Products & Services"
        subtitle="Scan barcodes or add services, then select them in quotes, invoices, and orders."
        action="Scan or add item"
        onClick={add}
      />
      <div className="catalog-grid">
        {rows.map((r) => (
          <article key={r.id}>
            <div className="product-icon">
              {r.type === "Product" ? <Package /> : <Zap />}
            </div>
            <span className="type">
              {r.type} · {r.category}
            </span>
            <h3>{r.name}</h3>
            <strong>{money(r.price)}</strong>
            {r.barcode && (
              <small className="barcode-label">
                <ScanBarcode />
                {r.barcode}
              </small>
            )}
            <div>
              <span className="status good">Active</span>
              <button>
                <MoreHorizontal />
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
function Docs({
  title,
  subtitle,
  rows,
  add,
  action,
}: {
  title: string;
  subtitle: string;
  rows: DocRow[];
  add: () => void;
  action: string;
}) {
  return (
    <>
      <Head title={title} subtitle={subtitle} action={action} onClick={add} />
      <div className="summary-strip">
        <div>
          <FileText />
          <span>
            Total value
            <strong>{money(rows.reduce((a, b) => a + b.amount, 0))}</strong>
          </span>
        </div>
        <div>
          <ClipboardList />
          <span>
            Open items
            <strong>
              {
                rows.filter(
                  (r) => !["Paid", "Completed", "Cancelled"].includes(r.status),
                ).length
              }
            </strong>
          </span>
        </div>
        <div>
          <Check />
          <span>
            Completed
            <strong>
              {
                rows.filter((r) =>
                  ["Paid", "Completed", "Accepted"].includes(r.status),
                ).length
              }
            </strong>
          </span>
        </div>
      </div>
      <div className="data-card">
        <div className="table-head document-cols">
          <span>Number</span>
          <span>Customer</span>
          <span>Date</span>
          <span>Amount</span>
          <span>Status</span>
          <span />
        </div>
        {rows.map((r) => (
          <div className="table-row document-cols" key={r.id}>
            <strong>{r.no}</strong>
            <span>{r.customer}</span>
            <span>{r.date}</span>
            <b>{currencyMoney(r.amount, r.currency || "USD")}</b>
            <span className={sc(r.status)}>{r.status}</span>
            <button>
              <ChevronRight />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
function Expenses({ rows, add }: { rows: Expense[]; add: () => void }) {
  return (
    <>
      <Head
        title="Expenses"
        subtitle="Record basic business costs for practical reporting."
        action="Record expense"
        onClick={add}
      />
      <div className="expense-total">
        <WalletCards />
        <div>
          <span>Expenses this month</span>
          <strong>{money(rows.reduce((a, b) => a + b.amount, 0))}</strong>
          <small>For management estimates—not formal accounting.</small>
        </div>
      </div>
      <div className="data-card">
        {rows.map((r) => (
          <div className="table-row expense-cols" key={r.id}>
            <i>
              <ReceiptText />
            </i>
            <div>
              <strong>{r.description}</strong>
              <span>{r.category}</span>
            </div>
            <span>{r.date}</span>
            <b>{money(r.amount)}</b>
            <button>
              <MoreHorizontal />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
function Reports({ expenses, invoices, orders, catalog, exchangeRate, setExchangeRate }: { expenses: Expense[]; invoices: DocRow[]; orders: DocRow[]; catalog: Catalog[]; exchangeRate: number; setExchangeRate: (rate: number) => void }) {
  const [selected, setSelected] = useState("Income Statement (Profit & Loss)");
  const [period, setPeriod] = useState("This month");
  const [reportCurrency, setReportCurrency] = useState<"USD" | "HTG">("USD");
  const toUsd = (row: DocRow) => row.currency === "HTG" ? row.amount / (row.exchangeRate || exchangeRate) : row.amount;
  const fmt = (amount: number) => currencyMoney(reportCurrency === "HTG" ? amount * exchangeRate : amount, reportCurrency);
  const revenue = invoices.reduce((sum, row) => sum + toUsd(row), 0);
  const paid = invoices.filter((row) => row.status === "Paid").reduce((sum, row) => sum + toUsd(row), 0);
  const expenseTotal = expenses.reduce((sum, row) => sum + row.amount, 0);
  const inventory = catalog.filter((item) => item.type === "Product" && item.active).reduce((sum, item) => sum + item.price * 5, 0);
  const receivables = Math.max(0, revenue - paid);
  const netIncome = revenue - expenseTotal;
  const reportGroups = [
    { title: "Core financial statements", items: ["Balance Sheet", "Income Statement (Profit & Loss)", "Cash Flow Statement"] },
    { title: "Required & standard statements", items: ["Statement of Changes in Equity", "Notes to the Financial Statements"] },
    { title: "Management & operations", items: ["Budget vs. Actual", "Department / Cost Center", "KPI Dashboard", "Sales & Revenue", "Cost Analysis & COGS", "Accounts Receivable Aging", "Accounts Payable Aging", "Inventory Valuation", "13-Week Cash Forecast", "Payroll & Headcount Costs"] },
    { title: "Budgeting & planning", items: ["Annual Budget", "Rolling Forecast", "Capital Expenditure Plan", "Sales Forecast"] },
  ];
  const lines: Record<string, [string, number][]> = {
    "Income Statement (Profit & Loss)": [["Revenue", revenue], ["Operating expenses", -expenseTotal], ["Net income", netIncome]],
    "Balance Sheet": [["Cash and cash equivalents", paid - expenseTotal], ["Accounts receivable", receivables], ["Inventory", inventory], ["Total assets", paid - expenseTotal + receivables + inventory], ["Liabilities", 0], ["Owner's equity", paid - expenseTotal + receivables + inventory]],
    "Cash Flow Statement": [["Operating cash inflows", paid], ["Operating cash outflows", -expenseTotal], ["Investing cash flows", 0], ["Financing cash flows", 0], ["Net change in cash", paid - expenseTotal]],
    "Statement of Changes in Equity": [["Opening equity", 0], ["Net income", netIncome], ["Owner contributions / distributions", 0], ["Closing equity", netIncome]],
    "Accounts Receivable Aging": [["Current", receivables * .55], ["1–30 days", receivables * .25], ["31–60 days", receivables * .12], ["61+ days", receivables * .08], ["Total receivables", receivables]],
    "Inventory Valuation": [["Products on hand (estimated)", inventory], ["Estimated COGS", revenue * .35], ["Estimated gross margin", revenue * .65]],
    "Sales & Revenue": [["Invoice revenue", revenue], ["Order pipeline", orders.reduce((s, r) => s + toUsd(r), 0)], ["Average invoice", invoices.length ? revenue / invoices.length : 0]],
  };
  const currentLines = lines[selected] || [["Recorded revenue", revenue], ["Recorded expenses", expenseTotal], ["Projected / unclassified amount", Math.max(0, netIncome)]];
  return (
    <>
      <Head
        title="Reports"
        subtitle="Generate financial statements, management reports, budgets, and forecasts automatically."
      />
      <div className="report-toolbar">
        <label>Period<select value={period} onChange={(e) => setPeriod(e.target.value)}><option>This month</option><option>This quarter</option><option>This year</option><option>Custom period</option></select></label>
        <label>Report currency<select value={reportCurrency} onChange={(e) => setReportCurrency(e.target.value as "USD" | "HTG")}><option value="USD">US Dollar (USD)</option><option value="HTG">Haitian Gourde (HTG)</option></select></label>
        <label>Exchange rate<span className="rate-input"><b>1 USD =</b><input type="number" min="1" step="0.01" value={exchangeRate} onChange={(e) => setExchangeRate(Number(e.target.value) || 1)} /><b>HTG</b></span></label>
      </div>
      <div className="financial-workspace">
        <aside className="report-library">
          {reportGroups.map((group) => <section key={group.title}><h3>{group.title}</h3>{group.items.map((item) => <button key={item} className={selected === item ? "active" : ""} onClick={() => setSelected(item)}><FileText />{item}<ChevronRight /></button>)}</section>)}
        </aside>
        <section className="generated-report">
          <div className="report-heading"><div><small>Automatically generated · {period}</small><h2>{selected}</h2><p>Based on records currently saved in NovaTek.</p></div><button onClick={() => window.print()}><FileText /> Print / Save PDF</button></div>
          <div className="report-kpis"><article><span>Revenue</span><strong>{fmt(revenue)}</strong></article><article><span>Expenses</span><strong>{fmt(expenseTotal)}</strong></article><article><span>Net income</span><strong>{fmt(netIncome)}</strong></article></div>
          <div className="statement-table"><div className="statement-row header"><span>Account / line item</span><b>{reportCurrency}</b></div>{currentLines.map(([label, value], index) => <div className={`statement-row ${index === currentLines.length - 1 ? "total" : ""}`} key={label}><span>{label}</span><b>{fmt(value)}</b></div>)}</div>
          <div className="report-note"><ShieldCheck /><div><strong>Accounting note</strong><span>Reports update as transactions are recorded. Forecasts, COGS, inventory quantities, payroll, liabilities, equity, departments, and budgets use available records and estimates until their detailed accounts are entered. Review formal statements with your accountant.</span></div></div>
        </section>
      </div>
    </>
  );
}
function Team({
  owner,
  role,
  setRole,
  add,
}: {
  owner: string;
  role: string;
  setRole: (v: string) => void;
  add: () => void;
}) {
  const people = [
    { name: owner, role: "Owner", access: "Full access" },
    { name: "Nadia Charles", role: "Manager", access: "Operations & reports" },
    {
      name: "Frantz Louis",
      role: "Employee",
      access: "Customers, orders & quotes",
    },
  ];
  return (
    <>
      <Head
        title="Employees & Access"
        subtitle="Control who can see and change business information."
        action="Invite employee"
        onClick={add}
      />
      <div className="role-demo">
        <ShieldCheck />
        <div>
          <strong>Test role permissions</strong>
          <span>Preview the workspace as a different role.</span>
        </div>
        <Select value={role} onValueChange={setRole}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="Owner">Owner</SelectItem>
            <SelectItem value="Manager">Manager</SelectItem>
            <SelectItem value="Employee">Employee</SelectItem>
          </SelectContent>
        </Select>
      </div>
      <div className="data-card">
        {people.map((p) => (
          <div className="team-row" key={p.name}>
            <div className="avatar">
              {p.name
                .split(" ")
                .map((x) => x[0])
                .slice(0, 2)
                .join("")}
            </div>
            <div>
              <strong>{p.name}</strong>
              <span>{p.access}</span>
            </div>
            <span className="role-badge">{p.role}</span>
            <button>
              <MoreHorizontal />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
function Assistant({
  messages,
  prompt,
  setPrompt,
  ask,
  confirm,
  ownerInitials,
}: {
  messages: Msg[];
  prompt: string;
  setPrompt: (v: string) => void;
  ask: (v?: string) => void;
  confirm: (k: any) => void;
  ownerInitials: string;
}) {
  return (
    <div className="assistant-page">
      <div className="assistant-intro">
        <div className="ai-orb">
          <Sparkles />
        </div>
        <div>
          <h1>NovaTek AI</h1>
          <p>Your business assistant · Kreyòl · Français · English</p>
        </div>
        <span className="online">Online</span>
      </div>
      <div className="chat">
        {messages.map((m, i) => (
          <div key={i} className={`chat-message ${m.role}`}>
            <div className="chat-avatar">
              {m.role === "assistant" ? <Bot /> : ownerInitials}
            </div>
            <div>
              <p>{m.text}</p>
              {m.pending && (
                <div className="confirm-actions">
                  <Button onClick={() => confirm(m.pending!)}>
                    <Check />
                    Confirm
                  </Button>
                  <Button variant="outline">Edit</Button>
                  <Button variant="ghost">Cancel</Button>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
      <div className="suggestions">
        <button onClick={() => ask("How much did I sell this week?")}>
          Sales this week
        </button>
        <button onClick={() => ask("Who owes me money?")}>
          Unpaid invoices
        </button>
        <button
          onClick={() => ask("Translate an order-ready message into Kreyòl")}
        >
          Translate to Kreyòl
        </button>
      </div>
      <div className="chat-input">
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              ask();
            }
          }}
          placeholder="Tell NovaTek what you need…"
        />
        <button onClick={() => ask()}>
          <Send />
        </button>
        <small>
          NovaTek prepares consequential actions for your confirmation.
        </small>
      </div>
    </div>
  );
}
function SettingsView({
  lang,
  setLang,
  owner,
  setOwner,
  business,
  setBusiness,
  businessType,
  setBusinessType,
  currency,
  setCurrency,
  reset,
}: {
  lang: Lang;
  setLang: (v: Lang) => void;
  owner: string;
  setOwner: (v: string) => void;
  business: string;
  setBusiness: (v: string) => void;
  businessType: string;
  setBusinessType: (v: string) => void;
  currency: string;
  setCurrency: (v: string) => void;
  reset: () => void;
}) {
  const l = landingCopy[lang];
  const settingsText = {
    en: {
      title: "Business Settings",
      subtitle: "Manage your business preferences and NovaTek features.",
      profile: "Business profile",
      save: "Save changes",
    },
    fr: {
      title: "Paramètres de l’entreprise",
      subtitle:
        "Gérez les préférences de votre entreprise et les fonctions NovaTek.",
      profile: "Profil de l’entreprise",
      save: "Enregistrer",
    },
    ht: {
      title: "Paramèt biznis",
      subtitle: "Jere preferans biznis ou ak fonksyon NovaTek yo.",
      profile: "Pwofil biznis",
      save: "Konsève chanjman yo",
    },
    es: {
      title: "Configuración del negocio",
      subtitle:
        "Administre las preferencias de su negocio y las funciones de NovaTek.",
      profile: "Perfil del negocio",
      save: "Guardar cambios",
    },
  }[lang];
  return (
    <>
      <Head title={settingsText.title} subtitle={settingsText.subtitle} />
      <div className="settings-grid">
        <section>
          <h2>{settingsText.profile}</h2>
          <label>
            {l.yourName}
            <input value={owner} onChange={(e) => setOwner(e.target.value)} />
          </label>
          <label>
            {l.businessName}
            <input
              value={business}
              onChange={(e) => setBusiness(e.target.value)}
            />
          </label>
          <label>
            {l.businessType}
            <select
              value={businessType}
              onChange={(e) => setBusinessType(e.target.value)}
            >
              {businessTypes[lang].map((type) => (
                <option key={type.value} value={type.value}>
                  {type.label}
                </option>
              ))}
            </select>
          </label>
          <label>
            {l.primaryLanguage}
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as Lang)}
            >
              <option value="en">English</option>
              <option value="fr">Français</option>
              <option value="ht">Kreyòl</option>
              <option value="es">Español</option>
            </select>
          </label>
          <label>
            {l.currency}
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
            >
              <option value="USD">USD</option>
              <option value="HTG">HTG</option>
            </select>
          </label>
          <Button onClick={() => toast.success("Settings saved")}>
            {settingsText.save}
          </Button>
        </section>
        <section>
          <h2>NovaTek Services</h2>
          <Integration
            icon={MessageCircle}
            name="Customer Messaging"
            detail="Prepare and deliver customer updates"
          />
          <Integration
            icon={Bot}
            name="NovaTek Intelligence"
            detail="Generate business answers, documents, and insights"
          />
          <Integration
            icon={Send}
            name="Business Notifications"
            detail="Deliver invoices, alerts, and reminders"
          />
          <div className="demo-note">
            <Sparkles />
            <div>
              <strong>NovaTek pilot environment</strong>
              <span>Features use sample business data during testing.</span>
            </div>
          </div>
        </section>
        <section className="danger-zone">
          <h2>Demo controls</h2>
          <p>
            Return to the welcome screen and restore the original pilot data.
          </p>
          <Button variant="outline" onClick={reset}>
            Reset demo
          </Button>
        </section>
      </div>
    </>
  );
}
function Integration({
  icon: Icon,
  name,
  detail,
}: {
  icon: any;
  name: string;
  detail: string;
}) {
  return (
    <div className="integration">
      <i>
        <Icon />
      </i>
      <div>
        <strong>{name}</strong>
        <span>{detail}</span>
      </div>
      <span className="status info">Pilot ready</span>
      <button
        onClick={() => toast.info(`${name} is available for pilot testing.`)}
      >
        Details
      </button>
    </div>
  );
}
function Entry({
  modal,
  setModal,
  form,
  setForm,
  submit,
  customers,
  currency,
  exchangeRate,
  setExchangeRate,
}: {
  modal: Modal;
  setModal: (m: Modal) => void;
  form: Record<string, string>;
  setForm: (v: Record<string, string>) => void;
  submit: () => void;
  customers: Customer[];
  currency: string;
  exchangeRate: number;
  setExchangeRate: (rate: number) => void;
}) {
  const label = modal ? modal[0].toUpperCase() + modal.slice(1) : "",
    [available, setAvailable] = useState<Catalog[]>(catalog0),
    [scanning, setScanning] = useState(false);
  useEffect(() => {
    if (!modal) return;
    try {
      const saved = JSON.parse(localStorage.getItem("novatek-demo") || "{}");
      if (saved.catalog) setAvailable(saved.catalog);
    } catch {}
    setScanning(false);
  }, [modal]);
  const ch = (k: string, v: string) => setForm({ ...form, [k]: v });
  const calculate = (next: Record<string, string>) => {
    const total =
      Number(next.unitPrice || 0) * Number(next.quantity || 1) +
      Number(next.unitPrice2 || 0) * Number(next.quantity2 || 1);
    setForm({ ...next, amount: String(total) });
  };
  const choose = (id: string, second = false) => {
    const item = available.find((p) => String(p.id) === id);
    if (!item) return;
    const s = second ? "2" : "";
    calculate({
      ...form,
      [`productId${s}`]: id,
      [`itemName${s}`]: item.name,
      [`unitPrice${s}`]: String(item.price),
      [`quantity${s}`]: "1",
    });
  };
  const scanFile = async (file?: File) => {
    if (!file) return;
    try {
      const Detector = (window as any).BarcodeDetector;
      if (!Detector) throw Error("unsupported");
      const bitmap = await createImageBitmap(file),
        codes = await new Detector({
          formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128"],
        }).detect(bitmap);
      if (!codes.length) throw Error("not-found");
      const barcode = codes[0].rawValue,
        item = available.find((p) => p.barcode === barcode);
      setForm({
        ...form,
        barcode,
        name: item?.name || form.name || "",
        price: item ? String(item.price) : form.price || "",
        type: item?.type || form.type || "Product",
        category: item?.category || form.category || "Other",
      });
      setScanning(false);
      toast.success(
        item ? `${item.name} found in catalog` : `Barcode ${barcode} captured`,
      );
    } catch {
      toast.error(
        "Barcode could not be read. Enter it manually or try another photo.",
      );
    }
  };
  const demoScan = () => {
    const item = available[0];
    setForm({
      ...form,
      barcode: item.barcode || "725272730706",
      name: item.name,
      price: String(item.price),
      type: item.type,
      category: item.category,
    });
    setScanning(false);
    toast.success(`${item.name} scanned`);
  };
  const productLine = (second = false) => {
    const s = second ? "2" : "";
    return (
      <div className="line-item">
        <label>
          {second ? "Additional product or service" : "Product or service"}
          <select
            value={form[`productId${s}`] || ""}
            onChange={(e) => choose(e.target.value, second)}
          >
            <option value="">Select from catalog…</option>
            <optgroup label="Products">
              {available
                .filter((p) => p.type === "Product" && p.active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {money(p.price)}
                  </option>
                ))}
            </optgroup>
            <optgroup label="Services">
              {available
                .filter((p) => p.type === "Service" && p.active)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — {money(p.price)}
                  </option>
                ))}
            </optgroup>
          </select>
        </label>
        <div className="line-fields">
          <label>
            Quantity
            <input
              type="number"
              min="1"
              value={form[`quantity${s}`] || "1"}
              onChange={(e) =>
                calculate({ ...form, [`quantity${s}`]: e.target.value })
              }
            />
          </label>
          <label>
            Unit price
            <input
              type="number"
              min="0"
              value={form[`unitPrice${s}`] || ""}
              onChange={(e) =>
                calculate({ ...form, [`unitPrice${s}`]: e.target.value })
              }
            />
          </label>
        </div>
      </div>
    );
  };
  return (
    <Dialog open={!!modal} onOpenChange={(o) => !o && setModal(null)}>
      <DialogContent className="entry-dialog">
        <DialogHeader>
          <DialogTitle>
            {modal === "team" ? "Invite employee" : `New ${label}`}
          </DialogTitle>
        </DialogHeader>
        {modal === "customer" && (
          <>
            <Field
              label="Full name"
              value={form.name}
              change={(v) => ch("name", v)}
              placeholder="Customer name"
            />
            <Field
              label="Phone"
              value={form.phone}
              change={(v) => ch("phone", v)}
              placeholder="+509 …"
            />
            <Field
              label="Email"
              value={form.email}
              change={(v) => ch("email", v)}
              placeholder="name@example.com"
            />
            <Field label="Company" value={form.company} change={(v) => ch("company", v)} placeholder="Business name" />
            <Field label="Address" value={form.address} change={(v) => ch("address", v)} placeholder="Street, city, state" />
            <Field label="Social profile" value={form.social} change={(v) => ch("social", v)} placeholder="Profile URL or handle" />
          </>
        )}
        {modal === "item" && (
          <>
            <button
              type="button"
              className="scan-button"
              onClick={() => setScanning(!scanning)}
            >
              <ScanBarcode />
              {scanning ? "Close scanner" : "Scan product barcode"}
            </button>
            {scanning && (
              <div className="scan-panel">
                <Camera />
                <div>
                  <strong>Use your phone camera</strong>
                  <span>
                    Photograph the UPC/EAN barcode. You can also enter the
                    number manually.
                  </span>
                </div>
                <label className="camera-upload">
                  Open camera
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={(e) => scanFile(e.target.files?.[0])}
                  />
                </label>
                <button type="button" onClick={demoScan}>
                  Test scanner
                </button>
              </div>
            )}
            <Field
              label="Barcode / SKU"
              value={form.barcode}
              change={(v) => ch("barcode", v)}
              placeholder="Scan or enter code"
            />
            <Field
              label="Name"
              value={form.name}
              change={(v) => ch("name", v)}
              placeholder="Product or service"
            />
            <div className="line-fields">
              <label>
                Type
                <select
                  value={form.type || "Product"}
                  onChange={(e) => ch("type", e.target.value)}
                >
                  <option>Product</option>
                  <option>Service</option>
                </select>
              </label>
              <label>
                Category
                <select
                  value={form.category || "Other"}
                  onChange={(e) => ch("category", e.target.value)}
                >
                  <option>Furniture</option>
                  <option>Food & beverage</option>
                  <option>Beauty</option>
                  <option>Construction</option>
                  <option>Delivery</option>
                  <option>Professional services</option>
                  <option>Retail</option>
                  <option>Other</option>
                </select>
              </label>
            </div>
            <Field
              label="Price"
              value={form.price}
              change={(v) => ch("price", v)}
              placeholder="0.00"
              type="number"
            />
          </>
        )}
        {["order", "quote", "invoice"].includes(modal || "") && (
          <>
            <label>
              Customer
              <select
                value={form.customer || customers[0]?.name}
                onChange={(e) => ch("customer", e.target.value)}
              >
                {customers.map((c) => (
                  <option key={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            {productLine()}
            {form.showSecond === "yes" && productLine(true)}
            <button
              type="button"
              className="add-line"
              onClick={() => setForm({ ...form, showSecond: "yes" })}
            >
              <Plus />
              Add another product or service
            </button>
            <div className="currency-checkout">
              <label>Checkout currency<select value={form.documentCurrency || currency} onChange={(e) => ch("documentCurrency", e.target.value)}><option value="USD">US Dollar (USD)</option><option value="HTG">Haitian Gourde (HTG)</option></select></label>
              <label>Conversion rate<span className="rate-input"><b>1 USD =</b><input type="number" min="1" step="0.01" value={form.exchangeRate || String(exchangeRate)} onChange={(e) => { ch("exchangeRate", e.target.value); setExchangeRate(Number(e.target.value) || 1); }} /><b>HTG</b></span></label>
            </div>
            <div className="document-total">
              <span>Calculated total</span>
              <strong>{currencyMoney((form.documentCurrency || currency) === "HTG" ? Number(form.amount || 0) * Number(form.exchangeRate || exchangeRate) : Number(form.amount || 0), form.documentCurrency || currency)}</strong>
              <small>{(form.documentCurrency || currency) === "HTG" ? `${currencyMoney(Number(form.amount || 0), "USD")} at 1 USD = ${Number(form.exchangeRate || exchangeRate).toLocaleString()} HTG` : `${currencyMoney(Number(form.amount || 0) * Number(form.exchangeRate || exchangeRate), "HTG")} equivalent`}</small>
            </div>
            <label>
              Notes
              <textarea
                value={form.notes || ""}
                onChange={(e) => ch("notes", e.target.value)}
                placeholder="Optional details"
              />
            </label>
          </>
        )}
        {modal === "expense" && (
          <>
            <label>
              Category
              <select
                value={form.category || "Supplies"}
                onChange={(e) => ch("category", e.target.value)}
              >
                <option>Rent</option>
                <option>Utilities</option>
                <option>Supplies</option>
                <option>Transportation</option>
                <option>Inventory</option>
                <option>Salaries</option>
                <option>Marketing</option>
                <option>Other</option>
              </select>
            </label>
            <Field
              label="Description"
              value={form.description}
              change={(v) => ch("description", v)}
              placeholder="What was purchased?"
            />
            <Field
              label="Amount"
              value={form.amount}
              change={(v) => ch("amount", v)}
              placeholder="0.00"
              type="number"
            />
          </>
        )}
        {modal === "team" && (
          <>
            <Field
              label="Employee email"
              value={form.email}
              change={(v) => ch("email", v)}
              placeholder="employee@example.com"
            />
            <label>
              Role
              <select>
                <option>Manager</option>
                <option>Employee</option>
              </select>
            </label>
          </>
        )}
        <div className="dialog-actions">
          <Button variant="outline" onClick={() => setModal(null)}>
            Cancel
          </Button>
          <Button onClick={submit}>Save {label.toLowerCase()}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
function Field({
  label,
  value,
  change,
  placeholder,
  type = "text",
}: {
  label: string;
  value?: string;
  change: (v: string) => void;
  placeholder: string;
  type?: string;
}) {
  return (
    <label>
      {label}
      <input
        type={type}
        value={value || ""}
        onChange={(e) => change(e.target.value)}
        placeholder={placeholder}
      />
    </label>
  );
}
