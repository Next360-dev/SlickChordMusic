import { Check, ChevronLeft, ChevronRight, Copy, Download, Folder, FolderOpen, RefreshCw } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { FaChrome, FaFirefoxBrowser } from 'react-icons/fa';

export type GuideBrowser = 'chrome' | 'firefox';

export interface GuideBuild {
  browser: GuideBrowser;
  /** The zip's URL. */
  href: string;
  /** The folder the zip holds, as it is named on disk. */
  folder: string;
}

interface InstallGuideProps {
  builds: GuideBuild[];
  /** The browser this page is open in: its tab opens first. */
  initial: GuideBrowser;
  /** The extension answered: the guide ends in its success state. */
  installed: boolean;
  version: string | null;
}

const BROWSER_TABS: { id: GuideBrowser; label: string; hint: string; Icon: ComponentType<{ size?: number }> }[] = [
  { id: 'chrome', label: 'Chrome', hint: 'Edge, Brave, Opera', Icon: FaChrome },
  { id: 'firefox', label: 'Firefox', hint: 'Version 128 or newer', Icon: FaFirefoxBrowser },
];

const spring = { type: 'spring', stiffness: 380, damping: 30 } as const;

/** The pages browsers keep to themselves: a website cannot link to them, so the guide copies the address. */
function useCopy() {
  const [copied, setCopied] = useState<string | null>(null);
  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(null), 1800);
    return () => window.clearTimeout(timer);
  }, [copied]);
  const copy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(text);
    } catch {
      setCopied(null);
    }
  };
  return { copied, copy };
}

// ---- the small pictures --------------------------------------------------------------------

const frame = 'mt-3 overflow-hidden rounded-xl bg-black/55 p-3.5 ring-1 ring-white/10';

function Pulse({ children }: { children: ReactNode }) {
  return (
    <span className="relative inline-flex">
      <motion.span
        aria-hidden="true"
        className="absolute -inset-1.5 rounded-xl ring-2 ring-[#7cf05c]"
        animate={{ opacity: [0.9, 0.15, 0.9], scale: [1, 1.06, 1] }}
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      />
      {children}
    </span>
  );
}

function FolderPicture({ name, open }: { name: string; open?: boolean }) {
  const Icon = open ? FolderOpen : Folder;
  return (
    <div className={`${frame} flex items-center gap-3`}>
      <Icon size={30} className="text-[#7cf05c]" />
      <div className="min-w-0">
        <div className="truncate text-[13px] font-semibold text-white">{name}</div>
        <div className="text-[11px] text-white/50">manifest.json · background.js · popup.html · icon/ …</div>
      </div>
    </div>
  );
}

function AddressPicture({ address }: { address: string }) {
  return (
    <div className={frame}>
      <div className="flex items-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-[13px] text-white/85 ring-1 ring-white/10">
        <span className="size-2.5 rounded-full bg-white/30" aria-hidden="true" />
        <span className="truncate font-mono">{address}</span>
        <motion.span aria-hidden="true" className="ml-px h-4 w-px bg-white" animate={{ opacity: [1, 0, 1] }} transition={{ duration: 1, repeat: Infinity }} />
      </div>
    </div>
  );
}

function ToggleRow({ label, on = true }: { label: string; on?: boolean }) {
  return (
    <div className="flex items-center gap-2.5 text-[13px] text-white/85">
      <span>{label}</span>
      <Pulse>
        <span className={`relative h-5 w-9 rounded-full ${on ? 'bg-[#7cf05c]' : 'bg-white/25'}`}>
          <motion.span
            className="absolute top-0.5 size-4 rounded-full bg-white shadow"
            initial={{ left: 2 }}
            animate={{ left: [2, 18] }}
            transition={{ duration: 0.5, delay: 0.5, repeat: Infinity, repeatDelay: 2.6, repeatType: 'reverse' }}
          />
        </span>
      </Pulse>
    </div>
  );
}

function DeveloperModePicture() {
  return (
    <div className={`${frame} flex items-center justify-between`}>
      <span className="text-[15px] font-semibold text-white">Extensions</span>
      <ToggleRow label="Developer mode" />
    </div>
  );
}

