import Chat from "@/components/chat";
import { HeartIcon } from "@/components/icons";

export default function Home() {
  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-gradient-to-b from-indigo-50 via-white to-teal-50">
      <header className="mx-auto flex w-full max-w-3xl shrink-0 items-center gap-3 px-4 pt-5 pb-3 sm:px-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-400 to-violet-500 shadow-md shadow-violet-200">
          <HeartIcon className="h-6 w-6 text-white" />
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Coach
          </h1>
          <p className="text-sm text-slate-500">Your supportive AI companion</p>
        </div>
      </header>

      <main className="mx-auto flex min-h-0 w-full max-w-3xl flex-1 flex-col px-4 pb-4 sm:px-6">
        <Chat />
      </main>

      <footer className="mx-auto w-full max-w-3xl shrink-0 px-4 pb-4 text-center sm:px-6">
        <p className="text-xs text-slate-400">
          Coach offers friendly support, not professional medical or mental
          health care.
        </p>
      </footer>
    </div>
  );
}
