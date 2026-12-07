import React, { useState, useEffect, useRef } from "react";
import {
  collection,
  doc,
  setDoc,
  query,
  getDocs,
  where,
  orderBy,
  addDoc,
} from "firebase/firestore";
import { ref as storageRef, uploadString, getDownloadURL } from "firebase/storage";
import { db, storage } from "../../../lib/firebase";
import { CustomWysiwyg } from "../CustomWysiwyg";
import { AdminHeader } from "../ui/AdminHeader";
import { mergeWithOfficialGuides } from "../../../data/officialGuides";

export function AdminGuiasEditor({
  item,
  onSave,
  onCancel,
}: {
  item: any;
  onSave: (data: any) => Promise<void>;
  onCancel: () => void;
}) {
  const [formData, setFormData] = useState<any>(
    item || {
      status: "published",
      authors: ["Upgrade Club"],
    },
  );
  const [activeTab, setActiveTab] = useState<
    "add" | "settings" | "seo" | "comments"
  >("settings");
  const [saving, setSaving] = useState(false);
  const [guidesList, setGuidesList] = useState<
    { value: string; label: string; tags?: string[] }[]
  >([]);
  const [comments, setComments] = useState<any[]>([]);

  const editorRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const coverFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    async function fetchGuides() {
      const q = query(collection(db, "guides"));
      const snap = await getDocs(q);
      const rawDocs = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }));
      const list = mergeWithOfficialGuides(rawDocs, { includeDrafts: true }).map((d: any) => ({
        value: d.id,
        label: d.title || "Sem título",
        tags: d.tags || [],
      }));
      setGuidesList(list);
    }
    async function fetchComments() {
      if (item?.id) {
        const cq = query(
          collection(db, "guides_comments"),
          where("guideId", "==", item.id),
        );
        const snap = await getDocs(cq);
        setComments(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }))
            .sort((a: any, b: any) => b.createdAt - a.createdAt),
        );
      }
    }
    fetchGuides();
    fetchComments();
  }, [item?.id]);

  useEffect(() => {
    // Generate SEO fields automatically if they are empty
    if (formData.title && !formData.seoTitle) {
      handleChange("seoTitle", formData.title);
    }
    if (formData.title && (!formData.slug || formData.slug.trim() === "")) {
      const newSlug = formData.title
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[^a-zA-Z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .toLowerCase();
      handleChange("slug", newSlug);
    }
    if (formData.content && !formData.seoDescription) {
      const textOnly = formData.content.replace(/<[^>]*>?/gm, "").trim();
      const newDesc = textOnly.substring(0, 150) + (textOnly.length > 150 ? "..." : "");
      handleChange("seoDescription", newDesc);
    }
    if (formData.content && !formData.keywords) {
      const textOnly = formData.content.replace(/<[^>]*>?/gm, "").toLowerCase();
      const words = textOnly.split(/\s+/).filter((w: string) => w.length > 4);
      const uniqueWords = Array.from(new Set(words)).slice(0, 10).join(", ");
      if (uniqueWords) handleChange("keywords", uniqueWords);
    }
  }, [formData.content, formData.title]);

  const handleChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleFormSubmit = async () => {
    setSaving(true);
    try {
      const updated = { ...formData };
      updated.dataPublicacaoOriginal = updated.dataPublicacaoOriginal || Date.now();
      
      if (!updated.excerpt && updated.content) {
        const textOnly = updated.content.replace(/<[^>]*>?/gm, "").trim();
        updated.excerpt = textOnly.substring(0, 150) + (textOnly.length > 150 ? "..." : "");
      }

      if (!updated.geoRegion) updated.geoRegion = "BR-SP";
      if (!updated.geoPlacename) updated.geoPlacename = "São Paulo, Vila Buarque";
      if (!updated.geoPosition) updated.geoPosition = "-23.5426;-46.6496";
      if (!updated.geoAddress) updated.geoAddress = "R. Santa Isabel, 198, Vila Buarque, São Paulo, SP, 01221-010";
      
      await onSave(updated);
    } catch (e) {
      console.error(e);
      alert("Erro ao salvar.");
    } finally {
      setSaving(false);
    }
  };

  const convertToWebP = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const img = new window.Image();
        img.onload = () => {
          const canvas = document.createElement("canvas");
          let width = img.width;
          let height = img.height;
          const MAX_SIZE = 1920;
          if (width > MAX_SIZE || height > MAX_SIZE) {
            if (width > height) {
              height = Math.round((height * MAX_SIZE) / width);
              width = MAX_SIZE;
            } else {
              width = Math.round((width * MAX_SIZE) / height);
              height = MAX_SIZE;
            }
          }
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Erro no Canvas"));
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL("image/webp", 0.8));
        };
        img.onerror = () => reject(new Error("Erro ao carregar imagem"));
        img.src = e.target?.result as string;
      };
      reader.onerror = () => reject(new Error("Erro ao ler arquivo"));
      reader.readAsDataURL(file);
    });
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/editor_${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
      const sRef = storageRef(storage, storagePath);

      await uploadString(sRef, webpBase64, "data_url");
      const downloadUrl = await getDownloadURL(sRef);

      const originalName = file.name.split(".")[0] || "Imagem Sem Nome";
      await addDoc(collection(db, "media"), {
        name: originalName,
        url: downloadUrl,
        storagePath: storagePath,
        createdAt: Date.now(),
      });

      editorRef.current?.chain().focus().setImage({ src: downloadUrl }).run();
    } catch (e) {
      console.error(e);
      alert("Erro no upload.");
    } finally {
      if (event.target) event.target.value = "";
    }
  };

  const handleCoverUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/cover_${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
      const sRef = storageRef(storage, storagePath);

      await uploadString(sRef, webpBase64, "data_url");
      const downloadUrl = await getDownloadURL(sRef);

      handleChange("imageUrl", downloadUrl);
    } catch (e) {
      console.error(e);
      alert("Erro no upload da capa.");
    } finally {
      if (event.target) event.target.value = "";
    }
  };

  const handleSocialShareImageUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const webpBase64 = await convertToWebP(file);
      const storagePath = `media/social_${Date.now()}_${Math.random().toString(36).substring(7)}.webp`;
      const sRef = storageRef(storage, storagePath);

      await uploadString(sRef, webpBase64, "data_url");
      const downloadUrl = await getDownloadURL(sRef);

      handleChange("socialShareImage", downloadUrl);
    } catch (e) {
      console.error(e);
      alert("Erro no upload da imagem de compartilhamento.");
    } finally {
      if (event.target) event.target.value = "";
    }
  };

  const blockButtons = [
    {
      label: "Texto",
      icon: "text-t",
      action: () => editorRef.current?.chain().focus().insertContent('<p></p>').run(),
    },
    {
      label: "Título H2",
      icon: "text-h",
      action: () => editorRef.current?.chain().focus().insertContent('<h2>Título H2</h2>').run(),
    },
    {
      label: "Título H3",
      icon: "text-h",
      action: () => editorRef.current?.chain().focus().insertContent('<h3>Título H3</h3>').run(),
    },
    {
      label: "Lista",
      icon: "list-bullets",
      action: () => editorRef.current?.chain().focus().toggleBulletList().run(),
    },
    {
      label: "Números",
      icon: "list-numbers",
      action: () => editorRef.current?.chain().focus().toggleOrderedList().run(),
    },
    {
      label: "Citação",
      icon: "quotes",
      action: () => editorRef.current?.chain().focus().toggleBlockquote().run(),
    },
    {
      label: "Separador",
      icon: "minus",
      action: () => editorRef.current?.chain().focus().setHorizontalRule().run(),
    },
    {
      label: "HTML",
      icon: "code",
      action: () => {
        const html = window.prompt("Insira o HTML aqui:");
        if (html) editorRef.current?.chain().focus().insertContent(html).run();
      },
    },
    {
      label: "Img URL",
      icon: "link",
      action: () => {
        const url = window.prompt("URL da Imagem");
        if (url) editorRef.current?.chain().focus().setImage({ src: url }).run();
      },
    },
    {
      label: "Vídeo URL",
      icon: "youtube-logo",
      action: () => {
        const url = window.prompt("URL do Vídeo (YouTube)");
        if (url) editorRef.current?.chain().focus().setYoutubeVideo({ src: url }).run();
      },
    },
    {
      label: "Upload Img",
      icon: "upload",
      action: () => fileInputRef.current?.click(),
    },
  ];

  const selectedTags = formData.tags || [];
  const filteredRelatedPosts = guidesList.filter(
    (g) =>
      g.value !== formData.id &&
      g.tags?.some((t: string) => selectedTags.includes(t)),
  );

  return (
    <div className="bg-[#050505] min-h-screen text-white flex flex-col">
      <div className="p-6 md:p-10 pb-0">
        <AdminHeader 
          title={formData.title || "Novo Post"} 
          onBack={onCancel}
          onSave={handleFormSubmit}
          saving={saving}
        />
      </div>

      <div className="flex flex-1 overflow-hidden border-t border-white/10 mt-2">
        <div className="w-80 border-r border-white/10 bg-[#050505] flex flex-col overflow-y-auto custom-scrollbar">
          <div className="flex items-center justify-between border-b border-white/10 sticky top-0 bg-[#050505] z-10 px-2">
            <button
              onClick={() => setActiveTab("add")}
              title="Adicionar"
              className={`flex-1 py-4 flex justify-center items-center transition-colors ${activeTab === "add" ? "text-[#d10a0a] border-b-2 border-[#d10a0a]" : "text-gray-500 hover:text-white"}`}
            >
              <i className="ph ph-plus text-xl"></i>
            </button>
            <button
              onClick={() => setActiveTab("settings")}
              title="Configurações"
              className={`flex-1 py-4 flex justify-center items-center transition-colors ${activeTab === "settings" ? "text-[#d10a0a] border-b-2 border-[#d10a0a]" : "text-gray-500 hover:text-white"}`}
            >
              <i className="ph ph-gear text-xl"></i>
            </button>
            <button
              onClick={() => setActiveTab("seo")}
              title="SEO"
              className={`flex-1 py-4 flex justify-center items-center transition-colors ${activeTab === "seo" ? "text-[#d10a0a] border-b-2 border-[#d10a0a]" : "text-gray-500 hover:text-white"}`}
            >
              <i className="ph ph-globe text-xl"></i>
            </button>
            <button
              onClick={() => setActiveTab("comments")}
              title="Comentários"
              className={`flex-1 py-4 flex justify-center items-center relative transition-colors ${activeTab === "comments" ? "text-[#d10a0a] border-b-2 border-[#d10a0a]" : "text-gray-500 hover:text-white"}`}
            >
              <i className="ph ph-chat-teardrop text-xl"></i>
              {comments.length > 0 && (
                <span className="absolute top-2 right-2 bg-[#d10a0a] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                  {comments.length}
                </span>
              )}
            </button>
          </div>

          <div className="p-4 flex-1">
            {activeTab === "add" && (
              <div className="flex flex-col gap-2">
                <input
                  type="file"
                  accept="image/*"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  className="hidden"
                />
                <p className="text-xs text-gray-400 font-barlow mb-4 leading-relaxed">
                  Adicione blocos rapidamente no seu texto.
                </p>
                <div className="grid grid-cols-2 gap-2">
                  {blockButtons.map((b) => (
                    <button
                      key={b.label}
                      onClick={b.action}
                      className="border border-white/10 bg-white/5 hover:bg-white/10 hover:border-white/30 hover:text-[#d10a0a] p-3 flex flex-col items-center justify-center gap-2 rounded text-gray-400 transition-colors"
                    >
                      <i className={`ph ph-${b.icon} text-xl`}></i>
                      <span className="text-[10px] font-oswald uppercase text-center leading-tight">
                        {b.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {activeTab === "settings" && (
              <div className="flex flex-col gap-5 font-barlow">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    Título do Post
                  </label>
                  <input
                    type="text"
                    value={formData.title || ""}
                    onChange={(e) => handleChange("title", e.target.value)}
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                  />
                </div>
                
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    Status
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => handleChange("status", e.target.value)}
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                  >
                    <option value="published">Publicado</option>
                    <option value="draft">Rascunho</option>
                    <option value="subscriber">Cadastrados</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    URL da Imagem de Capa
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={formData.imageUrl || ""}
                      onChange={(e) => handleChange("imageUrl", e.target.value)}
                      placeholder="https://..."
                      className="bg-[#111] border border-white/10 p-2 text-white text-sm flex-1 min-w-0"
                    />
                    <button
                      onClick={() => coverFileInputRef.current?.click()}
                      className="bg-white/10 hover:bg-white/20 p-2 rounded text-white"
                      title="Upload Capa"
                    >
                      <i className="ph ph-upload-simple"></i>
                    </button>
                    <input
                      type="file"
                      accept="image/*"
                      ref={coverFileInputRef}
                      onChange={handleCoverUpload}
                      className="hidden"
                    />
                  </div>
                  {formData.imageUrl && (
                    <img src={formData.imageUrl} alt="Capa" className="w-full h-24 object-cover mt-2 rounded border border-white/10" />
                  )}
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest flex justify-between items-center">
                    <span>Autores</span>
                    <button 
                      onClick={() => {
                        const newAuthors = [...(formData.authors || [])];
                        newAuthors.push("Novo Autor");
                        handleChange("authors", newAuthors);
                      }}
                      className="text-[#d10a0a] hover:text-white"
                    >
                      <i className="ph ph-plus"></i>
                    </button>
                  </label>
                  <div className="flex flex-col gap-2">
                    {(formData.authors || ["Upgrade Club"]).map((author: string, idx: number) => (
                      <div key={idx} className="flex gap-2">
                        <input
                          type="text"
                          value={author}
                          onChange={(e) => {
                            const newAuthors = [...(formData.authors || [])];
                            newAuthors[idx] = e.target.value;
                            handleChange("authors", newAuthors);
                          }}
                          className="bg-[#111] border border-white/10 p-2 text-white text-sm flex-1 min-w-0"
                        />
                        <button
                          onClick={() => {
                            const newAuthors = [...(formData.authors || [])];
                            newAuthors.splice(idx, 1);
                            handleChange("authors", newAuthors);
                          }}
                          className="text-red-500 p-2 hover:bg-white/10 rounded flex-shrink-0"
                        >
                          <i className="ph ph-trash"></i>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    Slug da URL
                  </label>
                  <input
                    type="text"
                    value={formData.slug || ""}
                    onChange={(e) => handleChange("slug", e.target.value)}
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    Resumo Curto
                  </label>
                  <textarea
                    value={formData.excerpt || ""}
                    onChange={(e) => handleChange("excerpt", e.target.value)}
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm h-24 resize-none"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    Tags (Vírgula para separar)
                  </label>
                  <input
                    type="text"
                    value={
                      Array.isArray(formData.tags)
                        ? formData.tags.join(", ")
                        : formData.tags || ""
                    }
                    onChange={(e) =>
                      handleChange(
                        "tags",
                        e.target.value
                          .split(",")
                          .map((s: string) => s.trim())
                          .filter(Boolean),
                      )
                    }
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    Hashtags (#)
                  </label>
                  <input
                    type="text"
                    value={
                      Array.isArray(formData.hashtags)
                        ? formData.hashtags.join(", ")
                        : formData.hashtags || ""
                    }
                    onChange={(e) =>
                      handleChange(
                        "hashtags",
                        e.target.value
                          .split(",")
                          .map((s: string) =>
                            s.trim().startsWith("#")
                              ? s.trim()
                              : `#${s.trim()}`,
                          )
                          .filter((s) => s !== "#"),
                      )
                    }
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest flex justify-between">
                    <span>Posts Relacionados Sugeridos</span>
                    <span className="text-[10px]">Max 3</span>
                  </label>
                  <div className="bg-[#111] border border-white/10 p-2 text-white text-sm max-h-32 overflow-y-auto custom-scrollbar">
                    {filteredRelatedPosts.length > 0 ? (
                      filteredRelatedPosts.map((g) => {
                        const isChecked = (formData.relatedPosts || []).includes(g.value);
                        const isMaxReached = (formData.relatedPosts || []).length >= 3 && !isChecked;
                        
                        return (
                          <label
                            key={g.value}
                            className={`flex items-center gap-2 py-1 ${isMaxReached ? 'opacity-50' : 'cursor-pointer'}`}
                          >
                            <input
                              type="checkbox"
                              disabled={isMaxReached}
                              checked={isChecked}
                              onChange={(e) => {
                                const current = formData.relatedPosts || [];
                                if (e.target.checked) {
                                  if (current.length < 3) {
                                    handleChange("relatedPosts", [...current, g.value]);
                                  }
                                } else {
                                  handleChange("relatedPosts", current.filter((id: string) => id !== g.value));
                                }
                              }}
                            />
                            <span className="truncate" title={g.label}>
                              {g.label}
                            </span>
                          </label>
                        );
                      })
                    ) : (
                      <span className="text-gray-500">
                        Nenhum post com as mesmas tags.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {activeTab === "seo" && (
              <div className="flex flex-col gap-5 font-barlow">
                <p className="text-xs text-gray-500">
                  Estes campos são preenchidos automaticamente com base no título e texto, mas você pode editá-los manualmente.
                </p>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    SEO Title
                  </label>
                  <input
                    type="text"
                    value={formData.seoTitle || ""}
                    onChange={(e) => handleChange("seoTitle", e.target.value)}
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    SEO Description
                  </label>
                  <textarea
                    value={formData.seoDescription || ""}
                    onChange={(e) =>
                      handleChange("seoDescription", e.target.value)
                    }
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm h-24 resize-none"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                    Palavras-Chave
                  </label>
                  <input
                    type="text"
                    value={formData.keywords || ""}
                    onChange={(e) => handleChange("keywords", e.target.value)}
                    className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                  />
                </div>

                <div className="border-t border-white/10 pt-4 mt-2">
                  <h4 className="text-sm font-oswald text-[#d10a0a] uppercase tracking-wider mb-3">
                    Indexação Geográfica (GEO / Local SEO)
                  </h4>
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                        Região (ex: BR-SP)
                      </label>
                      <input
                        type="text"
                        placeholder="BR-SP"
                        value={formData.geoRegion || ""}
                        onChange={(e) => handleChange("geoRegion", e.target.value)}
                        className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                        Localidade / Cidade
                      </label>
                      <input
                        type="text"
                        placeholder="São Paulo, Vila Buarque"
                        value={formData.geoPlacename || ""}
                        onChange={(e) => handleChange("geoPlacename", e.target.value)}
                        className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                        Coordenadas GEO (Lat;Long)
                      </label>
                      <input
                        type="text"
                        placeholder="-23.5426;-46.6496"
                        value={formData.geoPosition || ""}
                        onChange={(e) => handleChange("geoPosition", e.target.value)}
                        className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                        Endereço Físico Referencial
                      </label>
                      <input
                        type="text"
                        placeholder="R. Santa Isabel, 198, Vila Buarque, São Paulo, SP"
                        value={formData.geoAddress || ""}
                        onChange={(e) => handleChange("geoAddress", e.target.value)}
                        className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                      />
                    </div>
                  </div>
                </div>

                <div className="border-t border-white/10 pt-4 mt-2">
                  <h4 className="text-sm font-oswald font-bold text-[#d10a0a] uppercase tracking-wider mb-3">
                    Compartilhamento em Redes Sociais (Seção 12.5)
                  </h4>
                  
                  <div className="flex flex-col gap-4">
                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest flex justify-between">
                        <span>Imagem de Compartilhamento (Thumbnail, recomendação 1200x630px)</span>
                        {!formData.socialShareImage && (
                          <span className="text-[#3b4cff] font-barlow text-[10px] uppercase">Thumbnail Pendente</span>
                        )}
                      </label>
                      <div className="flex gap-4 items-start">
                        <div className="w-40 h-24 border border-white/10 bg-black overflow-hidden flex items-center justify-center shrink-0 rounded relative">
                          {formData.socialShareImage ? (
                            <img src={formData.socialShareImage} alt="Social Share Preview" className="w-full h-full object-cover" />
                          ) : (
                            <div className="text-[10px] text-gray-500 text-center p-2">Sem imagem de compartilhamento</div>
                          )}
                        </div>
                        <div className="flex flex-col gap-2">
                          <label className="bg-[#111] hover:bg-white/5 border border-white/20 text-white font-oswald text-xs uppercase px-4 py-2 rounded cursor-pointer transition-colors inline-block text-center">
                            <i className="ph ph-upload-simple mr-1"></i> Fazer Upload
                            <input
                              type="file"
                              className="hidden"
                              accept="image/*"
                              onChange={handleSocialShareImageUpload}
                            />
                          </label>
                          {formData.socialShareImage && (
                            <button
                              type="button"
                              onClick={() => handleChange("socialShareImage", "")}
                              className="text-red-500 hover:text-red-400 font-barlow text-[10px] uppercase text-left"
                            >
                              Remover Imagem
                            </button>
                          )}
                          <p className="text-[10px] text-gray-500">
                            Formatos aceitos: JPG, PNG, WebP. Proporção recomendada: 1200 x 630 pixels.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                        Título de Compartilhamento (WhatsApp / Redes)
                      </label>
                      <input
                        type="text"
                        placeholder={formData.seoTitle || formData.title || ""}
                        value={formData.socialShareTitle || ""}
                        onChange={(e) => handleChange("socialShareTitle", e.target.value)}
                        className="bg-[#111] border border-white/10 p-2 text-white text-sm"
                      />
                    </div>

                    <div className="flex flex-col gap-1">
                      <label className="text-xs text-gray-400 font-oswald uppercase tracking-widest">
                        Descrição de Compartilhamento (WhatsApp / Redes)
                      </label>
                      <textarea
                        placeholder={formData.seoDescription || ""}
                        value={formData.socialShareDesc || ""}
                        onChange={(e) => handleChange("socialShareDesc", e.target.value)}
                        className="bg-[#111] border border-white/10 p-2 text-white text-sm h-20 resize-none"
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {activeTab === "comments" && (
              <div className="flex flex-col gap-4 font-barlow">
                {comments.length === 0 ? (
                  <div className="text-gray-500 text-sm">
                    Nenhum comentário registrado.
                  </div>
                ) : (
                  comments.map((c) => (
                    <div
                      key={c.id}
                      className="bg-[#111] border border-white/10 p-3 rounded flex flex-col gap-2"
                    >
                      <div className="flex justify-between items-start">
                        <span className="text-[#d10a0a] font-oswald text-xs uppercase">
                          {c.userEmail}
                        </span>
                        <span className="text-gray-500 text-xs">
                          {new Date(c.createdAt).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                      <p className="text-gray-300 text-sm">{c.comment}</p>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        <div className="flex-1 bg-[#1A1A1A] overflow-y-auto flex flex-col items-center p-4">
          <div className="w-full max-w-[1000px] bg-[#0A0A0A] border border-white/10 shadow-2xl min-h-[800px] flex flex-col">
            <CustomWysiwyg
              value={formData.content || ""}
              onChange={(val) => handleChange("content", val)}
              onEditorReady={(ed) => (editorRef.current = ed)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