function ButtonsPicture({ labels, pick }: { labels: string[]; pick: number }) {
  return (
    <div className={`${frame} flex flex-wrap items-center gap-2.5`}>
      {labels.map((label, i) => {
        const chip = <span className="rounded-lg bg-[#2d2d2d] px-3 py-1.5 text-[13px] font-medium text-white ring-1 ring-white/12">{label}</span>;
        return i === pick ? <Pulse key={label}>{chip}</Pulse> : <span key={label} className="opacity-45">{chip}</span>;
      })}
    </div>
  );
}

// ---- the steps -----------------------------------------------------------------------------

interface Step {
  title: string;
  body: ReactNode;
  picture?: ReactNode;
  action?: ReactNode;
}

const button =
  'inline-flex items-center gap-2 rounded-xl bg-[#7cf05c] px-4 py-2.5 text-[14px] font-semibold text-black shadow-[0_1px_0_rgba(255,255,255,0.35)_inset] transition-[filter,transform] hover:brightness-110 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-white/70';
const ghost =
  'inline-flex items-center gap-2 rounded-xl bg-[#262626] px-3.5 py-2 text-[13px] font-semibold text-white ring-1 ring-white/12 transition-[background-color,transform] hover:bg-[#333] active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-white/70';

function useSteps(browser: GuideBrowser, build: GuideBuild, copy: (text: string) => void, copied: string | null, onDownload: () => void): Step[] {
  const chrome = browser === 'chrome';
  const address = chrome ? 'chrome://extensions' : 'about:debugging#/runtime/this-firefox';
  const copyButton = (
    <button type="button" className={ghost} onClick={() => void copy(address)}>
      {copied === address ? <Check size={15} strokeWidth={2.6} /> : <Copy size={15} />}
      {copied === address ? 'Copied' : `Copy ${address}`}
    </button>
  );
  return [
    {
      title: 'Download the extension',
      body: (
        <>
          A small zip file, about 100 KB. It is the {chrome ? 'Chrome, Edge and Brave' : 'Firefox'} build.
        </>
      ),
      action: (
        <a className={button} href={build.href} download onClick={onDownload}>
          <Download size={16} strokeWidth={2.4} />
          Download for {chrome ? 'Chrome' : 'Firefox'}
        </a>
      ),
    },
    {
      title: 'Unzip it and keep the folder',
      body: (
        <>
          Windows: right-click the zip → <b>Extract all</b>. Mac: double-click it. Linux: <b>Extract here</b>. Put the
          folder somewhere permanent, such as Documents: {chrome ? 'Chrome' : 'Firefox'} reads the extension from it, so
          don’t delete it afterwards.
        </>
      ),
      picture: <FolderPicture name={build.folder} />,
    },
    {
      title: chrome ? 'Open the extensions page' : 'Open the debugging page',
      body: (
        <>
          Browsers don’t let a website open this page, so copy the address, open a new tab, paste it and press Enter.
          {chrome && ' On Edge it starts with edge://, on Brave with brave://.'}
        </>
      ),
      picture: <AddressPicture address={address} />,
      action: copyButton,
    },
    chrome
      ? {
          title: 'Turn on Developer mode',
          body: <>The switch is at the top right of the extensions page. It lets you add an extension from a folder.</>,
          picture: <DeveloperModePicture />,
        }
      : {
          title: 'Choose Load Temporary Add-on',
          body: (
            <>
              Click <b>Load Temporary Add-on…</b>, then open the folder you unzipped and select the file called{' '}
              <b>manifest.json</b>.
            </>
          ),
          picture: <ButtonsPicture labels={['Load Temporary Add-on…']} pick={0} />,
        },
    ...(chrome
      ? [
          {
            title: 'Click Load unpacked and pick the folder',
            body: (
              <>
                Choose <b>Load unpacked</b>, then select the unzipped folder, the one that contains <b>manifest.json</b>.
                SlickChord appears in your list.
              </>
            ),
            picture: <ButtonsPicture labels={['Load unpacked', 'Pack extension', 'Update']} pick={0} />,
          } satisfies Step,
        ]
      : [
          {
            title: 'Know that Firefox forgets it',
            body: (
              <>
                Firefox removes a temporary add-on when it quits. After a restart, repeat the last two steps. A signed
                version that stays installed is coming.
              </>
            ),
          } satisfies Step,
        ]),
    {
      title: 'Come back here',
      body: <>Reload this page. The status at the top turns to <b>Installed</b> and the banner goes away.</>,
      action: (
        <button type="button" className={button} onClick={() => window.location.reload()}>
          <RefreshCw size={16} strokeWidth={2.4} />
          Reload this page
        </button>
      ),
    },
  ];
}

