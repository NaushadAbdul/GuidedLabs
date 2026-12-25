'use client';

import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FolderCog,
  Monitor,
  Play,
  Terminal,
  Wrench,
} from 'lucide-react';

type LanguageId = 'c' | 'python' | 'java';
type OsId = 'windows' | 'macos' | 'linux';

interface CommandBlock {
  id: string;
  label: string;
  command: string;
  note?: string;
}

interface OsSetupSpec {
  install: CommandBlock[];
  envSetup: CommandBlock[];
  versionCheck: CommandBlock[];
  quickTest: CommandBlock[];
}

interface LanguageModule {
  id: LanguageId;
  name: string;
  shortTag: string;
  toolchain: string;
  summary: string;
  accentBg: string;
  accentText: string;
  expectedVersionHint: string;
  tips: string[];
  os: Record<OsId, OsSetupSpec>;
}

const OS_TABS: readonly { id: OsId; label: string }[] = [
  { id: 'windows', label: 'Windows' },
  { id: 'macos', label: 'macOS' },
  { id: 'linux', label: 'Linux (Ubuntu/Debian)' },
];

const LANGUAGE_MODULES: readonly LanguageModule[] = [
  {
    id: 'c',
    name: 'C Programming',
    shortTag: 'GCC / MinGW-w64',
    toolchain: 'GNU C Compiler (gcc)',
    summary:
      'Install the GCC toolchain on your desktop, add its bin directory to your system PATH, and verify compilation locally.',
    accentBg: 'bg-sky-500/10 border-sky-500/30',
    accentText: 'text-sky-700 dark:text-sky-300',
    expectedVersionHint: 'gcc (Rev..., Built by MSYS2 / Apple clang / gcc Ubuntu) 13.x or 14.x',
    tips: [
      'Always open a brand-new Terminal / PowerShell window after editing PATH so changes take effect.',
      'Avoid spaces in project folder names when running starter C programs.',
      'Use -Wall -Wextra flags while learning to catch common beginner mistakes early.',
    ],
    os: {
      windows: {
        install: [
          {
            id: 'c-win-install-msys',
            label: '1. Install MSYS2 (includes MinGW-w64 GCC) via winget',
            command: 'winget install -e --id MSYS2.MSYS2',
            note: 'Run in PowerShell or Windows Terminal. After install, open MSYS2 UCRT64 terminal for the next command.',
          },
          {
            id: 'c-win-install-gcc',
            label: '2. Inside MSYS2 UCRT64 terminal, install GCC & GDB',
            command: 'pacman -S --needed base-devel mingw-w64-ucrt-x86_64-toolchain',
            note: 'Press Enter when prompted to install all default toolchain packages.',
          },
        ],
        envSetup: [
          {
            id: 'c-win-env-perm',
            label: 'Add C:\\msys64\\ucrt64\\bin permanently to User PATH (PowerShell)',
            command:
              '$oldPath = [Environment]::GetEnvironmentVariable("Path", "User")\n[Environment]::SetEnvironmentVariable("Path", "$oldPath;C:\\msys64\\ucrt64\\bin", "User")',
            note: 'Close and reopen PowerShell after running this command.',
          },
          {
            id: 'c-win-env-session',
            label: 'Check current PATH contains MinGW-w64',
            command: 'where.exe gcc',
          },
        ],
        versionCheck: [
          {
            id: 'c-win-ver-gcc',
            label: 'Verify GCC compiler version',
            command: 'gcc --version',
          },
          {
            id: 'c-win-ver-gdb',
            label: 'Verify GDB debugger version',
            command: 'gdb --version',
          },
        ],
        quickTest: [
          {
            id: 'c-win-test-run',
            label: 'Create hello.c, compile, and run locally',
            command:
              '@\'\n#include <stdio.h>\nint main(void) {\n    printf("C Lab Ready!\\n");\n    return 0;\n}\n\'@ | Set-Content hello.c\ngcc -Wall -Wextra hello.c -o hello.exe\n.\\hello.exe',
          },
        ],
      },
      macos: {
        install: [
          {
            id: 'c-mac-install-xcode',
            label: 'Install Apple Command Line Tools (provides clang / gcc)',
            command: 'xcode-select --install',
            note: 'Click "Install" in the popup dialog and wait for completion.',
          },
          {
            id: 'c-mac-install-brew',
            label: 'Optional: Install GNU GCC via Homebrew',
            command: 'brew install gcc',
          },
        ],
        envSetup: [
          {
            id: 'c-mac-env-path',
            label: 'Ensure Command Line Tools & Homebrew paths are active in ~/.zshrc',
            command:
              'echo \'export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"\' >> ~/.zshrc\nsource ~/.zshrc',
          },
          {
            id: 'c-mac-env-which',
            label: 'Check active compiler binary location',
            command: 'which gcc',
          },
        ],
        versionCheck: [
          {
            id: 'c-mac-ver-gcc',
            label: 'Verify C compiler version',
            command: 'gcc --version',
          },
        ],
        quickTest: [
          {
            id: 'c-mac-test-run',
            label: 'Create hello.c, compile, and run locally',
            command:
              'cat <<\'EOF\' > hello.c\n#include <stdio.h>\nint main(void) {\n    printf("C Lab Ready!\\n");\n    return 0;\n}\nEOF\ngcc -Wall -Wextra hello.c -o hello && ./hello',
          },
        ],
      },
      linux: {
        install: [
          {
            id: 'c-lin-install-apt',
            label: 'Install build-essential (GCC, G++, Make, libc headers)',
            command: 'sudo apt update && sudo apt install -y build-essential gdb',
          },
        ],
        envSetup: [
          {
            id: 'c-lin-env-which',
            label: 'Confirm /usr/bin is in PATH and gcc resolves cleanly',
            command: 'echo $PATH && which gcc',
          },
        ],
        versionCheck: [
          {
            id: 'c-lin-ver-gcc',
            label: 'Verify GCC version',
            command: 'gcc --version',
          },
          {
            id: 'c-lin-ver-gdb',
            label: 'Verify GDB debugger version',
            command: 'gdb --version',
          },
        ],
        quickTest: [
          {
            id: 'c-lin-test-run',
            label: 'Create hello.c, compile, and run locally',
            command:
              'cat <<\'EOF\' > hello.c\n#include <stdio.h>\nint main(void) {\n    printf("C Lab Ready!\\n");\n    return 0;\n}\nEOF\ngcc -Wall -Wextra hello.c -o hello && ./hello',
          },
        ],
      },
    },
  },
  {
    id: 'python',
    name: 'Python 3',
    shortTag: 'CPython + pip + venv',
    toolchain: 'Python 3.12+ Interpreter',
    summary:
      'Install Python 3 cleanly with PATH enabled, configure isolated virtual environments for projects, and verify python & pip.',
    accentBg: 'bg-emerald-500/10 border-emerald-500/30',
    accentText: 'text-emerald-700 dark:text-emerald-300',
    expectedVersionHint: 'Python 3.12.x / 3.13.x and pip 24.x+',
    tips: [
      'If installing via python.org graphical installer on Windows, always check "Add python.exe to PATH".',
      'Use python -m venv .venv per project so packages never conflict across labs.',
      'If PowerShell blocks Activate.ps1, run Set-ExecutionPolicy -Scope CurrentUser RemoteSigned once.',
    ],
    os: {
      windows: {
        install: [
          {
            id: 'py-win-install',
            label: 'Install Python 3.12 via winget',
            command: 'winget install -e --id Python.Python.3.12',
            note: 'Restart PowerShell after installation completes.',
          },
        ],
        envSetup: [
          {
            id: 'py-win-env-path',
            label: 'Locate Python executable & ensure Scripts folder is on PATH',
            command: 'where.exe python\npython -c "import sys; print(sys.executable)"',
          },
          {
            id: 'py-win-env-venv',
            label: 'Create & activate a local virtual environment (recommended)',
            command: 'python -m venv .venv\n.\\.venv\\Scripts\\Activate.ps1',
          },
        ],
        versionCheck: [
          {
            id: 'py-win-ver-python',
            label: 'Verify Python interpreter version',
            command: 'python --version',
          },
          {
            id: 'py-win-ver-pip',
            label: 'Verify pip package manager version',
            command: 'python -m pip --version',
          },
        ],
        quickTest: [
          {
            id: 'py-win-test-run',
            label: 'Create hello.py and run locally',
            command:
              '\'print("Python Lab Ready!")\' | Set-Content hello.py\npython hello.py',
          },
        ],
      },
      macos: {
        install: [
          {
            id: 'py-mac-install',
            label: 'Install latest Python 3 via Homebrew',
            command: 'brew install python',
          },
        ],
        envSetup: [
          {
            id: 'py-mac-env-path',
            label: 'Add Homebrew Python bin directory to ~/.zshrc',
            command:
              'echo \'export PATH="/opt/homebrew/opt/python/libexec/bin:$PATH"\' >> ~/.zshrc\nsource ~/.zshrc',
          },
          {
            id: 'py-mac-env-venv',
            label: 'Create & activate a local virtual environment',
            command: 'python3 -m venv .venv && source .venv/bin/activate',
          },
        ],
        versionCheck: [
          {
            id: 'py-mac-ver-python',
            label: 'Verify Python 3 version',
            command: 'python3 --version',
          },
          {
            id: 'py-mac-ver-pip',
            label: 'Verify pip3 version',
            command: 'python3 -m pip --version',
          },
        ],
        quickTest: [
          {
            id: 'py-mac-test-run',
            label: 'Create hello.py and run locally',
            command: 'echo \'print("Python Lab Ready!")\' > hello.py\npython3 hello.py',
          },
        ],
      },
      linux: {
        install: [
          {
            id: 'py-lin-install',
            label: 'Install Python 3, pip, and venv module',
            command: 'sudo apt update && sudo apt install -y python3 python3-pip python3-venv',
          },
        ],
        envSetup: [
          {
            id: 'py-lin-env-venv',
            label: 'Create & activate a project virtual environment',
            command: 'python3 -m venv .venv && source .venv/bin/activate',
          },
          {
            id: 'py-lin-env-which',
            label: 'Check Python path',
            command: 'which python3',
          },
        ],
        versionCheck: [
          {
            id: 'py-lin-ver-python',
            label: 'Verify Python 3 version',
            command: 'python3 --version',
          },
          {
            id: 'py-lin-ver-pip',
            label: 'Verify pip version',
            command: 'python3 -m pip --version',
          },
        ],
        quickTest: [
          {
            id: 'py-lin-test-run',
            label: 'Create hello.py and run locally',
            command: 'echo \'print("Python Lab Ready!")\' > hello.py\npython3 hello.py',
          },
        ],
      },
    },
  },
  {
    id: 'java',
    name: 'Java (JDK 21)',
    shortTag: 'Temurin JDK + javac',
    toolchain: 'Java Development Kit (JDK 21 LTS)',
    summary:
      'Install a full JDK (not just JRE), configure JAVA_HOME and PATH environment variables, and verify both javac and java.',
    accentBg: 'bg-amber-500/10 border-amber-500/30',
    accentText: 'text-amber-700 dark:text-amber-300',
    expectedVersionHint: 'openjdk 21.x LTS (java -version & javac -version match)',
    tips: [
      'Always verify both java -version (runtime) and javac -version (compiler) — both must work.',
      'Your public class name inside the file must match the filename exactly (e.g., Main.java -> class Main).',
      'Set JAVA_HOME without a trailing \\bin; append %JAVA_HOME%\\bin (or $JAVA_HOME/bin) to PATH.',
    ],
    os: {
      windows: {
        install: [
          {
            id: 'java-win-install',
            label: 'Install Eclipse Temurin JDK 21 LTS via winget',
            command: 'winget install -e --id EclipseAdoptium.Temurin.21.JDK',
            note: 'Reopen PowerShell after install finishes.',
          },
        ],
        envSetup: [
          {
            id: 'java-win-env-home',
            label: 'Set JAVA_HOME & update User PATH automatically (PowerShell)',
            command:
              '$jdk = (Get-ChildItem "C:\\Program Files\\Eclipse Adoptium\\jdk-21*" | Select-Object -First 1).FullName\n[Environment]::SetEnvironmentVariable("JAVA_HOME", $jdk, "User")\n$oldPath = [Environment]::GetEnvironmentVariable("Path", "User")\nif ($oldPath -notlike "*$jdk\\bin*") {\n  [Environment]::SetEnvironmentVariable("Path", "$oldPath;$jdk\\bin", "User")\n}',
            note: 'Restart PowerShell, then check echo $env:JAVA_HOME.',
          },
          {
            id: 'java-win-env-check',
            label: 'Verify JAVA_HOME & executable paths',
            command: 'echo $env:JAVA_HOME\nwhere.exe javac',
          },
        ],
        versionCheck: [
          {
            id: 'java-win-ver-java',
            label: 'Verify Java Runtime version',
            command: 'java -version',
          },
          {
            id: 'java-win-ver-javac',
            label: 'Verify Java Compiler (javac) version',
            command: 'javac -version',
          },
        ],
        quickTest: [
          {
            id: 'java-win-test-run',
            label: 'Create Main.java, compile bytecode, and run on JVM',
            command:
              '@\'\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Java Lab Ready!");\n    }\n}\n\'@ | Set-Content Main.java\njavac Main.java\njava Main',
          },
        ],
      },
      macos: {
        install: [
          {
            id: 'java-mac-install',
            label: 'Install OpenJDK 21 LTS via Homebrew',
            command: 'brew install openjdk@21',
          },
        ],
        envSetup: [
          {
            id: 'java-mac-env-home',
            label: 'Link JDK and export JAVA_HOME + PATH in ~/.zshrc',
            command:
              'sudo ln -sfn /opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk /Library/Java/JavaVirtualMachines/openjdk-21.jdk\necho \'export JAVA_HOME=$(/usr/libexec/java_home -v 21)\' >> ~/.zshrc\necho \'export PATH="$JAVA_HOME/bin:$PATH"\' >> ~/.zshrc\nsource ~/.zshrc',
          },
        ],
        versionCheck: [
          {
            id: 'java-mac-ver-java',
            label: 'Verify Java Runtime version',
            command: 'java -version',
          },
          {
            id: 'java-mac-ver-javac',
            label: 'Verify Java Compiler version',
            command: 'javac -version',
          },
        ],
        quickTest: [
          {
            id: 'java-mac-test-run',
            label: 'Create Main.java, compile, and run locally',
            command:
              'cat <<\'EOF\' > Main.java\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Java Lab Ready!");\n    }\n}\nEOF\njavac Main.java && java Main',
          },
        ],
      },
      linux: {
        install: [
          {
            id: 'java-lin-install',
            label: 'Install OpenJDK 21 JDK via apt',
            command: 'sudo apt update && sudo apt install -y openjdk-21-jdk',
          },
        ],
        envSetup: [
          {
            id: 'java-lin-env-home',
            label: 'Export JAVA_HOME and update PATH in ~/.bashrc',
            command:
              'echo \'export JAVA_HOME=/usr/lib/jvm/java-21-openjdk-amd64\' >> ~/.bashrc\necho \'export PATH="$JAVA_HOME/bin:$PATH"\' >> ~/.bashrc\nsource ~/.bashrc',
            note: 'On ARM64 Linux machines, replace amd64 with arm64.',
          },
        ],
        versionCheck: [
          {
            id: 'java-lin-ver-java',
            label: 'Verify Java Runtime version',
            command: 'java -version',
          },
          {
            id: 'java-lin-ver-javac',
            label: 'Verify Java Compiler version',
            command: 'javac -version',
          },
        ],
        quickTest: [
          {
            id: 'java-lin-test-run',
            label: 'Create Main.java, compile, and run locally',
            command:
              'cat <<\'EOF\' > Main.java\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Java Lab Ready!");\n    }\n}\nEOF\njavac Main.java && java Main',
          },
        ],
      },
    },
  },
];

