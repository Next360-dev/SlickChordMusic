import { Download } from 'lucide-react';
import { motion } from 'motion/react';
import markPng from '@/assets/logo-mark.png';
import { config } from '@/config';
import { useLatestApk } from '@/lib/latestApk';

const isAndroid = /Android/i.test(navigator.userAgent);
const isApple = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/i.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

const primary =
  'flex w-full items-center justify-center gap-2 rounded-xl bg-[#7cf05c] px-5 py-3.5 text-[16px] font-semibold text-black shadow-[0_1px_0_rgba(255,255,255,0.35)_inset] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-white';
const quiet = 'text-[14px] text-secondary underline-offset-4 hover:text-primary hover:underline';

/**
 * What a phone browser gets in place of the app: it can't run the extension that
 * YouTube playback needs, so this points to the Android app (a direct download of
 * the latest release) or, on an iPhone, says plainly that there is no app yet.
 * "Continue on the web" keeps the page for lyrics and add-ons.
 */
export function MobileGate({ onContinue }: { onContinue: () => void }) {
  const apk = useLatestApk();
  const main = apk?.universal ?? apk?.arm64;
  return (
    <div className="fixed inset-0 z-[calc(var(--z-web-chrome)+30)] grid place-items-center overflow-y-auto bg-black px-6 py-10 text-white">
      <motion.div
        initial={{ opacity: 0, y: 22 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="flex w-full max-w-[380px] flex-col items-center text-center"
      >
        <img src={markPng} alt="" width={96} height={96} className="size-24 rounded-[24px] shadow-[0_18px_50px_rgba(0,0,0,0.6)]" />
        <h1 className="mt-6 text-[28px] leading-8 font-bold">SlickChord</h1>

        {isApple ? (
          <>
            <p className="mt-3 text-[16px] leading-6 text-white/75">
              There’s no SlickChord app for iPhone or iPad yet, and a phone browser can’t play YouTube Music on its own.
            </p>
            <p className="mt-3 text-[14px] leading-5 text-white/55">
              For now, open SlickChord on a computer with Chrome, Edge, Brave or Firefox, where the extension works. Or use the Android app on an Android phone.
            </p>
          </>
        ) : (
          <>
            <p className="mt-3 text-[16px] leading-6 text-white/75">
              Phone browsers can’t run the extension SlickChord needs to play YouTube Music. The Android app has everything.
            </p>
            <div className="mt-7 flex w-full flex-col gap-3">
              <a className={primary} href={main?.url ?? config.androidAppUrl} {...(main ? { download: true } : { target: '_blank', rel: 'noreferrer' })}>
                <Download size={20} strokeWidth={2.4} />
                {main ? `Download for Android${apk ? ` · v${apk.version}` : ''}` : 'Get the Android app'}
              </a>
              <p className="text-[12px] leading-4 text-white/50">
                {main ? `${main.sizeMb} MB. ` : ''}Open the file after it downloads. If Android asks, allow “Install unknown apps” for your browser.
              </p>
              {apk?.arm64 && apk.universal && (
                <a className={quiet} href={apk.arm64.url} download>
                  Smaller download for most phones · {apk.arm64.sizeMb} MB
                </a>
              )}
              <a className={quiet} href={apk?.page ?? config.androidAppUrl} target="_blank" rel="noreferrer">
                {isAndroid ? 'All downloads and Android TV' : 'All downloads'}
              </a>
            </div>
          </>
        )}

        <button type="button" onClick={onContinue} className={`${quiet} mt-9`}>
          Continue on the web anyway
        </button>
      </motion.div>
    </div>
  );
}
