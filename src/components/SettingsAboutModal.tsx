import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Info,
  Mail,
  MapPin,
  MessageCircle,
  Music,
  Phone,
  RotateCcw,
  Settings,
  ShieldCheck,
  Smartphone,
  Trash2,
  User,
  Volume2,
  VolumeX,
  Wrench,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { soundEngine } from '../game/audio';
import { DEVELOPER_INFO } from '../game/constants';

interface SettingsAboutModalProps {
  initialTab?: 'settings' | 'about';
  muted: boolean;
  musicEnabled: boolean;
  gyroEnabled: boolean;
  highScore: number;
  onToggleMute: () => void;
  onToggleMusic: () => void;
  onToggleGyro: () => void;
  onResetHighScore: () => void;
  onOpenPrivacyPolicy?: () => void;
  onOpenHowToPlay?: () => void;
  onClose: () => void;
}

export function SettingsAboutModal({
  initialTab = 'settings',
  muted,
  musicEnabled,
  gyroEnabled,
  highScore,
  onToggleMute,
  onToggleMusic,
  onToggleGyro,
  onResetHighScore,
  onOpenPrivacyPolicy,
  onOpenHowToPlay,
  onClose,
}: SettingsAboutModalProps) {
  const trackInfo = soundEngine.getCurrentTrackInfo();
  const [tab, setTab] = useState<'settings' | 'about'>(initialTab);
  const [confirmReset, setConfirmReset] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const handleCopy = (key: string, value: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(value).catch(() => {});
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 1800);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
    >
      <div className="w-full max-w-xl bg-[#0d1118] border border-slate-700 rounded-lg shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex items-center justify-between gap-4">
          <h2 id="settings-modal-title" className="font-display text-lg font-extrabold text-white tracking-tight">
            Réglages &amp; Concepteurs
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer"
            className="w-10 h-10 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="px-5 pt-4">
          <div className="grid grid-cols-2 gap-1.5 p-1 bg-[#080b10] border border-slate-800 rounded-md">
            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`min-h-[40px] py-2 px-3 rounded text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                tab === 'settings'
                  ? 'bg-[#FACC15] text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Settings className="w-4 h-4" />
              Réglages
            </button>
            <button
              type="button"
              onClick={() => setTab('about')}
              className={`min-h-[40px] py-2 px-3 rounded text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                tab === 'about'
                  ? 'bg-[#FACC15] text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Info className="w-4 h-4" />
              À propos · Smart Solution
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-5 overflow-y-auto flex-1 flex flex-col gap-4">
          {tab === 'settings' ? (
            <>
              {/* Audio Setting */}
              <div className="p-4 rounded-md bg-[#121823] border border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    Son du jeu &amp; moteur
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {muted
                      ? 'Le son et le bruit du moteur sont coupés.'
                      : 'Effets sonores et régime moteur activés.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleMute}
                  className={`min-h-[42px] px-4 py-2 rounded text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    muted
                      ? 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
                      : 'bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 border border-emerald-500/60'
                  }`}
                >
                  {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                  {muted ? 'Son coupé' : 'Son activé'}
                </button>
              </div>

              {/* Traditional African Music Setting */}
              <div className="p-4 rounded-md bg-[#121823] border border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    Musique africaine (change à chaque niveau)
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {musicEnabled
                      ? `Piste Niv.${trackInfo.level} : ${trackInfo.title} · ${trackInfo.style}`
                      : 'Musique de fond en pause.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleMusic}
                  className={`min-h-[42px] px-4 py-2 rounded text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    musicEnabled
                      ? 'bg-amber-500/20 hover:bg-amber-500/30 text-[#FACC15] border border-[#FACC15]/60'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  }`}
                >
                  <Music className="w-4 h-4" />
                  {musicEnabled ? 'Activée' : 'Coupée'}
                </button>
              </div>

              {/* Tilt / Gyroscope Steering Setting */}
              <div className="p-4 rounded-md bg-[#121823] border border-slate-800 flex items-center justify-between gap-4">
                <div>
                  <div className="font-display font-bold text-sm text-white">
                    Conduite par inclinaison (Téléphone)
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">
                    {gyroEnabled
                      ? 'Penchez le téléphone à droite ou à gauche pour diriger la moto.'
                      : 'Inclinaison désactivée (boutons tactiles / clavier uniquement).'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onToggleGyro}
                  className={`min-h-[42px] px-4 py-2 rounded text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    gyroEnabled
                      ? 'bg-sky-500/20 hover:bg-sky-500/30 text-sky-300 border border-sky-500/60'
                      : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700'
                  }`}
                >
                  <Smartphone className="w-4 h-4" />
                  {gyroEnabled ? 'Activée' : 'Désactivée'}
                </button>
              </div>

              {/* Local Mode & Record Reset */}
              <div className="p-4 rounded-md bg-[#121823] border border-slate-800 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <div className="font-display font-bold text-sm text-white">
                      Sauvegarde locale &amp; Record
                    </div>
                    <div className="text-xs text-slate-400 mt-0.5">
                      Jeu 100 % local · Meilleur score actuel :{' '}
                      <span className="font-mono-num text-[#FACC15] font-semibold">
                        {highScore.toLocaleString('fr-FR')}
                      </span>
                    </div>
                  </div>
                  {!confirmReset ? (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      disabled={highScore === 0}
                      className="min-h-[40px] px-3.5 py-2 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Réinitialiser
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onResetHighScore();
                        setConfirmReset(false);
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Confirmer
                    </button>
                  )}
                </div>
              </div>

              {/* Controls Summary */}
              <div className="p-4 rounded-md bg-[#121823] border border-slate-800 text-xs text-slate-300 flex flex-col gap-2">
                <div className="font-display font-bold text-sm text-white">Commandes simplifiées</div>
                <p>
                  Clavier : Flèches Gauche/Droite ou Q/D pour diriger · Haut/Z pour le Boost ·
                  Bas/S pour ralentir · E pour la Sirène anti-Kuluna / anti-Biongozis · M pour
                  changer la météo (Jour / Pluie / Nuit) · C pour la caméra · Espace/P pour pause.
                </p>
                <p>
                  Mobile : Conduite simplifiée à 1 rangée (Gauche · Sirène · Boost · Droite),
                  glisser directement sur la route, ou inclinaison du téléphone.
                </p>
                {onOpenHowToPlay && (
                  <button
                    type="button"
                    onClick={onOpenHowToPlay}
                    className="mt-1 self-start px-3 py-1.5 rounded bg-slate-800 hover:bg-slate-700 text-[#FACC15] font-bold text-xs transition-colors cursor-pointer"
                  >
                    Ouvrir le guide « Comment jouer »
                  </button>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Smart Solution / Designers Identity Card */}
              <div className="p-4 rounded-md bg-[#121823] border border-[#FACC15]/50 flex flex-col gap-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-col gap-2">
                    <div className="text-[11px] font-bold tracking-wider text-[#FACC15] uppercase">
                      Studio &amp; Conception · {DEVELOPER_INFO.studioName}
                    </div>
                    <div>
                      <div className="font-display text-lg font-extrabold text-white">
                        {DEVELOPER_INFO.developerName}
                      </div>
                      <div className="text-xs text-sky-300 font-semibold">
                        {DEVELOPER_INFO.role}
                      </div>
                    </div>
                    <div className="pt-2 border-t border-slate-800/80">
                      <div className="font-display text-base font-extrabold text-white">
                        {DEVELOPER_INFO.coDesignerName}
                      </div>
                      <div className="text-xs text-amber-300 font-semibold">
                        {DEVELOPER_INFO.coDesignerRole}
                      </div>
                    </div>
                  </div>
                  <div className="px-2.5 py-1.5 rounded bg-[#1D4ED8] text-[#FACC15] font-display font-extrabold text-xs shrink-0">
                    RDC
                  </div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{DEVELOPER_INFO.bio}</p>

                <div className="pt-3 border-t border-slate-800 flex flex-col gap-2 text-xs text-slate-300">
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div>
                      <div className="font-semibold text-white">{DEVELOPER_INFO.location}</div>
                      <div className="text-slate-400">{DEVELOPER_INFO.coverage}</div>
                    </div>
                  </div>

                  {/* Direct Phone / WhatsApp */}
                  <div className="flex items-center justify-between gap-2 bg-[#0b0f16] border border-slate-800 rounded px-3 py-2">
                    <a
                      href={DEVELOPER_INFO.whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center gap-2 text-emerald-300 hover:text-emerald-200 font-semibold min-w-0"
                    >
                      <Phone className="w-4 h-4 shrink-0" />
                      <span className="truncate font-mono-num">
                        WhatsApp / Airtel : {DEVELOPER_INFO.phone}
                      </span>
                      <ExternalLink className="w-3.5 h-3.5 shrink-0 opacity-75" />
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy('phone', DEVELOPER_INFO.phone)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'phone' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          Copié
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copier
                        </>
                      )}
                    </button>
                  </div>

                  {/* Email */}
                  <div className="flex items-center justify-between gap-2 bg-[#0b0f16] border border-slate-800 rounded px-3 py-2">
                    <a
                      href={`mailto:${DEVELOPER_INFO.email}`}
                      className="flex items-center gap-2 text-sky-300 hover:text-sky-200 font-semibold min-w-0"
                    >
                      <Mail className="w-4 h-4 shrink-0" />
                      <span className="truncate">{DEVELOPER_INFO.email}</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => handleCopy('email', DEVELOPER_INFO.email)}
                      className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-semibold flex items-center gap-1 shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'email' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          Copié
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          Copier
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>

              {/* Official Links & WhatsApp Channel */}
              <div className="p-4 rounded-md bg-[#121823] border border-slate-800 flex flex-col gap-2.5">
                <div className="font-display font-bold text-sm text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-[#FACC15]" />
                  Liens officiels Smart Solution
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <a
                    href={DEVELOPER_INFO.websitePrimary}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-2 rounded bg-[#0b0f16] border border-slate-700 hover:border-[#FACC15] text-slate-100 font-semibold flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="truncate">Site principal (Netlify)</span>
                    <ExternalLink className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                  </a>
                  <a
                    href={DEVELOPER_INFO.websiteCloud}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3 py-2 rounded bg-[#0b0f16] border border-slate-700 hover:border-[#FACC15] text-slate-100 font-semibold flex items-center justify-between gap-2 transition-colors"
                  >
                    <span className="truncate">Portail Cloud Smart Solution</span>
                    <ExternalLink className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                  </a>
                </div>
                <a
                  href={DEVELOPER_INFO.whatsappChannelUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[40px] px-3 py-2 rounded bg-emerald-600/20 border border-emerald-500/50 hover:bg-emerald-600/30 text-emerald-200 text-xs font-bold flex items-center justify-between gap-2 transition-colors"
                >
                  <span className="flex items-center gap-2">
                    <MessageCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                    Rejoindre la Chaîne WhatsApp officielle Smart Solution
                  </span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              </div>

              {/* Services & Pillars */}
              <div className="p-4 rounded-md bg-[#121823] border border-slate-800 flex flex-col gap-3 text-xs">
                <div>
                  <div className="font-display font-bold text-sm text-white flex items-center gap-2 mb-1.5">
                    <Wrench className="w-4 h-4 text-[#FACC15]" />
                    Services &amp; Solutions Proposées
                  </div>
                  <ul className="flex flex-col gap-1 text-slate-300 list-disc pl-4">
                    {DEVELOPER_INFO.services.map((service) => (
                      <li key={service}>{service}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2.5 border-t border-slate-800">
                  <div className="font-display font-bold text-sm text-white flex items-center gap-2 mb-1.5">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    Engagements &amp; Architecture Locale
                  </div>
                  <ul className="flex flex-col gap-1 text-slate-300 list-disc pl-4">
                    {DEVELOPER_INFO.pillars.map((pillar) => (
                      <li key={pillar}>{pillar}</li>
                    ))}
                  </ul>
                </div>

                <div className="pt-2.5 border-t border-slate-800 text-slate-400 flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-[#FACC15] shrink-0" />
                    {DEVELOPER_INFO.appName} · Version {DEVELOPER_INFO.version}
                  </span>
                  {onOpenPrivacyPolicy && (
                    <button
                      type="button"
                      onClick={onOpenPrivacyPolicy}
                      className="text-sky-300 hover:text-sky-200 underline font-semibold text-xs cursor-pointer"
                    >
                      Politique de confidentialité
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