function CopyCommandCard({
  block,
  copiedId,
  onCopy,
}: {
  block: CommandBlock;
  copiedId: string | null;
  onCopy: (id: string, command: string) => void;
}) {
  const isCopied = copiedId === block.id;

  return (
    <div className="rounded-xl border border-border-subtle bg-bg-primary p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-semibold text-text-secondary">{block.label}</span>
        <button
          type="button"
          onClick={() => onCopy(block.id, block.command)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-border-subtle bg-bg-secondary px-2.5 py-1 text-[11px] font-semibold text-text-primary transition hover:border-[#2D6BA3]"
        >
          {isCopied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-text-muted" />
              Copy
            </>
          )}
        </button>
      </div>
      <pre className="mt-2 overflow-x-auto rounded-lg bg-[#0d1526] p-3 font-mono text-xs leading-relaxed text-slate-100">
        <code>{block.command}</code>
      </pre>
      {block.note && (
        <p className="mt-2 text-xs text-text-muted">{block.note}</p>
      )}
    </div>
  );
}

export function LabSetupClient() {
  const [selectedLang, setSelectedLang] = useState<LanguageId>('c');
  const [selectedOs, setSelectedOs] = useState<OsId>('windows');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const activeModule =
    LANGUAGE_MODULES.find((m) => m.id === selectedLang) ?? LANGUAGE_MODULES[0];
  const osSpec = activeModule.os[selectedOs];

  async function handleCopy(id: string, command: string) {
    try {
      await navigator.clipboard.writeText(command);
      setCopiedId(id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      setCopiedId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#2D6BA3]/25 bg-[#DBE3E9]/70 px-3 py-1 text-xs font-semibold text-[#1E3A5F] dark:border-sky-500/30 dark:bg-sky-500/10 dark:text-sky-300">
              <Wrench className="h-3.5 w-3.5" />
              Desktop Lab Setup
            </span>
            <h1 className="mt-3 font-display text-2xl font-bold text-text-primary sm:text-3xl">
              Local Programming Environment Setup
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-text-secondary">
              Set up C, Python, and Java individually on your local desktop with installation
              commands, environment &amp; PATH configuration, version verification, and a quick
              local compile-and-run test.
            </p>
          </div>
        </div>

        {/* 3 Individual Language Modules Selector */}
        <div className="mt-5 grid gap-3 sm:grid-cols-3">
          {LANGUAGE_MODULES.map((mod) => {
            const active = mod.id === activeModule.id;
            return (
              <button
                key={mod.id}
                type="button"
                onClick={() => setSelectedLang(mod.id)}
                className={`rounded-xl border p-4 text-left transition ${
                  active
                    ? 'border-[#2D6BA3] bg-[#DBE3E9]/50 shadow-sm dark:border-sky-400/60 dark:bg-sky-500/10'
                    : 'border-border-subtle bg-bg-primary hover:border-[#2D6BA3]/50'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-base font-bold text-text-primary">
                    {mod.name}
                  </span>
                  <span
                    className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${mod.accentBg} ${mod.accentText}`}
                  >
                    {mod.shortTag}
                  </span>
                </div>
                <p className="mt-1.5 text-xs text-text-muted">{mod.toolchain}</p>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Language Individual Module Setup */}
      <div className="rounded-2xl border border-border-subtle bg-bg-secondary p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border-subtle pb-4">
          <div>
            <h2 className="font-display text-xl font-bold text-text-primary">
              {activeModule.name} — Desktop Setup Guide
            </h2>
            <p className="mt-1 text-sm text-text-secondary">{activeModule.summary}</p>
          </div>

          {/* OS Switcher */}
          <div
            role="tablist"
            aria-label="Operating system"
            className="inline-flex flex-wrap gap-1.5 rounded-xl border border-border-subtle bg-bg-primary p-1"
          >
            {OS_TABS.map((os) => {
              const isSelected = selectedOs === os.id;
              return (
                <button
                  key={os.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setSelectedOs(os.id)}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? 'bg-[#1E3A5F] text-white dark:bg-sky-600'
                      : 'text-text-secondary hover:text-text-primary'
                  }`}
                >
                  <Monitor className="h-3.5 w-3.5" />
                  {os.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-6 space-y-6">
          {/* Step 1: Install */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <Download className="h-4 w-4 text-[#2D6BA3] dark:text-sky-400" />
              <span>Step 1 · Install {activeModule.name} Locally</span>
            </div>
            <div className="space-y-3">
              {osSpec.install.map((block) => (
                <CopyCommandCard
                  key={block.id}
                  block={block}
                  copiedId={copiedId}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          </section>

          {/* Step 2: Environment & PATH Setup */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <FolderCog className="h-4 w-4 text-[#2D6BA3] dark:text-sky-400" />
              <span>Step 2 · Environment &amp; PATH Configuration</span>
            </div>
            <div className="space-y-3">
              {osSpec.envSetup.map((block) => (
                <CopyCommandCard
                  key={block.id}
                  block={block}
                  copiedId={copiedId}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          </section>

          {/* Step 3: Version Checking */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <Terminal className="h-4 w-4 text-[#2D6BA3] dark:text-sky-400" />
              <span>Step 3 · Version Checking Commands</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {osSpec.versionCheck.map((block) => (
                <CopyCommandCard
                  key={block.id}
                  block={block}
                  copiedId={copiedId}
                  onCopy={handleCopy}
                />
              ))}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-800 dark:text-emerald-200">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>
                <strong>Expected output:</strong> {activeModule.expectedVersionHint}
              </span>
            </div>
          </section>

          {/* Step 4: Quick Local Test */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-text-primary">
              <Play className="h-4 w-4 text-[#2D6BA3] dark:text-sky-400" />
              <span>Step 4 · Quick Local Verification Program</span>
            </div>
            <div className="space-y-3">
              {osSpec.quickTest.map((block) => (
                <CopyCommandCard
                  key={block.id}
                  block={block}
                  copiedId={copiedId}
                  onCopy={handleCopy}
                />
              ))}
            </div>
          </section>

          {/* Troubleshooting Tips */}
          <section className="rounded-xl border border-border-subtle bg-bg-primary p-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-text-muted">
              Desktop Setup Checklist &amp; Tips
            </h3>
            <ul className="mt-2 list-disc space-y-1.5 pl-5 text-xs text-text-secondary">
              {activeModule.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
