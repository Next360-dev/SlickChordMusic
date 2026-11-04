import { motion } from 'motion/react';
import { useYtAuth } from '@/extension/useYtAuth';

function partOfDay(hour: number): string {
  if (hour < 5) return 'Good night';
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** The page title with a greeting under it, by the hour and the signed-in account's first name. */
export function HomeGreeting() {
  const status = useYtAuth();
  const name = status.state === 'ready' ? status.auth.active?.name : null;
  const first = name?.trim().split(/\s+/)[0];
  const greeting = `${partOfDay(new Date().getHours())}${first ? `, ${first}` : ''}`;
  return (
    <header className="mx-(--body-gutter) pt-8">
      <motion.h1 className="type-header-emphasized" initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.45, ease: 'easeOut' }}>
        Home
      </motion.h1>
      <motion.p
        className="mt-0.5 text-[17px] leading-6 text-secondary"
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, delay: 0.1, ease: 'easeOut' }}
      >
        {greeting}{' '}
        <motion.span
          aria-hidden="true"
          className="inline-block origin-[70%_70%]"
          initial={{ rotate: 0 }}
          animate={{ rotate: [0, 18, -10, 14, -6, 0] }}
          transition={{ duration: 1.2, delay: 0.7, ease: 'easeInOut' }}
        >
          👋
        </motion.span>
      </motion.p>
    </header>
  );
}
