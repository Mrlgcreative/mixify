import { t } from '../../i18n';
import { useGuest, type Wish } from '../../store/guestStore';
import { usePlayer } from '../../store/playerStore';
import { trackLabel } from '../../utils/trackLabel';
import { WIDE_BUTTON } from '../Auth/AuthLayout';
import { GoogleButton } from '../Auth/GoogleButton';
import { Button, Modal } from '../ui/ui';

function wording(wish: Wish): { title: string; text: string } {
  switch (wish.kind) {
    case 'listen':
      return {
        title: t('La suite est gratuite'),
        text: t('Un compte suffit pour écouter {title} en entier et la garder dans ta bibliothèque.', {
          title: trackLabel(wish.track).title,
        }),
      };
    case 'like':
      return {
        title: t('Garde cette chanson'),
        text: t('Crée ton compte gratuit pour la retrouver dans tes titres likés.'),
      };
    case 'follow':
      return {
        title: t('Suis {name}', { name: wish.artist.name }),
        text: t('Crée ton compte gratuit pour savoir quand sort son prochain titre.'),
      };
    case 'account':
      return {
        title: t('Il te faut un compte'),
        text: t('Il est gratuit : tes playlists, tes chansons likées et l’écoute en entier.'),
      };
  }
}

/** Demande de compte au bon moment : fin d'un extrait, like, abonnement, playlist. */
export function AccountGate() {
  const wish = useGuest((s) => s.wish);
  const openAuth = useGuest((s) => s.openAuth);
  if (!wish) return null;
  const { title, text } = wording(wish);
  const close = () => useGuest.setState({ wish: null });
  return (
    <Modal title={title} onClose={close} width={440}>
      <p className="-mt-1 mb-5 leading-relaxed text-subtle">{text}</p>
      <div className="space-y-3">
        <div onClickCapture={useGuest.getState().keepWish}>
          <GoogleButton />
        </div>
        <Button kind="soft" onClick={() => openAuth('register')} className={`!bg-line ${WIDE_BUTTON}`}>
          {t('S’inscrire avec un e-mail')}
        </Button>
      </div>
      <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-1 text-sm font-bold text-muted">
        <button type="button" onClick={() => openAuth('login')} className="py-2 hover:text-text">
          {t('J’ai déjà un compte')}
        </button>
        {wish.kind === 'listen' && (
          <button
            type="button"
            onClick={() => {
              close();
              void usePlayer.getState().next();
            }}
            className="py-2 hover:text-text"
          >
            {t('Continuer avec les extraits')}
          </button>
        )}
      </div>
    </Modal>
  );
}
