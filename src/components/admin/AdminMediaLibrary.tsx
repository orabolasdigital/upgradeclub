import React, { useEffect, useMemo, useState } from "react";
import { adminDelete, adminList, adminSave } from "../../utils/adminApi";

interface DriveLinkItem {
  id: string;
  name: string;
  url: string;
  type: "image" | "video" | "media";
  folder: string;
  source: "drive_files" | "em_uso";
  inUse: boolean;
  isOtherProject: boolean;
  usedIn: string[];
  createdAt?: string;
}

const OTHER_PROJECT_PATTERNS = [
  "rgbarclub",
  "rg-bar-club",
  "rg_bar_club",
  "sohoclub",
  "soho-club",
  "wixstatic.com/media/02c8e0_c9",
  "/images/rg-",
  "/images/combo-rg",
  "/products/rg-",
];

function isOtherProjectUrl(url: string): boolean {
  const lower = String(url || "").toLowerCase();
  return OTHER_PROJECT_PATTERNS.some((p) => lower.includes(p));
}

function detectMediaType(url: string): "image" | "video" | "media" {
  const lower = String(url || "").toLowerCase();
  if (
    /\.(mp4|webm|mov|m3u8)(\?|$)/.test(lower) ||
    lower.includes("youtube.com") ||
    lower.includes("youtu.be") ||
    lower.includes("vimeo.com") ||
    lower.includes("/videos/")
  ) {
    return "video";
  }
  if (
    /\.(png|jpe?g|webp|gif|svg|avif)(\?|$)/.test(lower) ||
    lower.includes("/products/") ||
    lower.includes("/images/") ||
    lower.includes("/drive/") ||
    lower.includes("/djs/") ||
    lower.includes("firebasestorage") ||
    lower.includes("unsplash.com") ||
    lower.includes("wixstatic.com/media")
  ) {
    return "image";
  }
  return "media";
}

function extractUrlsFromObject(obj: any, found: Set<string>, depth = 0) {
  if (!obj || depth > 6) return;
  if (typeof obj === "string") {
    const s = obj.trim();
    if (
      (s.startsWith("http://") ||
        s.startsWith("https://") ||
        s.startsWith("/images/") ||
        s.startsWith("/products/") ||
        s.startsWith("/djs/") ||
        s.startsWith("/drive/") ||
        s.startsWith("/videos/")) &&
      (detectMediaType(s) === "image" || detectMediaType(s) === "video")
    ) {
      found.add(s);
    }
    return;
  }
  if (Array.isArray(obj)) {
    obj.forEach((item) => extractUrlsFromObject(item, found, depth + 1));
    return;
  }
  if (typeof obj === "object") {
    Object.values(obj).forEach((val) => extractUrlsFromObject(val, found, depth + 1));
  }
}