export function InstallGuide({ builds, initial, installed, version }: InstallGuideProps) {
  const [browser, setBrowser] = useState<GuideBrowser>(initial);
  const [current, setCurrent] = useState(0);
  const [showSteps, setShowSteps] = useState(false);
  const { copied, copy } = useCopy();
  const build = builds.find((b) => b.browser === browser)!;
  const steps = useSteps(browser, build, copy, copied, () => setCurrent((c) => (c === 0 ? 1 : c)));

  const choose = (next: GuideBrowser) => {
    setBrowser(next);
    setCurrent(0);
  };

  if (installed && !showSteps) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={spring}
        className="flex flex-wrap items-center gap-4 rounded-2xl bg-quinary p-5"
      >
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#7cf05c] text-black">
          <Check size={24} strokeWidth={3} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="text-[17px] leading-6 font-bold">You’re all set</div>
          <div className="text-[13px] leading-5 text-secondary">
            The extension is installed{version ? ` (v${version})` : ''}. YouTube Music playback and sign-in are ready.
          </div>
        </div>
        <button type="button" className={ghost} onClick={() => setShowSteps(true)}>
          Show the install steps
        </button>
      </motion.div>
    );
  }

  const last = steps.length - 1;
  return (
    <div>
      {installed && (
        <button type="button" className={`${ghost} mb-4`} onClick={() => setShowSteps(false)}>
          <ChevronLeft size={15} strokeWidth={2.6} /> Back
        </button>
      )}
      <div role="tablist" aria-label="Your browser" className="mb-4 flex gap-2">
        {BROWSER_TABS.map(({ id, label, hint, Icon }) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={browser === id}
            onClick={() => choose(id)}
            className={`flex items-center gap-2.5 rounded-xl px-3.5 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-key ${
              browser === id ? 'bg-quaternary text-primary' : 'bg-quinary text-secondary hover:text-primary'
            }`}
          >
            <Icon size={20} />
            <span className="flex flex-col leading-tight">
              <span className="text-[14px] font-semibold">{label}</span>
              <span className="text-[11px] opacity-70">{hint}</span>
            </span>
          </button>
        ))}
      </div>

      <ol className="flex flex-col">
        {steps.map((step, i) => {
          const open = i === current;
          const done = i < current;
          return (
            <li key={`${browser}-${step.title}`} className="relative flex gap-3.5 pb-1.5">
              {i < last && <span aria-hidden="true" className={`absolute top-9 bottom-0 left-[15px] w-px ${done ? 'bg-[#7cf05c]/60' : 'bg-white/12'}`} />}
              <button
                type="button"
                aria-label={`Step ${i + 1}: ${step.title}`}
                onClick={() => setCurrent(i)}
                className={`relative z-1 mt-0.5 grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-white/70 ${
                  done ? 'bg-[#7cf05c] text-black' : open ? 'bg-white text-black' : 'bg-white/12 text-white/70'
                }`}
              >
                {done ? <Check size={16} strokeWidth={3} /> : i + 1}
              </button>
              <div className="min-w-0 flex-1 pb-3">
                <button type="button" onClick={() => setCurrent(i)} className={`pt-1 text-left text-[15px] leading-6 font-semibold ${open ? 'text-primary' : 'text-secondary hover:text-primary'}`}>
                  {step.title}
                </button>
                <AnimatePresence initial={false}>
                  {open && (
                    <motion.div
                      key="body"
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="mt-1 text-[13px] leading-5 text-secondary">{step.body}</p>
                      {step.picture}
                      <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                        {step.action}
                        {i < last && (
                          <button type="button" className={ghost} onClick={() => setCurrent(i + 1)}>
                            Done, next <ChevronRight size={15} strokeWidth={2.6} />
                          </button>
                        )}
                        {i > 0 && (
                          <button type="button" className="inline-flex items-center gap-1 rounded-lg px-2 py-2 text-[13px] text-secondary hover:bg-white/8 hover:text-primary" onClick={() => setCurrent(i - 1)}>
                            <ChevronLeft size={15} strokeWidth={2.6} /> Back
                          </button>
                        )}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
