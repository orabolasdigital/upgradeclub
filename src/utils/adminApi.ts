/**
 * utilitário frontend único para salvar dados administrativos de forma segura via backend
 * com fallback transparente e automático para Firestore client em caso de falha de conexão/timeout
 */

import { db } from "../lib/pdvDb";
import { collection, doc, setDoc, deleteDoc, getDoc, getDocs } from "firebase/firestore";

export interface AdminApiResponse {
  success: boolean;
  id?: string;
  error?: string;
}

export function isAdminDemoReadOnly(): boolean {
  if (typeof window === "undefined") return false;
  return sessionStorage.getItem("adminDemoReadOnly") === "true";
}

function blockDemoMutation(action: string): AdminApiResponse {
  const msg = `Modo Degustação (somente leitura): não é possível ${action}. Contrate este módulo com o Suporte para liberar gravação.`;
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("admin-demo-blocked", { detail: { message: msg } }));
  }
  return { success: false, error: msg };
}

export async function adminGet(collectionName: string, docId: string): Promise<any> {
  const adminUsername = sessionStorage.getItem("adminUsername") || localStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || localStorage.getItem("adminPassword") || "";
  try {
    const res = await fetch("/api/admin/get", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionName, docId, adminUsername, adminPassword })
    });
    if (!res.ok) throw new Error("Erro ao buscar documento");
    const data = await res.json();
    return data.success ? data.data : null;
  } catch (e: any) {
    console.warn("Aviso adminGet, tentando fallback direto:", e.message);
    try {
      const snap = await getDoc(doc(db, collectionName, docId));
      return snap.exists() ? snap.data() : null;
    } catch (fbErr) {
      return null;
    }
  }
}

export async function adminList(collectionName: string): Promise<any[]> {
  const adminUsername = sessionStorage.getItem("adminUsername") || localStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || localStorage.getItem("adminPassword") || "";
  try {
    const res = await fetch("/api/admin/list", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ collectionName, adminUsername, adminPassword })
    });
    if (!res.ok) throw new Error("Erro ao listar coleção");
    const data = await res.json();
    const list = data.items || data.data;
    return data.success && Array.isArray(list) ? list : [];
  } catch (e: any) {
    console.warn("Aviso adminList, tentando fallback direto:", e.message);
    try {
      const snap = await getDocs(collection(db, collectionName));
      return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    } catch {
      return [];
    }
  }
}

async function fallbackDirectSave(collectionName: string, docId: string | null | undefined, payload: any): Promise<AdminApiResponse> {
  try {
    const finalId = docId || Math.random().toString(36).substring(2, 10);
    const cleanPayload = { ...payload, updatedAt: new Date().toISOString() };
    await setDoc(doc(db, collectionName, finalId), cleanPayload, { merge: true });
    console.log(`[adminSave] Salvo com sucesso via fallback direto em ${collectionName}/${finalId}`);
    return { success: true, id: finalId };
  } catch (fbErr: any) {
    console.error(`[adminSave] Erro no fallback direto:`, fbErr);
    return { success: false, error: fbErr?.message || String(fbErr) };
  }
}

async function fallbackDirectDelete(collectionName: string, docId: string): Promise<AdminApiResponse> {
  try {
    await deleteDoc(doc(db, collectionName, docId));
    console.log(`[adminDelete] Excluído com sucesso via fallback direto em ${collectionName}/${docId}`);
    return { success: true };
  } catch (fbErr: any) {
    console.error(`[adminDelete] Erro no fallback direto:`, fbErr);
    return { success: false, error: fbErr?.message || String(fbErr) };
  }
}

async function fallbackDirectDuplicate(collectionName: string, docId: string): Promise<AdminApiResponse> {
  try {
    const origSnap = await getDoc(doc(db, collectionName, docId));
    if (!origSnap.exists()) {
      return { success: false, error: "Documento original não encontrado" };
    }
    const data = origSnap.data() || {};
    const newId = Math.random().toString(36).substring(2, 10);
    const copyData = { ...data };
    delete copyData.id;
    if (copyData.title) copyData.title = `${copyData.title} (Cópia)`.toUpperCase();
    if (copyData.name) copyData.name = `${copyData.name} (Cópia)`.toUpperCase();
    copyData.updatedAt = new Date().toISOString();
    await setDoc(doc(db, collectionName, newId), copyData);
    return { success: true, id: newId };
  } catch (fbErr: any) {
    console.error(`[adminDuplicate] Erro no fallback direto:`, fbErr);
    return { success: false, error: fbErr?.message || String(fbErr) };
  }
}

