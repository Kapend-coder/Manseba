import {
  AlertTriangle,
  ArrowLeftRight,
  CloudRain,
  Coins,
  Flag,
  Fuel,
  Keyboard,
  Moon,
  Music,
  Play,
  ShieldAlert,
  Siren,
  Smartphone,
  Sun,
  Trophy,
  X,
  Zap,
} from 'lucide-react';

interface HowToPlayModalProps {
  onClose: () => void;
  onStartNow?: () => void;
}

export function HowToPlayModal({ onClose, onStartNow }: HowToPlayModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/88 flex items-center justify-center p-3 sm:p-5 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="how-to-play-title"
    >
      <div className="w-full max-w-2xl max-h-[92dvh] bg-[#0d1320] border border-white/20 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-4 sm:px-6 py-4 border-b border-white/10 bg-[#090e1a] flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[10px] font-bold uppercase tracking-widest text-[#FACC15]">
              Guide du pilote · Manseba
            </div>
            <h2
              id="how-to-play-title"
              className="console-title text-xl sm:text-2xl text-white leading-tight"
            >
              COMMENT JOUER
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fermer le guide"
            className="w-9 h-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-4 sm:p-6 overflow-y-auto flex-1 flex flex-col gap-4 text-xs sm:text-sm text-slate-300">
          {/* 1. Commandes Mobile */}
          <section className="p-3.5 sm:p-4 rounded-xl bg-[#11192b] border border-white/10 flex flex-col gap-3">
            <h3 className="font-display font-bold text-white text-sm sm:text-base flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-[#FACC15] shrink-0" />
              1. Diriger votre moto ou voiture
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="p-2.5 rounded-lg bg-[#090e1a] border border-white/10 flex items-start gap-2.5">
                <ArrowLeftRight className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-xs">Boutons &amp; Glisser</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Appuyez sur <strong>Gauche / Droite</strong> en bas de l&apos;écran ou glissez
                    directement votre doigt sur la route.
                  </p>
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#090e1a] border border-white/10 flex items-start gap-2.5">
                <Smartphone className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-xs">Inclinaison du téléphone</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Penchez le téléphone à droite ou à gauche pour tourner en douceur. Activez ou
                    désactivez à tout moment via l&apos;icône téléphone en haut de l&apos;écran.
                  </p>
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#090e1a] border border-white/10 flex items-start gap-2.5">
                <Zap className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-xs">Boost</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Maintenez <strong>Boost</strong> pour accélérer sur les lignes droites et gagner
                    plus de points.
                  </p>
                </div>
              </div>
              <div className="p-2.5 rounded-lg bg-[#090e1a] border border-white/10 flex items-start gap-2.5">
                <Siren className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-white text-xs">Sirène d&apos;alerte</div>
                  <p className="text-[11px] text-slate-400 mt-0.5">
                    Déclenchez la <strong>Sirène</strong> pour disperser les{' '}
                    <strong>Kuluna</strong> (Lubumbashi) et <strong>Biongozis</strong> (Kolwezi).
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-start gap-2 text-[11px] text-slate-400 pt-1 border-t border-white/10">
              <Keyboard className="w-4 h-4 text-slate-300 shrink-0 mt-0.5" />
              <span>
                <strong className="text-slate-200">Sur PC :</strong> Flèches ou Q/D (tourner) ·
                Haut/Z (Boost) · Bas/S (freiner) · E (Sirène) · M (météo) · C (caméra) · Espace/P
                (pause).
              </span>
            </div>
          </section>

          {/* 2. Bonus & Dangers */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#11192b] border border-emerald-500/30 flex flex-col gap-2">
              <h3 className="font-display font-bold text-emerald-300 text-xs sm:text-sm flex items-center gap-1.5">
                <Coins className="w-4 h-4 shrink-0" />
                À ramasser sur la route
              </h3>
              <ul className="text-xs text-slate-300 flex flex-col gap-1.5">
                <li className="flex items-start gap-2">
                  <Fuel className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Bidons verts :</strong> remplissent le carburant
                    (+45%) et réparent <strong>+1 vie</strong>.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Coins className="w-3.5 h-3.5 text-[#FACC15] shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Pièces d&apos;or :</strong> augmentent votre
                    score et votre portefeuille pour la Boutique Auto.
                  </span>
                </li>
              </ul>
            </div>

            <div className="p-3.5 rounded-xl bg-[#11192b] border border-rose-500/30 flex flex-col gap-2">
              <h3 className="font-display font-bold text-rose-300 text-xs sm:text-sm flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                À éviter absolument
              </h3>
              <ul className="text-xs text-slate-300 flex flex-col gap-1.5">
                <li className="flex items-start gap-2">
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Circulation &amp; travaux :</strong> taxis
                    jaune-bleu, bus Hiace, camions miniers, nids-de-poule et séparateurs en ciment.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <AlertTriangle className="w-3.5 h-3.5 text-rose-400 shrink-0 mt-0.5" />
                  <span>
                    <strong className="text-white">Vendeuses de légumes :</strong> protégez-les
                    quand elles traversent le jour (il reste toujours au moins une voie libre).
                  </span>
                </li>
              </ul>
            </div>
          </section>

          {/* 3. Météo, Musique & 100 Niveaux */}
          <section className="p-3.5 sm:p-4 rounded-xl bg-[#11192b] border border-white/10 flex flex-col gap-2.5">
            <h3 className="font-display font-bold text-white text-sm sm:text-base flex items-center gap-2">
              <Flag className="w-4 h-4 text-[#FACC15] shrink-0" />
              2. 100 Niveaux, Météo &amp; Musique
            </h3>
            <div className="flex flex-col gap-2 text-xs text-slate-300">
              <div className="flex items-start gap-2">
                <Trophy className="w-4 h-4 text-[#FACC15] shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Progression 1 → 100 :</strong> terminez chaque
                  mission pour débloquer le niveau suivant et gagner des points échangeables contre
                  des motos sport et voitures de luxe (Superbike, Décapotable, Hypercar).
                </span>
              </div>
              <div className="flex items-start gap-2">
                <div className="flex items-center gap-0.5 shrink-0 mt-0.5">
                  <Sun className="w-3.5 h-3.5 text-[#FACC15]" />
                  <CloudRain className="w-3.5 h-3.5 text-sky-300" />
                  <Moon className="w-3.5 h-3.5 text-indigo-300" />
                </div>
                <span>
                  <strong className="text-white">Jour, Pluie &amp; Nuit :</strong> la pluie rend la
                  route brillante ; la nuit allume vos phares et{' '}
                  <strong>les vendeuses de légumes ferment le marché</strong>.
                </span>
              </div>
              <div className="flex items-start gap-2">
                <Music className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-white">Musique africaine :</strong> chaque niveau propose
                  une ambiance musicale différente (Rumba, Sebene, Balafon, Likembe, Soukous,
                  Highlife…).
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-[#090e1a] flex items-center justify-end gap-2.5 shrink-0">
          {onStartNow ? (
            <>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-xs sm:text-sm transition-colors cursor-pointer"
              >
                Fermer
              </button>
              <button
                type="button"
                onClick={onStartNow}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-300 text-slate-950 font-display font-extrabold text-xs sm:text-sm flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                TWENDE ! Jouer
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto min-h-[42px] px-6 py-2 rounded-xl bg-[#FACC15] hover:bg-amber-300 text-slate-950 font-display font-extrabold text-sm transition-colors cursor-pointer"
            >
              Compris !
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
