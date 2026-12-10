import { PlayingCard } from './PlayingCard';

export function AnimatedCard({ card, side, isThird }) {
  return (
    <div
      className={`[animation:dhsCardFlyFlip_620ms_cubic-bezier(0.25,0.85,0.3,1)_both] will-change-transform ${
        isThird ? 'w-[56px] h-[40px] md:w-[86px] md:h-[60px] flex items-center justify-center shrink-0' : ''
      }`}
    >
      <PlayingCard card={card} rotated={isThird ? side : null} />
    </div>
  );
}
