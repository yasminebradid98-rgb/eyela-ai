"use client";
import { createContext, useContext, useEffect, useState } from "react";

export type Lang = "fr" | "ar";

export const translations = {
  fr: {
    // Navbar
    dashboard: "Tableau de bord",
    logout: "Déconnexion",
    topup: "recharger",
    // Login
    loginTitle: "Connexion",
    password: "Mot de passe",
    verifying: "Vérification...",
    signIn: "Se connecter",
    noAccount: "Pas encore de compte ?",
    register: "S'inscrire",
    loginError: "Erreur : ",
    // Register
    registerTitle: "Créer un compte",
    confirmPassword: "Confirmer mot de passe",
    loading: "Chargement...",
    registerBtn: "S'inscrire",
    passwordMismatch: "Les mots de passe ne correspondent pas !",
    registerSuccess: "✅ Inscription réussie ! Un lien de confirmation a été envoyé sur votre email. Cliquez dessus pour pouvoir vous connecter.",
    alreadyAccount: "Déjà un compte ?",
    // Pricing
    buyCredits: "Acheter des crédits",
    securePayment: "Paiement 100% sécurisé via",
    aiMessages: "messages IA",
    unlimited: "Illimité",
    buy: "Acheter",
    paymentError: "Erreur: ",
    paypartError: "Une erreur est survenue avec PayPart.",
    // Chat
    newChat: "Nouveau chat",
    history: "Historique",
    hello: "Bonjour !",
    chatSubtitle: "Besoin d'un script, d'un visuel ou d'analyser un PDF ?",
    aiThinking: "Brand AI réfléchit...",
    analyzing: "Analyse en cours...",
    askQuestion: "Posez votre question...",
    pdfReady: "PDF Prêt",
    confirmDelete: "Voulez-vous vraiment supprimer cette discussion ?",
    uploadError: "Erreur upload: ",
    pdfNotLoaded: "Le module PDF n'est pas encore chargé, réessayez dans un instant.",
    pdfSuccess: "PDF analysé avec succès ! Posez votre question.",
    pdfReadError: "Erreur lors de la lecture du contenu PDF.",
    pdfTransferError: "Erreur transfert PDF: ",
    analyzeDoc: "Analyse Document",
    imageShared: "Image partagée",
    pageLoading: "Chargement...",
    deleteError: "Erreur de suppression.",
  },
  ar: {
    // Navbar
    dashboard: "لوحة التحكم",
    logout: "تسجيل الخروج",
    topup: "شحن",
    // Login
    loginTitle: "تسجيل الدخول",
    password: "كلمة المرور",
    verifying: "جاري التحقق...",
    signIn: "دخول",
    noAccount: "ليس لديك حساب؟",
    register: "إنشاء حساب",
    loginError: "خطأ: ",
    // Register
    registerTitle: "إنشاء حساب",
    confirmPassword: "تأكيد كلمة المرور",
    loading: "جاري التحميل...",
    registerBtn: "تسجيل",
    passwordMismatch: "كلمات المرور غير متطابقة!",
    registerSuccess: "✅ تم التسجيل بنجاح! تم إرسال رابط التأكيد إلى بريدك الإلكتروني. انقر عليه لتتمكن من تسجيل الدخول.",
    alreadyAccount: "لديك حساب بالفعل؟",
    // Pricing
    buyCredits: "شراء رصيد",
    securePayment: "دفع آمن 100% عبر",
    aiMessages: "رسالة ذكاء اصطناعي",
    unlimited: "غير محدود",
    buy: "شراء",
    paymentError: "خطأ: ",
    paypartError: "حدث خطأ مع PayPart.",
    // Chat
    newChat: "محادثة جديدة",
    history: "السجل",
    hello: "مرحباً!",
    chatSubtitle: "هل تحتاج سكريبت، صورة، أو تحليل PDF؟",
    aiThinking: "Brand AI يفكر...",
    analyzing: "جاري التحليل...",
    askQuestion: "اطرح سؤالك...",
    pdfReady: "PDF جاهز",
    confirmDelete: "هل تريد حذف هذه المحادثة؟",
    uploadError: "خطأ في الرفع: ",
    pdfNotLoaded: "وحدة PDF لم تُحمَّل بعد، حاول مجدداً.",
    pdfSuccess: "تم تحليل PDF بنجاح! اطرح سؤالك.",
    pdfReadError: "خطأ في قراءة محتوى PDF.",
    pdfTransferError: "خطأ في نقل PDF: ",
    analyzeDoc: "تحليل المستند",
    imageShared: "صورة مشاركة",
    pageLoading: "جاري التحميل...",
    deleteError: "خطأ في الحذف.",
  },
};

type Translations = typeof translations.fr;

interface LanguageContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: Translations;
  isRtl: boolean;
}

const LanguageContext = createContext<LanguageContextType>({
  lang: "fr",
  setLang: () => {},
  t: translations.fr,
  isRtl: false,
});

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>("fr");

  useEffect(() => {
    const saved = localStorage.getItem("lang") as Lang | null;
    if (saved === "ar" || saved === "fr") setLangState(saved);
  }, []);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("lang", l);
  };

  const isRtl = lang === "ar";

  return (
    <LanguageContext.Provider value={{ lang, setLang, t: translations[lang], isRtl }}>
      <div dir={isRtl ? "rtl" : "ltr"} className={isRtl ? "font-arabic" : ""}>
        {children}
      </div>
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
