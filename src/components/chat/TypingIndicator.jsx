import { motion } from 'framer-motion';

const dotVariants = {
  bounce: (i) => ({
    y: [0, -6, 0],
    transition: {
      duration: 0.6,
      repeat: Infinity,
      ease: 'easeInOut',
      delay: i * 0.15,
    },
  }),
};

/**
 * Hiển thị indicator "AI đang trả lời" — 3 chấm nhảy.
 * Styled như ASSISTANT bubble.
 */
export default function TypingIndicator() {
  return (
    <div className="flex items-start gap-2 px-4 py-1">
      {/* Avatar AI */}
      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold select-none">
        AI
      </div>

      {/* Bubble */}
      <div className="rounded-2xl rounded-tl-sm bg-muted px-4 py-3 shadow-sm">
        <div className="flex items-center gap-1.5">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="block h-2 w-2 rounded-full bg-muted-foreground/60"
              custom={i}
              animate="bounce"
              variants={dotVariants}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
