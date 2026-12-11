"use client";
/**
 * Éditeur BBCode du site : le composant du paquet @bbfrance/bbcode, branché sur les services du site :
 * envoi des photos vers ImgBB (`uploadImageFile`), recherche des sujets du forum et des membres (routes /api), lecture
 * des schémas BBScheme pour l'aperçu.
 */
import { BBCodeEditor as SharedBBCodeEditor, type BBCodeEditorProps, type BBCodeEditorServices, type FoundMember, type FoundTopic } from "@bbfrance/bbcode/react";
import { getBoardState } from "@/app/bbschemeBoardActions";
import { uploadImageFile } from "@/common/utils/imageUpload";
import { IMAGE_UPLOAD_MAX_BYTES } from "@bbfrance/image-upload";

/** Lit une liste en JSON ; une réponse inattendue donne une liste vide. */
async function fetchList<T>(url: string): Promise<T[]> {
  const res = await fetch(url);
  const data: unknown = await res.json();
  return Array.isArray(data) ? (data as T[]) : [];
}

const SITE_SERVICES: BBCodeEditorServices = {
  uploadImage: uploadImageFile,
  imageMaxBytes: IMAGE_UPLOAD_MAX_BYTES,
  searchTopics: (query) => fetchList<FoundTopic>(`/api/forum/topics/search?q=${encodeURIComponent(query)}`),
  searchMembers: (query) => fetchList<FoundMember>(`/api/users/search?q=${encodeURIComponent(query)}`),
  loadBoard: getBoardState,
};

export default function BBCodeEditor(props: Omit<BBCodeEditorProps, "services">) {
  return <SharedBBCodeEditor {...props} services={SITE_SERVICES} />;
}
