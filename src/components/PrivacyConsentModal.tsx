import { CheckCircle2, Lock, ShieldCheck, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { DEVELOPER_INFO } from '../game/constants';

export const PRIVACY_CONSENT_STORAGE_KEY = 'manseba_privacy_accepted_v1';

export function hasAcceptedPrivacyPolicy(): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false;
    return window.localStorage.getItem(PRIVACY_CONSENT_STORAGE_KEY) === '1';
  } catch {
    return false;
  }
}

export function savePrivacyPolicyAccepted(): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(PRIVACY_CONSENT_STORAGE_KEY, '1');
    }
  } catch {
    // Ignore storage errors
  }
}

interface PrivacyConsentModalProps {
  readOnly?: boolean;
  onAccept: () => void;
  onClose?: () => void;
}

export function PrivacyConsentModal({
  readOnly = false,
  onAccept,
  onClose,
}: PrivacyConsentModalProps) {
  const [declinedNotice, setDeclinedNotice] = useState(false);

  return (
    <div
      className="fixed inset-0 z-[70] bg-[#050811]/95 flex items-center justify-center p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="privacy-modal-title"
    >
      <div className="w-full max-w-lg max-h-[92dvh] bg-[#0d1320] border border-[#FACC15]/50 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 bg-[#090e1a] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="/icon-192.png"
              alt="Manseba"
              className="w-10 h-10 rounded-xl object-cover border-2 border-[#FACC15]/80 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-widest text-[#FACC15]">
                {DEVELOPER_INFO.studioName} · Manseba
              </div>
              <h2
                id="privacy-modal-title"
                className="font-display text-base sm:text-lg font-extrabold text-white leading-tight truncate"
              >
                Politique de confidentialité
              </h2>
            </div>
          </div>
          {readOnly && onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Fermer"
              className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="px-4 sm:px-6 py-4 overflow-y-auto flex-1 flex flex-col gap-3 text-xs sm:text-sm text-slate-300 leading-relaxed">
          <p className="text-slate-200">
            Bienvenue sur <strong className="text-white">Manseba</strong>. Avant de démarrer votre
            course entre Lubumbashi et Kolwezi, veuillez lire et accepter notre politique de
            confidentialité.
          </p>

          <div className="p-3.5 rounded-xl bg-[#11192b] border border-white/10 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-display font-bold text-white text-xs sm:text-sm">
              <Lock className="w-4 h-4 text-emerald-400 shrink-0" />
              1. Jeu 100 % local et hors ligne
            </div>
            <p className="text-xs text-slate-300">
              Manseba fonctionne entièrement sur votre appareil. Nous ne collectons, ne vendons et
              n&apos;envoyons aucune donnée personnelle (nom, localisation, contacts ou scores) vers
              des serveurs externes.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#11192b] border border-white/10 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-display font-bold text-white text-xs sm:text-sm">
              <ShieldCheck className="w-4 h-4 text-[#FACC15] shrink-0" />
              2. Sauvegarde sur votre téléphone
            </div>
            <p className="text-xs text-slate-300">
              Votre nom de pilote, votre progression (niveaux 1 à 100), vos étoiles, vos points, vos
              véhicules achetés et vos réglages (son, musique, inclinaison) sont enregistrés
              uniquement dans la mémoire locale de votre appareil. Vous pouvez réinitialiser votre
              record dans les réglages ou effacer les données de l&apos;application à tout moment.
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-[#11192b] border border-white/10 flex flex-col gap-2">
            <div className="flex items-center gap-2 font-display font-bold text-white text-xs sm:text-sm">
              <Smartphone className="w-4 h-4 text-sky-400 shrink-0" />
              3. Capteur d&apos;inclinaison (optionnel)
            </div>
            <p className="text-xs text-slate-300">
              Si vous activez la conduite par inclinaison, le capteur d&apos;orientation du téléphone
              est utilisé uniquement en temps réel pour diriger votre moto ou votre voiture. Aucune
              mesure n&apos;est stockée ni transmise. Vous pouvez activer ou désactiver cette option
              à tout moment pendant la partie.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#090e1a] border border-slate-800 text-[11px] text-slate-400">
            <strong className="text-slate-200">Éditeur :</strong> {DEVELOPER_INFO.studioName} —{' '}
            {DEVELOPER_INFO.developerName} &amp; {DEVELOPER_INFO.coDesignerName} (
            {DEVELOPER_INFO.location}). Contact : {DEVELOPER_INFO.email} · {DEVELOPER_INFO.phone}.
          </div>

          {declinedNotice && !readOnly && (
            <div className="p-3 rounded-xl bg-amber-950/70 border border-amber-500/70 text-amber-100 text-xs font-medium">
              L&apos;acceptation de la politique de confidentialité est requise pour enregistrer
              localement votre progression et jouer à Manseba.
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-[#090e1a] flex flex-col gap-2 shrink-0">
          {readOnly ? (
            <button
              type="button"
              onClick={onClose}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#FACC15] hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm transition-colors cursor-pointer"
            >
              Fermer
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={onAccept}
                className="w-full min-h-[46px] py-3 px-4 rounded-xl bg-[#FACC15] hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg transition-colors cursor-pointer"
              >
                <CheckCircle2 className="w-5 h-5 shrink-0" />
                J&apos;accepte et continuer
              </button>
              <button
                type="button"
                onClick={() => setDeclinedNotice(true)}
                className="w-full py-2 px-3 rounded-lg text-xs font-semibold text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
              >
                Refuser
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
