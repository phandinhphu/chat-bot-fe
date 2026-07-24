import { useTheme } from 'next-themes';
import { Sun, Moon, Bot } from 'lucide-react';
import { Button } from '../ui/button';

/**
 * AuthLayout – Khung giao diện chung cho Login & Register
 * Thiết kế: gradient nền, glassmorphism card, dark/light toggle
 */
export default function AuthLayout({ children, title, description }) {
  const { theme, setTheme } = useTheme();

  return (
    <div className="relative min-h-screen flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-100 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950 p-4">
      {/* Decorative blobs */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 -left-40 h-[600px] w-[600px] rounded-full bg-indigo-300/30 blur-3xl dark:bg-indigo-600/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-40 -right-40 h-[600px] w-[600px] rounded-full bg-violet-300/25 blur-3xl dark:bg-violet-600/15"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 h-[400px] w-[400px] rounded-full bg-sky-200/20 blur-3xl dark:bg-sky-700/10"
      />

      {/* Theme toggle */}
      <Button
        id="theme-toggle-btn"
        variant="ghost"
        size="icon"
        aria-label="Toggle theme"
        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
        className="absolute top-4 right-4 z-10 rounded-full text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100 hover:bg-white/50 dark:hover:bg-white/10"
      >
        <Sun className="h-5 w-5 rotate-0 scale-100 transition-all dark:-rotate-90 dark:scale-0" />
        <Moon className="absolute h-5 w-5 rotate-90 scale-0 transition-all dark:rotate-0 dark:scale-100" />
      </Button>

      {/* Glass card */}
      <div className="relative z-10 w-full max-w-md">
        <div className="rounded-2xl border border-white/60 bg-white/70 px-8 py-10 shadow-2xl shadow-indigo-200/40 backdrop-blur-xl dark:border-white/10 dark:bg-slate-800/60 dark:shadow-indigo-900/40">
          {/* Logo & app name */}
          <div className="mb-8 flex flex-col items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-indigo-500 to-violet-600 shadow-lg shadow-indigo-500/30">
              <Bot className="h-7 w-7 text-white" />
            </div>
            <div className="text-center">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {title}
              </h1>
              {description && (
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  {description}
                </p>
              )}
            </div>
          </div>

          {/* Page content */}
          {children}
        </div>

        {/* Footer */}
        <p className="mt-6 text-center text-xs text-slate-500 dark:text-slate-500">
          AI RAG Chatbot — Hỏi đáp thông minh từ tài liệu của bạn
        </p>
      </div>
    </div>
  );
}
