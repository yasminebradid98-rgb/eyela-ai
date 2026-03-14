'use client';
import { useState, useEffect, useRef } from 'react';
import { createClient } from '../../utils/supabase/client';
import Navbar from '../../components/nav'; 
import Link from 'next/link';

export default function ChatPage() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(true);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [user, setUser] = useState<any>(null);
  const [credits, setCredits] = useState<number | null>(null);
  const [chats, setChats] = useState<any[]>([]); 
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [messages, setMessages] = useState<{role: string, content: string, imageUrl?: string | null}[]>([]); 
  const [message, setMessage] = useState('');

  const supabase = createClient();

  // États pour les fichiers
  const [uploading, setUploading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [pdfLoading, setPdfLoading] = useState(false);
  const [extractedText, setExtractedText] = useState<string | null>(null);
  const [pdfjs, setPdfjs] = useState<any>(null);

  // 1. Chargement dynamique de PDF.js pour éviter l'erreur DOMMatrix (SSR)
  useEffect(() => {
    const loadPdfJS = async () => {
      const pdfjsLib = await import('pdfjs-dist');
      // Utilisation de unpkg pour garantir la correspondance de version
      pdfjsLib.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjsLib.version}/build/pdf.worker.min.mjs`;
      setPdfjs(pdfjsLib);
    };
    loadPdfJS();
  }, []);

  // 2. Fonction d'upload d'image
  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploading(true);
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random()}.${fileExt}`;
      const filePath = `${user.id}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('chat-images')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data } = supabase.storage.from('chat-images').getPublicUrl(filePath);
      setSelectedImage(data.publicUrl);
    } catch (error: any) {
      alert("Erreur upload: " + error.message);
    } finally {
      setUploading(false);
    }
  };

  // 3. Fonction d'upload et extraction de texte PDF
  const handlePdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !pdfjs || file.type !== 'application/pdf') {
        if (!pdfjs) alert("Le module PDF n'est pas encore chargé, réessayez dans un instant.");
        return;
    }

    try {
      setPdfLoading(true);
      
      // Upload vers Supabase (chat-docs doit être créé au préalable)
      const filePath = `${user.id}/${Math.random()}.pdf`;
      await supabase.storage.from('chat-docs').upload(filePath, file);

      const reader = new FileReader();
      reader.onload = async () => {
        try {
            const typedarray = new Uint8Array(reader.result as ArrayBuffer);
            const pdf = await pdfjs.getDocument(typedarray).promise;
            let fullText = "";
            
            for (let i = 1; i <= pdf.numPages; i++) {
              const page = await pdf.getPage(i);
              const textContent = await page.getTextContent();
              fullText += textContent.items.map((item: any) => item.str).join(" ") + "\n";
            }
            
            setExtractedText(fullText);
            alert("PDF analysé avec succès ! Posez votre question.");
        } catch (err) {
            alert("Erreur lors de la lecture du contenu PDF.");
        }
      };
      reader.readAsArrayBuffer(file);

    } catch (error: any) {
      alert("Erreur transfert PDF: " + error.message);
    } finally {
      setPdfLoading(false);
    }
  };

  // Initialisation utilisateur
  useEffect(() => {
    const initChat = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        window.location.href = '/login';
        return;
      }
      setUser(user);

      const { data: profile } = await supabase.from('profiles').select('credits').eq('id', user.id).single();
      setCredits(profile?.credits || 0);

      const { data: chatHistory } = await supabase
        .from('chats')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      setChats(chatHistory || []);
      setLoading(false);
    };
    initChat();
  }, []);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isTyping]);

  const loadOldChat = async (chatId: string) => {
    setCurrentChatId(chatId);
    const { data: oldMessages, error } = await supabase
      .from('messages')
      .select('role, content')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true });
    
    if (!error) setMessages(oldMessages || []);
  };

  const startNewChat = () => {
    setCurrentChatId(null);
    setMessages([]);
    setMessage('');
    setExtractedText(null);
    setSelectedImage(null);
  };

  const deleteChat = async (e: React.MouseEvent, chatId: string) => {
    e.stopPropagation();
    if (!confirm("Voulez-vous vraiment supprimer cette discussion ?")) return;
    try {
      await supabase.rpc('delete_chat_secure', {
        chat_id_to_delete: chatId,
        user_id_auth: user.id
      });
      setChats(prev => prev.filter(c => c.id !== chatId));
      if (currentChatId === chatId) startNewChat();
    } catch (error: any) {
      alert("Erreur de suppression.");
    }
  };

  const getPollinationsUrl = (textFromGroq: string) => {
    const cleanPrompt = textFromGroq.replace("GENERATE_IMAGE:", "").trim();
    return `/api/proxy-image?prompt=${encodeURIComponent(cleanPrompt)}`;
  };

  const handleSendMessage = async () => {
    if ((!message.trim() && !selectedImage && !extractedText) || credits === 0 || isTyping) return;

    const userQuery = message;
    const imageUrlToSend = selectedImage;
    const pdfTextToSend = extractedText;
    
    setMessage('');
    setSelectedImage(null);
    setExtractedText(null);
    
    let chatId = currentChatId;

    if (!chatId) {
      const title = userQuery.trim() ? userQuery.substring(0, 30) : (pdfTextToSend ? "Analyse Document" : "Image partagée");
      const { data: newChat } = await supabase.from('chats').insert([{ user_id: user.id, title: title }]).select().single();
      if (!newChat) return;
      chatId = newChat.id;
      setCurrentChatId(chatId);
      setChats(prev => [newChat, ...prev]);
    }

    const userDisplayContent = pdfTextToSend 
        ? `${userQuery} [Document PDF joint]`.trim() 
        : (imageUrlToSend ? `${userQuery} [Image jointe]`.trim() : userQuery);

    setMessages(prev => [...prev, { role: 'user', content: userDisplayContent, imageUrl: imageUrlToSend }]);
    setIsTyping(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          message: userQuery, 
          userId: user.id, 
          chatId: chatId,
          imageUrl: imageUrlToSend,
          pdfText: pdfTextToSend // On envoie le texte extrait ici
        }),
      });

      const data = await response.json();
      if (data.response) {
        setMessages(prev => [...prev, { role: 'model', content: data.response }]);
        setCredits(prev => (prev !== null ? prev - 1 : 0));
      }
    } catch (err: any) {
      console.error(err);
    } finally {
      setIsTyping(false);
    }
  };

  if (loading && messages.length === 0) return (
    <div className="h-screen bg-[#131314] flex items-center justify-center text-white italic">Chargement...</div>
  );

  return (
    <div className="flex h-screen bg-background text-foreground overflow-hidden transition-colors duration-300">
      
      {/* SIDEBAR */}
      <aside className={`${isSidebarOpen ? 'w-72' : 'w-0'} transition-all duration-300 bg-card flex flex-col border-r border-border relative overflow-hidden`}>
        <div className="p-4">
          <button onClick={startNewChat} className="flex items-center gap-3 px-4 py-3 bg-background border border-border hover:opacity-80 rounded-full text-sm font-medium transition w-full">
            <span>+</span> Nouveau chat
          </button>
        </div>
        <div className="flex-1 overflow-y-auto px-3 space-y-1 text-white">
          <p className="px-4 text-[10px] font-bold opacity-40 mb-2 uppercase tracking-widest">Historique</p>
          {chats.map((c) => (
            <div key={c.id} className="group relative text-white">
              <button
                onClick={() => loadOldChat(c.id)}
                className={`w-full text-left p-3 pr-10 rounded-xl text-sm truncate transition-colors ${
                  currentChatId === c.id ? 'bg-blue-600/10 text-blue-500 font-bold' : 'opacity-70 hover:bg-background'
                }`}
              >
                💬 {c.title}
              </button>
              <button onClick={(e) => deleteChat(e, c.id)} className="absolute right-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-red-500 transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
          ))}
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <div className="flex-1 flex flex-col relative min-w-0">
        <Navbar />
        
        <main ref={scrollRef} className="flex-1 overflow-y-auto p-4 md:p-10 bg-background">
          <div className="max-w-3xl mx-auto">
            {messages.length === 0 ? (
              <div className="h-[60vh] flex flex-col items-center justify-center text-center opacity-40">
                <h2 className="text-4xl font-bold mb-2">Bonjour !</h2>
                <p>Besoin d'un script, d'un visuel ou d'analyser un PDF ?</p>
              </div>
            ) : (
              <div className="space-y-6 text-white">
                {messages.map((m, i) => (
                  <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`p-4 rounded-2xl ${m.role === 'user' ? 'bg-blue-600 text-white shadow-md max-w-[85%]' : 'bg-card border border-border w-full shadow-sm text-foreground'}`}>
                      
                      {m.role === 'model' && m.content.includes("GENERATE_IMAGE:") ? (
                        <div className="flex flex-col gap-2 items-start">
                          <div className="relative group max-w-[420px] w-full rounded-xl overflow-hidden border border-border bg-black/5 shadow-sm">
                            <img 
                              src={getPollinationsUrl(m.content)} 
                              alt="Visuel Marketing"
                              className="w-full h-auto block"
                            />
                            <div className="absolute bottom-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                <button onClick={async (e) => {
                                    e.preventDefault();
                                    const res = await fetch(getPollinationsUrl(m.content));
                                    const blob = await res.blob();
                                    const url = window.URL.createObjectURL(blob);
                                    const a = document.createElement('a');
                                    a.href = url;
                                    a.download = `brand-ai-design.png`;
                                    a.click();
                                }} className="p-2 bg-black/50 text-white rounded-lg hover:bg-black/80">⬇</button>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <p className="text-base leading-relaxed whitespace-pre-wrap">{m.content}</p>
                      )}
                    </div>
                  </div>
                ))}
                {isTyping && <div className="text-sm text-blue-500 animate-pulse ml-4 italic">Brand AI réfléchit...</div>}
              </div>
            )}
          </div>
        </main>

        {/* INPUT FOOTER */}
        <footer className="p-4 md:p-8 bg-background border-t border-border/50">
          <div className="max-w-3xl mx-auto relative">
            
            {/* APERÇUS (Image ou PDF) */}
            <div className="flex gap-2 absolute -top-24 left-0">
                {selectedImage && (
                <div className="p-2 bg-card border border-border rounded-xl shadow-lg flex items-center gap-3">
                    <img src={selectedImage} alt="Preview" className="h-16 w-16 object-cover rounded-lg" />
                    <button onClick={() => setSelectedImage(null)} className="text-red-500 p-1">✕</button>
                </div>
                )}
                {extractedText && (
                <div className="p-2 bg-card border border-border rounded-xl shadow-lg flex items-center gap-3">
                    <div className="h-16 w-16 flex items-center justify-center bg-blue-500/10 rounded-lg text-2xl">📄</div>
                    <div className="text-xs">PDF Prêt</div>
                    <button onClick={() => setExtractedText(null)} className="text-red-500 p-1">✕</button>
                </div>
                )}
            </div>

            <div className="flex items-center gap-2">
              {/* BOUTON PDF */}
              <label className={`cursor-pointer p-4 bg-card border border-border rounded-2xl hover:bg-muted transition-all flex-shrink-0 ${pdfLoading ? 'animate-pulse' : ''}`}>
                <input type="file" className="hidden" onChange={handlePdfUpload} accept=".pdf" />
                <span className="text-xl">📄</span>
              </label>

              {/* BOUTON IMAGE */}
              <label className={`cursor-pointer p-4 bg-card border border-border rounded-2xl hover:bg-muted transition-all flex-shrink-0 ${uploading ? 'animate-pulse opacity-50' : ''}`}>
                <input type="file" className="hidden" onChange={handleImageUpload} accept="image/*" disabled={uploading} />
                <svg className="w-6 h-6 text-foreground/60" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" /></svg>
              </label>

              <div className="relative flex-1">
                <input 
                  type="text" 
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                  className="w-full bg-card text-foreground p-5 pr-16 rounded-3xl border border-border outline-none"
                  placeholder={uploading || pdfLoading ? "Analyse en cours..." : "Posez votre question..."}
                />
                <button 
                  onClick={handleSendMessage} 
                  disabled={isTyping || uploading || pdfLoading}
                  className="absolute right-3 top-1/2 -translate-y-1/2 bg-blue-600 text-white p-3 rounded-2xl disabled:opacity-50"
                > ▲ </button>
              </div>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}