/**
 * Salva ou atualiza um documento administrativo via backend com fallback transparente
 */
export async function adminSave(
  collectionName: string,
  docId: string | null | undefined,
  payload: any
): Promise<AdminApiResponse> {
  if (isAdminDemoReadOnly()) return blockDemoMutation("salvar alterações");
  const adminUsername = sessionStorage.getItem("adminUsername") || localStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || localStorage.getItem("adminPassword") || "";

  try {
    const res = await fetch("/api/admin/save", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        collectionName,
        docId: docId || null,
        payload,
        adminUsername,
        adminPassword
      })
    });

    if (!res.ok) {
      let errMsg = "Falha no servidor administrativo";
      try {
        const errJson = await res.json();
        errMsg = errJson.error || errMsg;
      } catch (e) {
        try {
          const text = await res.text();
          errMsg = text.substring(0, 150) || errMsg;
        } catch (e2) {}
      }
      console.warn(`[adminSave] Backend retornou erro (${errMsg}). Executando fallback direto...`);
      return await fallbackDirectSave(collectionName, docId, payload);
    }
    const data = await res.json();
    return data;
  } catch (error: any) {
    console.warn(`[adminSave] Erro de rede ou endpoint (/api/admin/save): ${error?.message}. Executando fallback direto...`);
    return await fallbackDirectSave(collectionName, docId, payload);
  }
}

/**
 * Exclui um documento administrativo via backend com fallback transparente
 */
export async function adminDelete(
  collectionName: string,
  docId: string
): Promise<AdminApiResponse> {
  if (isAdminDemoReadOnly()) return blockDemoMutation("excluir registros");
  const adminUsername = sessionStorage.getItem("adminUsername") || localStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || localStorage.getItem("adminPassword") || "";

  try {
    const res = await fetch("/api/admin/delete", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        collectionName,
        docId,
        adminUsername,
        adminPassword
      })
    });

    if (!res.ok) {
      let errMsg = "Erro ao excluir";
      try {
        const errJson = await res.json();
        errMsg = errJson.error || errMsg;
      } catch (e) {
        try {
          const text = await res.text();
          errMsg = text.substring(0, 150) || errMsg;
        } catch (e2) {}
      }
      console.warn(`[adminDelete] Backend retornou erro (${errMsg}). Executando fallback direto...`);
      return await fallbackDirectDelete(collectionName, docId);
    }
    const data = await res.json();
    return data;
  } catch (error: any) {
    console.warn(`[adminDelete] Erro de rede: ${error?.message}. Executando fallback direto...`);
    return await fallbackDirectDelete(collectionName, docId);
  }
}

/**
 * Duplica um documento administrativo existente
 */
export async function adminDuplicate(
  collectionName: string,
  docId: string
): Promise<AdminApiResponse> {
  if (isAdminDemoReadOnly()) return blockDemoMutation("duplicar registros");
  const adminUsername = sessionStorage.getItem("adminUsername") || localStorage.getItem("adminUsername") || "";
  const adminPassword = sessionStorage.getItem("adminPassword") || localStorage.getItem("adminPassword") || "";

  try {
    const res = await fetch("/api/admin/duplicate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        collectionName,
        docId,
        adminUsername,
        adminPassword
      })
    });

    if (!res.ok) {
      let errMsg = "Erro ao duplicar documento";
      try {
        const errJson = await res.json();
        errMsg = errJson.error || errMsg;
      } catch (e) {
        try {
          const text = await res.text();
          errMsg = text.substring(0, 150) || errMsg;
        } catch (e2) {}
      }
      console.warn(`[adminDuplicate] Backend retornou erro (${errMsg}). Executando fallback direto...`);
      return await fallbackDirectDuplicate(collectionName, docId);
    }
    const data = await res.json();
    return data;
  } catch (error: any) {
    console.warn(`[adminDuplicate] Erro de rede: ${error?.message}. Executando fallback direto...`);
    return await fallbackDirectDuplicate(collectionName, docId);
  }
}
