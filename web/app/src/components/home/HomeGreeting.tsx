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
      <h1 className="type-header-emphasized">Home</h1>
      <p className="mt-0.5 text-[17px] leading-6 text-secondary">
        {greeting} <span aria-hidden="true">👋</span>
      </p>
    </header>
  );
}
