import { useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Mail, ShieldCheck, X } from 'lucide-react';
import type { GradeLevel } from '../types/paceup';

interface AuthViewProps {
  defaultGrade?: GradeLevel;
  onGoogleSignIn: (grade: GradeLevel) => Promise<void>;
  onEmailSignIn: (email: string, password: string, isSignUp: boolean, name: string, grade: GradeLevel) => Promise<void>;
  onClose?: () => void;
  authError: string | null;
  authNotice: string | null;
  isLoading: boolean;
}

export function AuthView({
  defaultGrade = '10',
  onGoogleSignIn,
  onEmailSignIn,
  onClose,
  authError,
  authNotice,
  isLoading,
}: AuthViewProps) {
  const [selectedGrade, setSelectedGrade] = useState<GradeLevel>(defaultGrade);
  const [authMode, setAuthMode] = useState<'google' | 'email'>('google');
  const [isSignUp, setIsSignUp] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onEmailSignIn(email.trim(), password, isSignUp, name.trim() || 'CBSE Scholar', selectedGrade);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.97, y: 8 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.97, y: 8 }}
        transition={{ duration: 0.16 }}
        className="max-w-3xl w-full bg-white border border-slate-200 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 shadow-xl"
      >
        {/* Left illustration & pitch */}
        <div className="md:col-span-5 bg-slate-50 border-b md:border-b-0 md:border-r border-slate-200 p-6 flex flex-col justify-between gap-5">
          <div>
            <p className="text-xl font-extrabold text-slate-900 font-display">PaceUp</p>
            <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">
              Sign in to save your syllabus completion, Red/Yellow/Green zones, custom 234 revision cycles, AI plans, and XP streaks to your private cloud vault.
            </p>
          </div>

          <div className="rounded-xl overflow-hidden border border-slate-200 aspect-video bg-white">
            <img
              src="/src/assets/images/paceup_hero_study_1796283678276.jpg"
              alt="Organized CBSE study desk"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>

          <div className="flex items-start gap-2 text-xs text-slate-500">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>Your current Guest Preview changes are temporary until you sign in.</span>
          </div>
        </div>

        {/* Right auth controls */}
        <div className="md:col-span-7 p-6 sm:p-8 relative">
          {onClose ? (
            <button
              type="button"
              onClick={onClose}
              aria-label="Close sign in dialog"
              className="absolute top-5 right-5 p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          ) : null}

          <h2 className="text-xl font-bold text-slate-900">Sign in to save progress</h2>
          <p className="text-xs text-slate-500 mt-1">
            Select your CBSE class to initialize your saved workspace.
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            {(['9', '10'] as GradeLevel[]).map((g) => (
              <button
                key={g}
                type="button"
                onClick={() => setSelectedGrade(g)}
                className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  selectedGrade === g
                    ? 'border-indigo-600 bg-indigo-50/70 text-indigo-950'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold">Class {g}</span>
                  {selectedGrade === g ? <CheckCircle2 className="w-4 h-4 text-indigo-600" /> : null}
                </div>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {g === '10' ? 'CBSE Board Prep' : 'Foundation Track'}
                </p>
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center gap-1 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => setAuthMode('google')}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                authMode === 'google' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Google Account
            </button>
            <button
              type="button"
              onClick={() => setAuthMode('email')}
              className={`flex-1 py-2 px-3 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                authMode === 'email' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Email &amp; Password
            </button>
          </div>

          {authError ? (
            <div className="mt-4 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed">
              {authError}
            </div>
          ) : null}

          {authNotice ? (
            <div className="mt-4 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 leading-relaxed">
              {authNotice}
            </div>
          ) : null}

          {authMode === 'google' ? (
            <div className="mt-6 space-y-3">
              <button
                type="button"
                disabled={isLoading}
                onClick={() => void onGoogleSignIn(selectedGrade)}
                className="w-full py-3 px-5 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <span>{isLoading ? 'Connecting...' : 'Continue with Google'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              {onClose ? (
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  Continue browsing without signing in
                </button>
              ) : null}
            </div>
          ) : (
            <form onSubmit={handleEmailSubmit} className="mt-4 space-y-3">
              {isSignUp ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                  />
                </div>
              ) : null}
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="student@example.com"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-xl"
                />
              </div>
              <button
                type="submit"
                disabled={isLoading}
                className="w-full py-2.5 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Mail className="w-4 h-4" />
                <span>{isLoading ? 'Please wait...' : isSignUp ? 'Create Account' : 'Sign In with Email'}</span>
              </button>
              <button
                type="button"
                onClick={() => setIsSignUp((v) => !v)}
                className="w-full text-xs font-semibold text-indigo-600 hover:text-indigo-700 py-1 cursor-pointer"
              >
                {isSignUp ? 'Already have an account? Sign in' : 'New student? Create an account'}
              </button>
            </form>
          )}
        </div>
      </motion.div>
    </div>
  );
}