export function AdminMediaLibrary({ onBack }: { onBack?: () => void }) {
  const [items, setItems] = useState<DriveLinkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [cleaning, setCleaning] = useState(false);

  const [newName, setNewName] = useState("");
  const [newUrl, setNewUrl] = useState("");
  const [newFolder, setNewFolder] = useState("Geral");
  const [newType, setNewType] = useState<"image" | "video" | "media">("image");

  const [filterTab, setFilterTab] = useState<"todos" | "em_uso" | "image" | "video" | "limpeza">("todos");
  const [search, setSearch] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [confirmCleanup, setConfirmCleanup] = useState(false);

  const loadAllMediaLinks = async () => {
    setLoading(true);
    try {
      const scanCollections = [
        { col: "events", label: "Eventos / Agenda" },
        { col: "interativos", label: "Interativos e DJs" },
        { col: "pdv_produtos", label: "Bar / PDV" },
        { col: "bar_items", label: "Cardápio Bar" },
        { col: "gallery", label: "Galeria" },
        { col: "guides", label: "Guias" },
        { col: "loja", label: "Loja Oficial" },
        { col: "promocoes", label: "Promoções" },
        { col: "page_banners", label: "Banners" },
        { col: "settings", label: "Páginas / Configurações" },
        { col: "site-content", label: "Conteúdos do Site" },
        { col: "clipping", label: "Clipping" },
        { col: "admin_config", label: "Configurações Admin" },
      ];

      const [driveDocs, ...scannedResults] = await Promise.all([
        adminList("drive_files").catch(() => []),
        ...scanCollections.map((c) => adminList(c.col).catch(() => [])),
      ]);

      // Map of URL -> list of modules where it's actively used
      const activeUrlMap = new Map<string, Set<string>>();
      scannedResults.forEach((docs, idx) => {
        const colLabel = scanCollections[idx].label;
        (docs || []).forEach((d: any) => {
          if (!d || d.id === "_init") return;
          const urls = new Set<string>();
          extractUrlsFromObject(d, urls);
          urls.forEach((u) => {
            if (!activeUrlMap.has(u)) activeUrlMap.set(u, new Set<string>());
            activeUrlMap.get(u)!.add(colLabel);
          });
        });
      });

      const merged: DriveLinkItem[] = [];
      const seenUrls = new Set<string>();

      // 1. Links cadastrados em drive_files
      (driveDocs || []).forEach((d: any) => {
        if (!d || d.id === "_init") return;
        const url = String(d.url || "").trim();
        if (!url) return;
        seenUrls.add(url);
        const usedSet = activeUrlMap.get(url);
        merged.push({
          id: d.id,
          name: d.name || d.titulo || url.split("/").pop()?.split("?")[0] || "Mídia",
          url,
          type: d.type === "video" || d.type === "image" || d.type === "media" ? d.type : detectMediaType(url),
          folder: d.folder || "Geral",
          source: "drive_files",
          inUse: Boolean(usedSet && usedSet.size > 0),
          isOtherProject: isOtherProjectUrl(url),
          usedIn: usedSet ? Array.from(usedSet) : [],
          createdAt: d.createdAt || d.updatedAt || "",
        });
      });

      // 2. Links detectados em uso direto no projeto (mesmo que ainda não salvos em drive_files)
      activeUrlMap.forEach((usedSet, url) => {
        if (seenUrls.has(url)) return;
        seenUrls.add(url);
        const labels = Array.from(usedSet);
        merged.push({
          id: `inuse_${btoa(unescape(encodeURIComponent(url))).replace(/[^a-zA-Z0-9]/g, "").slice(0, 20)}`,
          name: url.split("/").pop()?.split("?")[0] || labels[0] || "Mídia do Projeto",
          url,
          type: detectMediaType(url),
          folder: labels[0] || "Projeto",
          source: "em_uso",
          inUse: true,
          isOtherProject: isOtherProjectUrl(url),
          usedIn: labels,
        });
      });

      setItems(merged);
    } catch (e) {
      console.error("[Drive] Erro ao carregar links de mídia:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllMediaLinks();
  }, []);

  const handleAddLink = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanUrl = newUrl.trim();
    if (!cleanUrl) return;
    if (!cleanUrl.startsWith("http://") && !cleanUrl.startsWith("https://") && !cleanUrl.startsWith("/")) {
      setFeedback({ type: "err", text: "Informe um link válido iniciando com https:// ou /." });
      return;
    }
    if (isOtherProjectUrl(cleanUrl)) {
      setFeedback({ type: "err", text: "Link bloqueado: pertence a outro projeto legado (RG Bar Club / Soho Club)." });
      return;
    }

    setSaving(true);
    setFeedback(null);
    try {
      const detected = newType || detectMediaType(cleanUrl);
      const docId = `link_${Date.now()}`;
      const res = await adminSave("drive_files", docId, {
        name: newName.trim() || cleanUrl.split("/").pop()?.split("?")[0] || "Mídia",
        url: cleanUrl,
        type: detected,
        folder: newFolder,
        createdAt: new Date().toISOString(),
      });
      if (!res.success) {
        setFeedback({ type: "err", text: res.error || "Não foi possível salvar o link." });
      } else {
        setNewName("");
        setNewUrl("");
        setFeedback({ type: "ok", text: "Link de mídia cadastrado no Drive com sucesso!" });
        await loadAllMediaLinks();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteLink = async (item: DriveLinkItem) => {
    if (item.source !== "drive_files") {
      setFeedback({ type: "err", text: "Este link está em uso direto em um módulo do projeto; remova-o primeiro no módulo correspondente." });
      return;
    }
    const res = await adminDelete("drive_files", item.id);
    if (!res.success) {
      setFeedback({ type: "err", text: res.error || "Não foi possível excluir o link." });
    } else {
      setItems((prev) => prev.filter((i) => i.id !== item.id));
      setFeedback({ type: "ok", text: `Link "${item.name}" removido do Drive.` });
    }
  };

  const removableItems = useMemo(
    () => items.filter((i) => i.source === "drive_files" && (!i.inUse || i.isOtherProject)),
    [items]
  );

  const handleCleanupUnusedAndLegacy = async () => {
    if (removableItems.length === 0) {
      setFeedback({ type: "ok", text: "Nenhum link sem uso ou de outro projeto encontrado no Drive." });
      setConfirmCleanup(false);
      return;
    }
    if (!confirmCleanup) {
      setConfirmCleanup(true);
      return;
    }
    setConfirmCleanup(false);
    setCleaning(true);
    setFeedback(null);
    let removed = 0;
    try {
      for (const item of removableItems) {
        const res = await adminDelete("drive_files", item.id);
        if (res.success) removed++;
      }
      setFeedback({
        type: "ok",
        text: `Limpeza concluída: ${removed} link(s) sem uso ou de outros projetos removidos.`,
      });
      await loadAllMediaLinks();
    } finally {
      setCleaning(false);
    }
  };

  const handleCopy = (item: DriveLinkItem) => {
    navigator.clipboard.writeText(item.url).catch(() => {});
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    return items.filter((i) => {
      if (filterTab === "em_uso" && !i.inUse) return false;
      if (filterTab === "image" && i.type !== "image") return false;
      if (filterTab === "video" && i.type !== "video") return false;
      if (filterTab === "limpeza" && !(i.isOtherProject || !i.inUse)) return false;
      if (!q) return true;
      return (
        i.name.toLowerCase().includes(q) ||
        i.url.toLowerCase().includes(q) ||
        i.folder.toLowerCase().includes(q) ||
        i.usedIn.join(" ").toLowerCase().includes(q)
      );
    });
  }, [items, filterTab, search]);

  return (
    <div className="space-y-6">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-white/10 pb-4">
        <div className="flex items-center gap-3">
          {onBack && (
            <button
              type="button"
              onClick={onBack}
              className="px-4 py-2 rounded-lg border border-[#3b4cff]/30 bg-[#090c14] text-gray-200 hover:border-[#3b4cff] text-xs uppercase tracking-wider font-bold cursor-pointer"
            >
              ← Voltar
            </button>
          )}
          <div>
            <h2 className="text-2xl text-[#3b4cff] uppercase flex items-center gap-2">
              <i className="ph ph-hard-drives"></i> DRIVE DE LINKS E MÍDIAS
            </h2>
            <p className="text-xs text-gray-400">
              Central exclusiva de links de imagens, vídeos e mídias em uso no Upgrade Club (sem upload binário).
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {confirmCleanup && (
            <button
              type="button"
              onClick={() => setConfirmCleanup(false)}
              className="px-3 py-2.5 rounded-lg border border-white/15 text-gray-300 hover:text-white text-xs uppercase tracking-wider cursor-pointer"
            >
              Cancelar
            </button>
          )}
          <button
            type="button"
            onClick={handleCleanupUnusedAndLegacy}
            disabled={cleaning || loading}
            className={`px-4 py-2.5 rounded-lg border text-xs font-bold uppercase tracking-wider cursor-pointer disabled:opacity-50 ${
              confirmCleanup
                ? "border-red-500 bg-[#d10a0a] text-white"
                : "border-amber-500/40 bg-amber-950/30 text-amber-300 hover:bg-amber-900/40"
            }`}
          >
            {cleaning
              ? "Limpando..."
              : confirmCleanup
                ? `Confirmar limpeza de ${removableItems.length} link(s)`
                : `Limpar Sem Uso / Outros Projetos (${removableItems.length})`}
          </button>
        </div>
      </div>

      {feedback && (
        <div
          className={`p-3 rounded-lg border text-sm ${
            feedback.type === "ok"
              ? "bg-emerald-950/50 border-emerald-500/40 text-emerald-300"
              : "bg-red-950/50 border-red-500/40 text-red-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* Formulário: cadastrar apenas por LINK */}
      <form
        onSubmit={handleAddLink}
        className="p-5 rounded-xl border border-[#3b4cff]/25 bg-[#090c14] grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
      >
        <div className="md:col-span-3">
          <label className="block text-xs text-gray-400 uppercase mb-1">Nome / Descrição</label>
          <input
            type="text"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex: Banner Sábado"
            className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
          />
        </div>
        <div className="md:col-span-4">
          <label className="block text-xs text-gray-400 uppercase mb-1">Link da Mídia (URL)</label>
          <input
            type="text"
            required
            value={newUrl}
            onChange={(e) => {
              setNewUrl(e.target.value);
              setNewType(detectMediaType(e.target.value));
            }}
            placeholder="https://... ou /images/..."
            className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
          />
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-gray-400 uppercase mb-1">Tipo</label>
          <select
            value={newType}
            onChange={(e) => setNewType(e.target.value as any)}
            className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
          >
            <option value="image">Imagem</option>
            <option value="video">Vídeo</option>
            <option value="media">Mídia</option>
          </select>
        </div>
        <div className="md:col-span-2">
          <label className="block text-xs text-gray-400 uppercase mb-1">Categoria</label>
          <select
            value={newFolder}
            onChange={(e) => setNewFolder(e.target.value)}
            className="w-full bg-black/70 border border-white/15 rounded-lg p-2.5 text-white text-sm outline-none focus:border-[#3b4cff]"
          >
            <option value="Geral">Geral</option>
            <option value="Eventos">Eventos</option>
            <option value="Galeria">Galeria</option>
            <option value="Produtos">Produtos</option>
            <option value="Interativos">Interativos</option>
            <option value="Banners">Banners</option>
          </select>
        </div>
        <div className="md:col-span-1">
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-3 rounded-lg bg-[#1c1a8f] hover:bg-[#3b4cff] text-white font-bold text-xs uppercase tracking-wider cursor-pointer disabled:opacity-50"
          >
            {saving ? "..." : "Salvar"}
          </button>
        </div>
      </form>

      {/* Filtros + Busca */}
      <div className="flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
        <div className="flex flex-wrap gap-2">
          {[
            { id: "todos", label: `Todos (${items.length})` },
            { id: "em_uso", label: `Em Uso (${items.filter((i) => i.inUse).length})` },
            { id: "image", label: `Imagens (${items.filter((i) => i.type === "image").length})` },
            { id: "video", label: `Vídeos (${items.filter((i) => i.type === "video").length})` },
            { id: "limpeza", label: `Sem Uso / Legado (${items.filter((i) => !i.inUse || i.isOtherProject).length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterTab(tab.id as any)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold uppercase tracking-wider border cursor-pointer ${
                filterTab === tab.id
                  ? "bg-[#1c1a8f] text-white border-[#3b4cff]"
                  : "bg-[#090c14] text-gray-400 border-[#3b4cff]/20 hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar por nome, URL ou módulo..."
          className="md:w-72 bg-black/70 border border-white/15 rounded-lg px-3.5 py-2 text-white text-sm outline-none focus:border-[#3b4cff]"
        />
      </div>

      {/* Lista / Grade de Links */}
      {loading ? (
        <div className="py-16 text-center text-gray-400">Escaneando links de fotos e vídeos do projeto...</div>
      ) : filteredItems.length === 0 ? (
        <div className="py-14 text-center rounded-xl border border-white/10 bg-[#090c14] text-gray-400">
          Nenhum link encontrado para este filtro.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredItems.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-[#3b4cff]/25 bg-[#090c14] overflow-hidden flex flex-col justify-between"
            >
              <div className="h-36 bg-black/70 relative flex items-center justify-center overflow-hidden">
                {item.type === "image" ? (
                  <img
                    src={item.url}
                    alt={item.name}
                    loading="lazy"
                    className="w-full h-full object-contain p-2"
                    onError={(e) => {
                      e.currentTarget.style.display = "none";
                    }}
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1 text-gray-400">
                    <i className={`ph ${item.type === "video" ? "ph-video-camera" : "ph-link"} text-3xl`}></i>
                    <span className="text-[10px] uppercase tracking-widest">{item.type}</span>
                  </div>
                )}

                <div className="absolute top-2 left-2 flex gap-1.5 flex-wrap">
                  {item.inUse ? (
                    <span className="px-2 py-0.5 rounded bg-emerald-900/80 text-emerald-300 text-[10px] uppercase font-bold">
                      Em uso
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 rounded bg-amber-900/80 text-amber-300 text-[10px] uppercase font-bold">
                      Sem uso
                    </span>
                  )}
                  {item.isOtherProject && (
                    <span className="px-2 py-0.5 rounded bg-red-900/80 text-red-300 text-[10px] uppercase font-bold">
                      Outro projeto
                    </span>
                  )}
                </div>
              </div>

              <div className="p-3.5 space-y-2">
                <div className="font-bold text-sm text-white truncate" title={item.name}>
                  {item.name}
                </div>
                <div className="text-[11px] text-gray-400 truncate font-mono" title={item.url}>
                  {item.url}
                </div>
                {item.usedIn.length > 0 && (
                  <div className="text-[10px] text-[#9eb0dc] uppercase tracking-wider truncate">
                    Uso: {item.usedIn.join(", ")}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleCopy(item)}
                    className="flex-1 py-1.5 px-2.5 rounded bg-[#1c1a8f]/40 hover:bg-[#1c1a8f] text-white text-[11px] font-bold uppercase tracking-wider cursor-pointer"
                  >
                    {copiedId === item.id ? "Copiado!" : "Copiar Link"}
                  </button>
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-1.5 px-2.5 rounded border border-white/15 text-gray-300 hover:text-white text-[11px] uppercase font-bold"
                  >
                    Abrir
                  </a>
                  {item.source === "drive_files" && (
                    <button
                      type="button"
                      onClick={() => handleDeleteLink(item)}
                      className="py-1.5 px-2.5 rounded border border-red-500/40 text-red-400 hover:bg-red-950/50 text-[11px] font-bold cursor-pointer"
                      title="Excluir link do Drive"
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
